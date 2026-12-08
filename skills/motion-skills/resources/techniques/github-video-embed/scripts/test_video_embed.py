import importlib.util
from email.message import Message
import io
import json
from pathlib import Path
import struct
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("gif_gallery", Path(__file__).with_name("video-embed.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
ASSET = "https://github.com/owner/repo/releases/download/v1.2.0/point-cloud.gif"
ENTRY = {"asset": ASSET, "href": "docs/guide.md", "alt": "Point sculpture — open the skill"}


def gif(frames=2):
    head = b"GIF89a" + struct.pack("<HHBBB", 1, 1, 0x80, 0, 0) + b"\0\0\0\xff\xff\xff"
    loop = b"\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00"
    frame = b"\x21\xf9\x04\x00\x0a\x00\x00\x00\x2c" + struct.pack("<HHHHB", 0, 0, 1, 1, 0) + b"\x02\x02\x44\x01\x00"
    return head + loop + frame * frames + b"\x3b"


class GifTests(unittest.TestCase):
    def test_real_frames_and_loop(self):
        info = m.inspect_gif_bytes(gif())
        self.assertEqual((info["frames"], info["width"], info["height"]), (2, 1, 1))
        self.assertEqual(info["duration_seconds"], 0.2)
        self.assertTrue(info["infinite_loop"])
        self.assertFalse(info["pixels_decoded"])

    def test_static_wrong_type_and_truncation_rejected(self):
        for data in (gif(1), b"\x89PNG\r\n\x1a\n", gif()[:-2], gif() + b"junk"):
            with self.subTest(data=data[:12]):
                with self.assertRaises(ValueError):
                    m.inspect_gif_bytes(data)

    def test_actual_file_budget(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "scene.gif"
            path.write_bytes(gif())
            self.assertEqual(m.inspect_gif(path)["frames"], 2)
            with self.assertRaises(ValueError):
                m.inspect_gif(path, max_bytes=20)


class EmbedTests(unittest.TestCase):
    def test_managed_region_idempotent_and_escaped(self):
        original = "# Title\n\n" + m.START + "\nold\n" + m.END + "\n\n## Keep\n"
        entry = {**ENTRY, "alt": 'Use "motion" & <type>'}
        result = m.update_markdown(original, [entry])
        self.assertIn('alt="Use &quot;motion&quot; &amp; &lt;type&gt;" width="100%"', result)
        self.assertIn('<a href="docs/guide.md"><img ', result)
        self.assertNotIn("<video", result)
        self.assertEqual(m.update_markdown(result, [entry]), result)
        self.assertTrue(result.endswith("\n\n## Keep\n"))

    def test_exact_replace_preserves_crlf(self):
        text = "# Title\r\nold-player\r\n## Keep\r\n"
        out = m.update_markdown(text, [ENTRY], replace_line="old-player")
        self.assertNotIn("old-player", out)
        self.assertNotIn("\n", out.replace("\r\n", ""))

    def test_ambiguous_and_fenced_regions_rejected(self):
        for text, line in [("x\nx\n", "x"), ("x\n", None), (m.START+"\n"+m.START+"\n"+m.END, None),
                           (m.END+"\n"+m.START, None), ("~~~md\n"+m.START+"\n"+m.END+"\n~~~\n", None)]:
            with self.subTest(text=text):
                with self.assertRaises(ValueError):
                    m.update_markdown(text, [ENTRY], replace_line=line)

    def test_fixed_release_and_safe_links_required(self):
        for bad in (ASSET.replace("v1.2.0", "latest"), ASSET + "?token=secret", ASSET.replace(".gif", ".mp4"),
                    ASSET.replace("github.com", "github.com@evil.example"), ASSET.replace("https:", "http:")):
            with self.subTest(asset=bad):
                with self.assertRaises(ValueError):
                    m.make_block([{**ENTRY, "asset": bad}])
        for bad in ("javascript:alert(1)", "//evil.example/a", "../private.md", "%2e%2e/private.md", "x\nonclick=x"):
            with self.subTest(href=bad):
                with self.assertRaises(ValueError):
                    m.make_block([{**ENTRY, "href": bad}])

    def test_real_file_roundtrip_and_symlink_rejection(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "README.md"
            path.write_text("# title\nold\n", encoding="utf-8")
            self.assertTrue(m.embed(path, [ENTRY], "old")["changed"])
            self.assertFalse(m.embed(path, [ENTRY])["changed"])
            link = Path(tmp) / "alias.md"
            link.symlink_to(path)
            with self.assertRaises(ValueError):
                m.embed(link, [ENTRY])

    def test_camo_and_real_navigation(self):
        parser = m.GalleryParser(ASSET)
        parser.feed('<a href="docs/guide.md"><img src="https://camo.example/a" data-canonical-src="'+ASSET+'" alt="A sculpture" width="100%" /></a>')
        self.assertEqual(parser.matches, [{"width": "100%", "alt": "A sculpture", "href": "docs/guide.md"}])
        parser.feed('<img src="'+ASSET+'" alt="unlinked" width="100%">')
        self.assertIsNone(parser.matches[-1]["href"])


class VerifyTests(unittest.TestCase):
    def test_rendered_root_relative_link_and_real_gif_bytes(self):
        page = ('<a href="/owner/repo/blob/main/docs/guide.md"><img src="https://camo.example/gif" '
                'data-canonical-src="' + ASSET + '" alt="Point sculpture" width="100%" /></a>').encode()
        class Response(io.BytesIO):
            status = 200
            headers = Message()
        source = Response(gif())
        source.headers["Content-Type"] = "image/gif"
        with patch.object(m, "urlopen", side_effect=[Response(page), source]):
            result = m.verify("owner/repo", "main", ASSET, ["README.md"], href="docs/guide.md", expected_size=len(gif()))
        self.assertTrue(result["pages"][0]["link_checked"])
        self.assertEqual(result["frames"], 2)
        self.assertFalse(result["browser_animation_tested"])


class ReleaseLookupTests(unittest.TestCase):
    def test_draft_found_on_later_page_and_assets_read_by_id(self):
        draft = {"id": 42, "tag_name": "v1.2.0", "draft": True, "assets": []}
        responses = [RuntimeError("gh exited 1: Not Found (HTTP 404)"),
                     json.dumps([[{"id": 9, "tag_name": "v1.1.0"}], [draft]]),
                     json.dumps([[{"id": 3, "name": "point-cloud.gif"}], [{"id": 4, "name": "type.gif"}]])]
        with patch.object(m, "run", side_effect=responses) as run:
            result = m.release_info("owner/repo", "v1.2.0")
        self.assertTrue(result["draft"])
        self.assertEqual([a["id"] for a in result["assets"]], [3, 4])
        self.assertEqual(run.call_args_list[1].args, ("gh", "api", "--paginate", "--slurp", "repos/owner/repo/releases?per_page=100"))
        self.assertEqual(run.call_args_list[2].args[-1], "repos/owner/repo/releases/42/assets?per_page=100")

    def test_missing_release_preserves_original_404(self):
        original = RuntimeError("gh exited 1: Not Found (HTTP 404)")
        with patch.object(m, "run", side_effect=[original, "[[]]"]), self.assertRaises(RuntimeError) as caught:
            m.release_info("owner/repo", "v1.2.0")
        self.assertIs(caught.exception, original)

    def test_ambiguous_drafts_and_unrelated_failures_stop(self):
        draft = {"id": 42, "tag_name": "v1.2.0", "draft": True}
        with patch.object(m, "run", side_effect=[RuntimeError("Not Found (HTTP 404)"), json.dumps([[draft], [{**draft, "id": 43}]])]):
            with self.assertRaisesRegex(RuntimeError, "Multiple releases") as caught:
                m.release_info("owner/repo", "v1.2.0")
        self.assertNotIn("HTTP 404", str(caught.exception))
        for failure in ("Forbidden (HTTP 403)", "timeout", "Server Error (HTTP 500)"):
            with self.subTest(failure=failure), patch.object(m, "run", side_effect=RuntimeError(failure)) as run:
                with self.assertRaisesRegex(RuntimeError, failure.replace("(", r"\(").replace(")", r"\)")):
                    m.release_info("owner/repo", "v1.2.0")
                self.assertEqual(run.call_count, 1)

    def test_published_release_does_not_list_all_releases(self):
        release = {"id": 41, "tag_name": "v1.2.0", "draft": False}
        with patch.object(m, "run", side_effect=[json.dumps(release), "[[]]"]) as run:
            result = m.release_info("owner/repo", "v1.2.0")
        self.assertFalse(result["draft"])
        self.assertEqual(run.call_count, 2)
        self.assertEqual(run.call_args.args[-1], "repos/owner/repo/releases/41/assets?per_page=100")


class UploadTests(unittest.TestCase):
    def test_created_draft_upload_uses_returned_identity_without_tag_rediscovery(self):
        info = {"file": "/tmp/point-cloud.gif", "size": 100, "sha256": "a"*64, "infinite_loop": True}
        asset = {"id": 3, "name": "point-cloud.gif", "size": 100, "digest": "sha256:"+"a"*64,
                 "browser_download_url": ASSET}
        draft = {"id": 42, "tag_name": "v1.2.0", "assets": [], "draft": True,
                 "html_url": "https://github.com/owner/repo/releases/tag/v1.2.0",
                 "upload_url": "https://uploads.github.com/repos/owner/repo/releases/42/assets{?name,label}"}
        with patch.object(m, "inspect_gif", return_value=info), patch.object(m, "release_info") as lookup, \
             patch.object(m, "run", return_value=json.dumps(asset)) as run:
            result = m.upload("owner/repo", "v1.2.0", "point-cloud.gif", True, release=draft)
        lookup.assert_not_called()
        self.assertFalse(result["ready_for_embed"])
        self.assertEqual(result["asset_id"], 3)
        self.assertEqual(run.call_args.args, ("gh", "api", "--method", "POST",
                         "https://uploads.github.com/repos/owner/repo/releases/42/assets?name=point-cloud.gif",
                         "-H", "Content-Type: image/gif", "--input", "/tmp/point-cloud.gif"))

    def test_explicit_mutation_flag_required(self):
        with patch.object(m, "inspect_gif") as inspect:
            with self.assertRaises(ValueError):
                m.upload("owner/repo", "v1.2.0", "private.gif", False)
            inspect.assert_not_called()

    def test_draft_asset_identity_is_bound_and_cannot_be_embedded(self):
        info = {"file": "/tmp/point-cloud.gif", "size": 100, "sha256": "a"*64}
        temporary = "untagged-bc5e66a2fb2f5f5bff11"
        source = ASSET.replace("v1.2.0", temporary)
        asset = {"id": 3, "name": "point-cloud.gif", "size": 100, "digest": "sha256:"+"a"*64,
                 "browser_download_url": source}
        release = {"id": 42, "assets": [asset], "draft": True,
                   "html_url": "https://github.com/owner/repo/releases/tag/"+temporary}
        self.assertEqual(m.matching_asset("owner/repo", "v1.2.0", release, info)["id"], 3)
        with self.assertRaisesRegex(ValueError, "Draft asset URLs"):
            m.make_block([{**ENTRY, "asset": source}])
        with self.assertRaisesRegex(ValueError, "Draft asset URLs"):
            m.matching_asset("owner/repo", "v1.2.0", {**release, "draft": False}, info)
        for wrong in ("https://github.com/owner/repo/releases/tag/untagged-another",
                      "https://github.com/other/repo/releases/tag/"+temporary):
            with self.subTest(page=wrong), self.assertRaisesRegex(RuntimeError, "unexpected asset destination"):
                m.matching_asset("owner/repo", "v1.2.0", {**release, "html_url": wrong}, info)

    def test_identical_asset_reused_without_upload(self):
        info = {"file": "/tmp/point-cloud.gif", "size": 100, "sha256": "a"*64, "infinite_loop": True}
        asset = {"id": 3, "name": "point-cloud.gif", "size": 100, "digest": "sha256:"+"a"*64,
                 "browser_download_url": ASSET}
        release = {"assets": [asset], "html_url": "https://github.com/owner/repo/releases/tag/v1.2.0", "draft": False}
        with patch.object(m, "inspect_gif", return_value=info), patch.object(m, "release_info", return_value=release), patch.object(m, "run") as run:
            self.assertTrue(m.upload("owner/repo", "v1.2.0", "point-cloud.gif", True)["reused"])
            run.assert_not_called()
        asset["digest"] = "sha256:" + "b"*64
        with self.assertRaisesRegex(ValueError, "different bytes"):
            m.matching_asset("owner/repo", "v1.2.0", release, info)


if __name__ == "__main__":
    unittest.main()
