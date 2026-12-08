import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("video_embed", Path(__file__).with_name("video-embed.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
ASSET = "https://github.com/user-attachments/assets/00000000-0000-0000-0000-000000000001"
ISSUE = "https://github.com/owner/repo/issues/42"

class EmbedTests(unittest.TestCase):
    def test_managed_region_idempotent(self):
        original = "# Title\n\n" + m.START + "\nold\n" + m.END + "\n\n## Keep\n"
        result = m.update_markdown(original, ASSET, "https://example.org/movie.mp4", "Download")
        self.assertIn("\n\n" + ASSET + "\n\n[Download]", result)
        self.assertEqual(m.update_markdown(result, ASSET, "https://example.org/movie.mp4", "Download"), result)
        self.assertTrue(result.endswith("\n\n## Keep\n"))
    def test_exact_replace_and_crlf(self):
        text = "# Title\r\n\r\nold-player\r\n\r\n## Keep\r\n"
        out = m.update_markdown(text, ASSET, replace_line="old-player")
        self.assertNotIn("old-player", out)
        self.assertNotIn("\n", out.replace("\r\n", ""))
        self.assertTrue(out.endswith("## Keep\r\n"))
    def test_ambiguous_or_missing_rejected(self):
        for text, line in [("x\nx\n", "x"), ("x\n", None), (m.START+"\n"+m.START+"\n"+m.END, None), (m.END+"\n"+m.START, None)]:
            with self.subTest(text=text):
                with self.assertRaises(ValueError):
                    m.update_markdown(text, ASSET, replace_line=line)
    def test_fenced_region_rejected(self):
        with self.assertRaises(ValueError):
            m.update_markdown("~~~md\n" + m.START + "\n" + m.END + "\n~~~\n", ASSET)
    def test_invalid_url_rejected(self):
        for bad in ("https://example.org/video.mp4", ASSET+"?token=secret", "http://github.com/user-attachments/assets/00000000-0000-0000-0000-000000000001"):
            with self.assertRaises(ValueError):
                m.make_block(bad)
    def test_real_file_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "README.md"
            p.write_bytes(b"# title\nold\n")
            self.assertTrue(m.embed(p, ASSET, None, "Download", "old")["changed"])
            self.assertFalse(m.embed(p, ASSET, None, "Download", None)["changed"])
    def test_native_parser(self):
        parser = m.VideoParser(m.asset_id(ASSET))
        parser.feed('<a href="'+ASSET+'">not a player</a>')
        self.assertFalse(parser.found)
        parser.feed('<video controls><source src="https://cdn.example/'+m.asset_id(ASSET)+'.mp4"></video>')
        self.assertTrue(parser.found)

class UploadTests(unittest.TestCase):
    def test_explicit_publish_required(self):
        with patch.object(m, "inspect_video") as inspect:
            with self.assertRaises(ValueError):
                m.upload("owner/repo", "private.mp4", False)
            inspect.assert_not_called()
    def test_upload_reads_exact_issue(self):
        info = {"file":"/tmp/clip.mp4","compatible":True,"sha256":"abc"}
        responses = ["--attach file", json.dumps({"nameWithOwner":"owner/repo","visibility":"PUBLIC","hasIssuesEnabled":True}),
                     json.dumps({"url":ISSUE,"body":"asset\n\n"+ASSET,"number":42})]
        with patch.object(m,"inspect_video",return_value=info), patch.object(m,"run",side_effect=responses), patch.object(m.subprocess,"run",return_value=subprocess.CompletedProcess([],0,ISSUE+"\n","")) as gh:
            out = m.upload("owner/repo","clip.mp4",True)
            self.assertEqual(out["asset"],ASSET)
            self.assertEqual(out["issue_number"],42)
            self.assertIn("--attach",gh.call_args.args[0])
    def test_partial_failure_reports_existing_issue(self):
        with patch.object(m,"inspect_video",return_value={"file":"/tmp/clip.mp4","compatible":True,"sha256":"abc"}), patch.object(m,"run",side_effect=["--attach file",json.dumps({"nameWithOwner":"owner/repo","visibility":"PUBLIC","hasIssuesEnabled":True})]), patch.object(m.subprocess,"run",return_value=subprocess.CompletedProcess([],1,ISSUE+"\n","upload failed")):
            with self.assertRaisesRegex(RuntimeError,ISSUE):
                m.upload("owner/repo","clip.mp4",True)

if __name__ == "__main__":
    unittest.main()
