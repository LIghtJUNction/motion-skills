#!/usr/bin/env python3
"""Publish one inspected film and README loop without replacing Release assets."""
import argparse
from fractions import Fraction
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parent.parent
REPOSITORY = "LIghtJUNction/motion-skills"
RELEASE = "showreel-2026-12-08-v2"
MEDIA = {"motion-skills-film.mp4": "video/mp4", "motion-skills-film.gif": "image/gif"}
GIF_BUDGET = 20 * 1024 * 1024
VIDEO_BUDGET = 512 * 1024 * 1024
SOURCE_PATHS = ["studio/showreel", "tools/render-showreel.mjs", "tools/showreel-score.mjs",
                "tools/publish-showreel.py", "tools/plan-showreel.mjs", "tools/check-showreel.mjs", ".github/workflows/showreel-release.yml"]


def run(*args, **kwargs):
    result = subprocess.run(args, text=True, capture_output=True, check=False, **kwargs)
    if result.returncode:
        raise RuntimeError(f"{args[0]} exited {result.returncode}: {result.stderr.strip()}")
    return result.stdout


def gh(*args):
    return run("gh", *args)


def tag_commit(tag):
    result = subprocess.run(["gh", "api", f"repos/{REPOSITORY}/git/ref/tags/{tag}"],
                            capture_output=True, text=True)
    if result.returncode:
        if "HTTP 404" in result.stderr:
            return None
        raise RuntimeError(result.stderr.strip())
    obj = json.loads(result.stdout)["object"]
    for _ in range(8):
        if obj["type"] == "commit":
            return obj["sha"]
        if obj["type"] != "tag":
            raise ValueError("The Release tag does not identify a commit.")
        obj = json.loads(gh("api", f"repos/{REPOSITORY}/git/tags/{obj['sha']}"))["object"]
    raise ValueError("Too many nested annotated tags.")


def file_info(file, budget):
    if file.is_symlink() or not file.is_file():
        raise ValueError("Expected a regular, non-symlink asset: " + str(file))
    size = file.stat().st_size
    if not 0 < size <= budget:
        raise ValueError("Asset is empty or exceeds its explicit byte budget: " + file.name)
    digest = hashlib.sha256()
    with file.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return {"name": file.name, "size": size, "sha256": digest.hexdigest()}


def inspect_video(file):
    probe = json.loads(run(os.environ.get("FFPROBE_PATH", "ffprobe"), "-v", "error",
                           "-show_streams", "-show_format", "-of", "json", str(file)))
    videos = [s for s in probe.get("streams", []) if s.get("codec_type") == "video"
              and not s.get("disposition", {}).get("attached_pic")]
    audio = [s for s in probe.get("streams", []) if s.get("codec_type") == "audio"]
    if len(videos) != 1:
        raise ValueError("The film must contain one primary video stream.")
    video = videos[0]
    try:
        fps = float(Fraction(video["avg_frame_rate"]))
        duration = float(video["duration"])
        start = float(video.get("start_time", 0))
        audio_coverage = any(s.get("codec_name") == "aac" and float(s["duration"]) > 0
                             and float(s.get("start_time", 0)) <= start + 0.07
                             and float(s.get("start_time", 0)) + float(s["duration"]) >= start + duration - 0.07
                             for s in audio)
    except (KeyError, ValueError, ZeroDivisionError) as error:
        raise ValueError("Encoded streams lack valid rate, duration or audio coverage metadata.") from error
    if (video.get("width"), video.get("height"), video.get("codec_name"), video.get("pix_fmt")) != (1920, 1080, "h264", "yuv420p"):
        raise ValueError("The published film must be 1920×1080 H.264 with yuv420p pixels.")
    if abs(fps - 30) > 0.001 or abs(duration - 86) > 1 / 30 + 0.002:
        raise ValueError("The published film must be 86 seconds at 30 fps.")
    if video.get("nb_frames") and int(video["nb_frames"]) != 2580:
        raise ValueError("The film does not contain its planned 2580 frames.")
    if not audio_coverage:
        raise ValueError("An AAC soundtrack must cover the full video interval.")
    return {"width": 1920, "height": 1080, "fps": fps, "duration": duration,
            "codec": "h264", "pixel_format": "yuv420p", "audio_coverage": True}


def matching_asset(release, info, content_type):
    matches = [asset for asset in release["assets"] if asset["name"] == info["name"]]
    if len(matches) != 1:
        raise RuntimeError("Expected one matching Release asset: " + info["name"])
    asset = matches[0]
    if asset.get("size") != info["size"]:
        raise ValueError("Existing asset differs; use a new Release version: " + info["name"])
    digest = asset.get("digest")
    if not digest:
        with tempfile.TemporaryFile() as downloaded:
            result = subprocess.run(["gh", "api", "-H", "Accept: application/octet-stream",
                                     f"repos/{REPOSITORY}/releases/assets/{asset['id']}"],
                                    stdout=downloaded, stderr=subprocess.PIPE, check=False)
            if result.returncode:
                raise RuntimeError("Could not verify the existing asset digest; no asset was overwritten.")
            downloaded.seek(0)
            value = hashlib.sha256()
            for chunk in iter(lambda: downloaded.read(1024 * 1024), b""):
                value.update(chunk)
            digest = "sha256:" + value.hexdigest()
    if digest != "sha256:" + info["sha256"]:
        raise ValueError("Existing asset differs; use a new Release version: " + info["name"])
    if asset.get("state") != "uploaded" or asset.get("content_type") != content_type:
        raise RuntimeError("Release asset is not ready with the expected media type: " + info["name"])
    if not release.get("draft"):
        expected = f"https://github.com/{REPOSITORY}/releases/download/{RELEASE}/{info['name']}"
        if asset.get("browser_download_url") != expected:
            raise RuntimeError("Unexpected published asset destination: " + info["name"])
    return asset


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish", action="store_true", help="Execute the authorized Release publication")
    parser.add_argument("--assets", default="dist/showreel")
    args = parser.parse_args()
    if not args.publish:
        parser.error("Pass --publish to execute the authorized Release publication.")
    folder = (ROOT / args.assets).resolve(strict=True)
    if "#" in str(folder):
        raise ValueError("Asset paths must not contain gh asset-label syntax (#).")
    manifest_path = folder / "manifest.json"
    report = json.loads(manifest_path.read_text())
    if report.get("schema_version") != 1 or report.get("repository") != REPOSITORY or report.get("release") != RELEASE:
        raise ValueError("The render manifest does not describe this film publication.")
    if os.environ.get("GITHUB_REPOSITORY", REPOSITORY).lower() != REPOSITORY.lower():
        raise ValueError("The workflow repository differs from the publication target.")
    source = report.get("source", "")
    if not isinstance(source, str) or not re.fullmatch(r"[0-9a-f]{40}", source):
        raise ValueError("The render manifest must record the full source commit SHA.")
    head = run("git", "rev-parse", "HEAD", cwd=ROOT).strip()
    resolved = run("git", "rev-parse", "--verify", source + "^{commit}", cwd=ROOT).strip()
    if source != head or resolved != source:
        raise ValueError("Render again from the current committed source before publishing.")
    changed = run("git", "status", "--porcelain", "--untracked-files=all", "--", *SOURCE_PATHS, cwd=ROOT)
    if changed.strip():
        raise ValueError("Commit the film's source files before rendering for publication.")
    declared = report.get("assets", [])
    if (not isinstance(declared, list) or len(declared) != len(MEDIA)
            or any(not isinstance(a, dict) for a in declared)
            or {a.get("name") for a in declared} != set(MEDIA)):
        raise ValueError("The manifest must describe exactly the MP4 and GIF delivery assets.")
    infos = []
    for item in declared:
        info = file_info(folder / item["name"], GIF_BUDGET if item["name"].endswith(".gif") else VIDEO_BUDGET)
        if any(item.get(key) != info[key] for key in ["size", "sha256"]):
            raise ValueError("An asset changed after rendering: " + item["name"])
        infos.append(info)
    spec = importlib.util.spec_from_file_location("gif_delivery", ROOT / "skills/github-video-embed/scripts/video-embed.py")
    delivery = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(delivery)
    gif = delivery.inspect_gif(folder / "motion-skills-film.gif", GIF_BUDGET)
    if not gif["infinite_loop"]:
        raise ValueError("The README preview must loop indefinitely.")
    video = inspect_video(folder / "motion-skills-film.mp4")
    for name in MEDIA:
        run(os.environ.get("FFMPEG_PATH", "ffmpeg"), "-v", "error", "-xerror", "-i", str(folder / name), "-f", "null", "-")
    infos.append(file_info(manifest_path, 1024 * 1024))
    source_tag = tag_commit(RELEASE)
    if source_tag is not None and source_tag != source:
        raise ValueError("The immutable Release tag points to another source commit; use a new version.")
    try:
        release = delivery.release_info(REPOSITORY, RELEASE)
    except RuntimeError as error:
        if "HTTP 404" not in str(error):
            raise
        notes = folder / "release-notes.md"
        notes.write_text(
            "# One Form, Every Motion — 86-second film\n\n"
            "One abstract loop, 144 distinct visual constructions, all 30 visual skills, and six progressively faster edit stages. The sole on-screen text is one final repository address.\n\n"
            "- Full film: 86 seconds, 1920×1080, 30 fps, H.264 with AAC audio.\n"
            "- README preview: a looping GIF excerpt.\n"
            "- `manifest.json` records the source commit, asset sizes and SHA-256 values.\n\n"
            f"[Editable source](https://github.com/{REPOSITORY}/tree/{source}/studio/showreel) · "
            f"[Film guide](https://github.com/{REPOSITORY}/blob/{source}/docs/showreel.md)\n"
        )
        request = folder / "release-request.json"
        request.write_text(json.dumps({"tag_name": RELEASE, "target_commitish": source,
                                      "name": "One Form, Every Motion — 144 looks",
                                      "body": notes.read_text(), "draft": True, "make_latest": "false"}))
        # Keep the creation receipt's exact ID; new draft tags can lag in by-tag lookup.
        release = json.loads(gh("api", "--method", "POST", f"repos/{REPOSITORY}/releases",
                                "--input", str(request)))
    if source_tag is None and (not release.get("draft") or release.get("target_commitish") != source):
        raise ValueError("The draft must explicitly target the recorded source commit.")
    receipts = []
    for info in infos:
        reused = any(asset["name"] == info["name"] for asset in release["assets"])
        if not reused:
            endpoint = f"https://uploads.github.com/repos/{REPOSITORY}/releases/{release['id']}/assets?name={info['name']}"
            gh("api", "--method", "POST", endpoint,
               "-H", "Content-Type: " + MEDIA.get(info["name"], "application/json"),
               "--input", str(folder / info["name"]))
            release = json.loads(gh("api", f"repos/{REPOSITORY}/releases/{release['id']}"))
        asset = matching_asset(release, info, MEDIA.get(info["name"], "application/json"))
        receipts.append({**info, "id": asset["id"], "reused": reused})
        print(("Reused " if reused else "Uploaded ") + info["name"], flush=True)
    if release.get("draft"):
        gh("api", "--method", "PATCH", f"repos/{REPOSITORY}/releases/{release['id']}", "-F", "draft=false", "-f", "make_latest=false")
    published = json.loads(gh("api", f"repos/{REPOSITORY}/releases/{release['id']}"))
    published_tag = None
    for attempt in range(5):
        published_tag = tag_commit(RELEASE)
        if published_tag is not None:
            break
        if attempt < 4:
            time.sleep(2)
    if published.get("draft") or published_tag != source:
        raise RuntimeError("The published Release is not bound to the recorded source commit.")
    for receipt in receipts:
        asset = matching_asset(published, receipt, MEDIA.get(receipt["name"], "application/json"))
        receipt["url"] = asset["browser_download_url"]
    (folder / "published-release.json").write_text(json.dumps(published, indent=2) + "\n")
    (folder / "publication-receipt.json").write_text(json.dumps({
        "schema_version": 1, "repository": REPOSITORY, "release": RELEASE, "source": source,
        "url": published["html_url"], "assets": receipts, "video": video,
        "gif": {key: gif[key] for key in ["width", "height", "frames", "duration_seconds", "infinite_loop"]},
        "pixels_decoded": True, "browser_animation_tested": False, "audio_listened": False,
    }, indent=2) + "\n")
    print(published["html_url"])


if __name__ == "__main__":
    main()
