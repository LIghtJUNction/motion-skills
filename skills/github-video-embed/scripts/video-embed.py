#!/usr/bin/env python3
"""Inspect, upload, embed, and verify a GitHub README video. No implicit Git writes."""
import argparse
import hashlib
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen

ASSET = re.compile(r"https://github\.com/user-attachments/assets/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})")
REPO = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")
START = "<!-- github-video-embed:start -->"
END = "<!-- github-video-embed:end -->"
UA = "Mozilla/5.0 (compatible; github-video-embed/0.1)"

def asset_id(url):
    match = ASSET.fullmatch(url)
    if not match:
        raise ValueError("Use the exact stable GitHub user-attachment URL, not a signed CDN URL.")
    return match.group(1).lower()

def repo_name(value):
    if not REPO.fullmatch(value) or any(p in (".", "..") for p in value.split("/")):
        raise ValueError("Repository must be an explicit OWNER/REPO on github.com.")
    return value

def run(*args):
    result = subprocess.run(args, text=True, capture_output=True, check=False)
    if result.returncode:
        raise RuntimeError(f"{args[0]} exited {result.returncode}: {result.stderr.strip()}")
    return result.stdout

def inspect_video(file):
    file = Path(file).expanduser().resolve(strict=True)
    if not file.is_file() or file.suffix.lower() != ".mp4":
        raise ValueError("Expected an existing MP4 file.")
    probe = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(file)))
    streams = probe.get("streams", [])
    videos = [s for s in streams if s.get("codec_type") == "video" and not s.get("disposition", {}).get("attached_pic")]
    audio = [s for s in streams if s.get("codec_type") == "audio"]
    video = videos[0] if videos else {}
    fmt = probe.get("format", {})
    compatible = (len(videos) == 1 and "mp4" in fmt.get("format_name", "").split(",")
                  and video.get("codec_name") == "h264" and video.get("pix_fmt") == "yuv420p"
                  and all(s.get("codec_name") == "aac" for s in audio))
    digest = hashlib.sha256()
    with file.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(block)
    return {
        "file": str(file), "size": file.stat().st_size, "sha256": digest.hexdigest(),
        "format": fmt.get("format_name"), "duration": fmt.get("duration"),
        "video_codec": video.get("codec_name"), "pixel_format": video.get("pix_fmt"),
        "width": video.get("width"), "height": video.get("height"),
        "frame_rate": video.get("avg_frame_rate"), "audio_codecs": [s.get("codec_name") for s in audio],
        "compatible": compatible,
    }

def upload(repo, file, publish):
    repo_name(repo)
    if not publish:
        raise ValueError("Publication requires --publish and authorization for the target repository and video.")
    info = inspect_video(file)
    if not info["compatible"]:
        raise ValueError("Playback copy must be H.264/yuv420p MP4 with optional AAC audio. See procedure.md.")
    if "#" in info["file"]:
        raise ValueError("Rename the file or directory to avoid #, which gh interprets as attachment metadata.")
    help_text = run("gh", "issue", "create", "--help")
    if "--attach" not in help_text:
        raise RuntimeError("Installed gh lacks --attach; update it or use the official issue editor.")
    target = json.loads(run("gh", "repo", "view", repo, "--json", "nameWithOwner,visibility,hasIssuesEnabled"))
    if target["nameWithOwner"].lower() != repo.lower() or not target["hasIssuesEnabled"]:
        raise RuntimeError("Repository mismatch or issues disabled.")
    print(f"Uploading authorized video to {target['nameWithOwner']} ({target['visibility']}).", file=sys.stderr)
    result = subprocess.run(
        ["gh", "issue", "create", "--repo", repo, "--title", "Project video playback asset",
         "--body", f"Authorized project video for inline README playback.\n\nSHA-256: {info['sha256']}",
         "--attach", info["file"]], text=True, capture_output=True, check=False)
    issue_urls = re.findall(r"https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/issues/\d+", result.stdout)
    if result.returncode or len(issue_urls) != 1:
        raise RuntimeError("Upload did not finish cleanly. Inspect any created issue before retrying.\n"
                           + result.stdout.strip() + "\n" + result.stderr.strip())
    issue_url = issue_urls[0]
    try:
        issue = json.loads(run("gh", "issue", "view", issue_url, "--json", "body,url,number"))
        urls = [line.strip() for line in issue["body"].splitlines() if ASSET.fullmatch(line.strip())]
        if len(urls) != 1:
            raise ValueError("Expected exactly one standalone attachment URL.")
    except (RuntimeError, ValueError, KeyError) as exc:
        raise RuntimeError(f"Inspect existing issue {issue_url} before retrying: {exc}") from exc
    return {"issue": issue["url"], "issue_number": issue["number"], "asset": urls[0], "video": info}

def make_block(asset, download=None, label="Download original MP4"):
    asset_id(asset)
    lines = [START, "", asset, ""]
    if download:
        url = urlsplit(download)
        if url.scheme != "https" or not url.netloc or re.search(r"[\s<>()]", download):
            raise ValueError("Download URL must be a valid HTTPS Markdown destination.")
        if not label or re.search(r"[\r\n\[\]]", label):
            raise ValueError("Download label must be plain single-line text.")
        lines.extend([f"[{label}]({download})", ""])
    return "\n".join(lines + [END])

def update_markdown(text, asset, download=None, label="Download original MP4", replace_line=None):
    block = make_block(asset, download, label)
    lines = text.splitlines(keepends=True)
    starts = [i for i, line in enumerate(lines) if line.rstrip("\r\n") == START]
    ends = [i for i, line in enumerate(lines) if line.rstrip("\r\n") == END]
    # Preserve all other content and the file's line ending style.
    newline = "\r\n" if "\r\n" in text else "\n"
    block = block.replace("\n", newline)
    if len(starts) == len(ends) == 1 and starts[0] < ends[0]:
        if replace_line is not None:
            raise ValueError("Managed region already exists; omit --replace-line.")
        first, last = starts[0], ends[0]
    elif not starts and not ends and replace_line is not None:
        hits = [i for i, line in enumerate(lines) if line.rstrip("\r\n") == replace_line]
        if not replace_line or len(hits) != 1:
            raise ValueError("Replacement must match exactly one existing line.")
        first = last = hits[0]
    else:
        raise ValueError("Create one ordered pair of standalone markers or supply an exact --replace-line.")
    # Refuse obvious fenced-code placement. A full Markdown review remains necessary.
    fence = None
    for line in lines[:first]:
        match = re.match(r"^[ \t]{0,3}(\x60{3,}|~{3,})(.*)$", line.rstrip("\r\n"))
        if match:
            marker, rest = match.groups()
            if fence is None:
                fence = marker
            elif marker[0] == fence[0] and len(marker) >= len(fence) and not rest.strip():
                fence = None
    if fence:
        raise ValueError("The selected region appears to be inside a fenced code block.")
    suffix = newline if lines[last].endswith(("\n", "\r")) else ""
    return "".join(lines[:first]) + block + suffix + "".join(lines[last + 1:])

def embed(path, asset, download, label, replace_line):
    p = Path(path)
    if p.suffix.lower() != ".md" or not p.is_file() or p.is_symlink():
        raise ValueError("Choose an existing, non-symlink Markdown file.")
    original = p.read_bytes().decode("utf-8")
    updated = update_markdown(original, asset, download, label, replace_line)
    if updated != original:
        p.write_bytes(updated.encode("utf-8"))
    return {"readme": str(p), "changed": original != updated, "asset": asset}

class VideoParser(HTMLParser):
    def __init__(self, identity):
        super().__init__(convert_charrefs=True)
        self.identity = identity.lower()
        self.depth = 0
        self.found = False
    def handle_starttag(self, tag, attrs):
        if tag == "video":
            self.depth += 1
        if tag == "video" or (tag == "source" and self.depth):
            for key, value in attrs:
                if key == "src" and value and self.identity in value.lower():
                    self.found = True
    def handle_endtag(self, tag):
        if tag == "video" and self.depth:
            self.depth -= 1

def verify(repo, branch, asset, readmes, expected_size=None):
    repo_name(repo)
    identity = asset_id(asset)
    if not branch or branch.startswith("-"):
        raise ValueError("An explicit branch is required.")
    if expected_size is not None and expected_size <= 0:
        raise ValueError("Expected size must be positive.")
    checks = []
    for readme in readmes:
        parts = readme.split("/")
        if any(part in ("", ".", "..") for part in parts) or not readme.lower().endswith(".md"):
            raise ValueError("Use a repository-relative Markdown path.")
        url = f"https://github.com/{repo}/blob/{quote(branch, safe='')}/{quote(readme, safe='/')}"
        with urlopen(Request(url, headers={"User-Agent": UA}), timeout=30) as res:
            page = res.read(12 * 1024 * 1024).decode("utf-8", errors="replace")
        parser = VideoParser(identity)
        parser.feed(page)
        if not parser.found:
            raise RuntimeError(f"No native video/source with the expected attachment identity found at {url}.")
        checks.append({"page": url, "native_video": True})
    with urlopen(Request(asset, headers={"User-Agent": UA, "Range": "bytes=0-63", "Accept-Encoding": "identity"}), timeout=30) as res:
        status = res.status
        mime = res.headers.get_content_type()
        content_range = res.headers.get("Content-Range", "")
        signature = res.read(64)
    match = re.fullmatch(r"bytes 0-(\d+)/(\d+)", content_range)
    if (status != 206 or mime != "video/mp4" or not match or len(signature) < 12
            or signature[4:8] != b"ftyp" or int(match.group(1)) != len(signature) - 1):
        raise RuntimeError(f"Unexpected media response: HTTP {status}, {mime}, range {content_range!r}.")
    size = int(match.group(2))
    if expected_size is not None and size != expected_size:
        raise RuntimeError(f"Attachment size mismatch: expected {expected_size}, got {size}.")
    return {"pages": checks, "asset": asset, "status": status, "mime": mime, "size": size,
            "mp4_signature": True, "browser_playback_tested": False}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="command", required=True)
    a = sub.add_parser("inspect"); a.add_argument("file")
    a = sub.add_parser("upload"); a.add_argument("--repo", required=True); a.add_argument("--publish", action="store_true"); a.add_argument("file")
    a = sub.add_parser("embed"); a.add_argument("--asset", required=True); a.add_argument("--readme", required=True)
    a.add_argument("--download"); a.add_argument("--label", default="Download original MP4"); a.add_argument("--replace-line")
    a = sub.add_parser("verify"); a.add_argument("--repo", required=True); a.add_argument("--branch", required=True)
    a.add_argument("--asset", required=True); a.add_argument("--readme", action="append", required=True)
    a.add_argument("--expected-size", type=int)
    args = p.parse_args()
    try:
        if args.command == "inspect":
            result = inspect_video(args.file)
        elif args.command == "upload":
            result = upload(args.repo, args.file, args.publish)
        elif args.command == "embed":
            result = embed(args.readme, args.asset, args.download, args.label, args.replace_line)
        else:
            result = verify(args.repo, args.branch, args.asset, args.readme, args.expected_size)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except (ValueError, RuntimeError, OSError, KeyError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

if __name__ == "__main__":
    sys.exit(main())
