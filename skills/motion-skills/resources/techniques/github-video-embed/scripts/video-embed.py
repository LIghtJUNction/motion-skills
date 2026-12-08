#!/usr/bin/env python3
"""Publish Release-hosted GIFs and embed a full-width README gallery.

The historical script/skill entry point is retained. README output is GIF only.
"""
import argparse
import hashlib
import html
import json
import re
import struct
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote, urljoin, urlsplit
from urllib.request import Request, urlopen

REPO = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")
START = "<!-- github-gif-gallery:start -->"
END = "<!-- github-gif-gallery:end -->"
UA = "Mozilla/5.0 (compatible; github-gif-gallery/1.0)"
MAX_BYTES = 20 * 1024 * 1024


def repo_name(value):
    if not REPO.fullmatch(value) or any(p in (".", "..") for p in value.split("/")):
        raise ValueError("Repository must be an explicit OWNER/REPO on github.com.")
    return value


def tag_name(value):
    if not value or value.startswith("-") or value.lower() == "latest" or re.search(r"[\s\x00-\x1f\x7f]", value):
        raise ValueError("Choose an explicit versioned Release tag, not latest.")
    return value


def asset_url(value, allow_draft=False):
    if re.search(r"[\s\x00-\x1f\x7f]", value):
        raise ValueError("Asset URL must not contain whitespace or control characters.")
    url = urlsplit(value)
    parts = url.path.split("/")
    if (url.scheme != "https" or url.netloc != "github.com" or url.query or url.fragment
            or len(parts) != 7 or parts[3:5] != ["releases", "download"]):
        raise ValueError("Use the exact fixed-tag github.com/OWNER/REPO/releases/download/TAG/NAME.gif URL returned by the Release API.")
    repo_name("/".join(parts[1:3]))
    release_tag = unquote(parts[5])
    tag_name(release_tag)
    if release_tag.startswith("untagged-") and not allow_draft:
        raise ValueError("Draft asset URLs are temporary; publish the Release and read its final asset URL before embedding.")
    filename = unquote(parts[6])
    if not filename.lower().endswith(".gif") or re.search(r"[\x00-\x1f\x7f/\\]", filename) or filename in (".", ".."):
        raise ValueError("Release asset must have a GIF filename.")
    return value


def link_target(value):
    if not value or re.search(r"[\s\x00-\x1f\x7f\\]", value):
        raise ValueError("Link must be a nonempty HTTPS URL or repository-relative destination.")
    url = urlsplit(value)
    if url.scheme:
        if url.scheme != "https" or not url.netloc or url.username or url.password:
            raise ValueError("External links must use HTTPS without embedded credentials.")
    elif url.netloc or value.startswith("/") or ".." in unquote(url.path).split("/"):
        raise ValueError("Use a repository-relative path within the repository, or an HTTPS URL.")
    return value


def run(*args):
    result = subprocess.run(args, text=True, capture_output=True, check=False)
    if result.returncode:
        raise RuntimeError(f"{args[0]} exited {result.returncode}: {result.stderr.strip()}")
    return result.stdout


def inspect_gif_bytes(data):
    """Walk GIF blocks; count image descriptors, timing and the real loop extension.

    This validates container structure, not LZW pixels or visual quality.
    """
    if len(data) < 14 or data[:6] not in (b"GIF87a", b"GIF89a"):
        raise ValueError("Expected a GIF87a/GIF89a file, not a video or renamed image.")
    width, height, packed = struct.unpack_from("<HHB", data, 6)
    if not width or not height:
        raise ValueError("GIF canvas must have positive dimensions.")
    pos = 13
    frames = duration_cs = pending_delay = 0
    loop = None

    def take(count):
        nonlocal pos
        if pos + count > len(data):
            raise ValueError("GIF is truncated.")
        out = data[pos:pos + count]
        pos += count
        return out

    def blocks():
        out = []
        while True:
            size = take(1)[0]
            if not size:
                return out
            out.append(take(size))

    if packed & 0x80:
        take(3 * (2 ** ((packed & 7) + 1)))
    while pos < len(data):
        marker = take(1)[0]
        if marker == 0x3B:
            if pos != len(data):
                raise ValueError("Unexpected bytes after the GIF trailer.")
            if frames < 2:
                raise ValueError("An animated gallery GIF must contain at least two image frames.")
            if not duration_cs:
                raise ValueError("GIF must declare positive frame timing.")
            return {"width": width, "height": height, "frames": frames,
                    "duration_seconds": duration_cs / 100, "loop_count": loop,
                    "infinite_loop": loop == 0, "container_valid": True,
                    "pixels_decoded": False}
        if marker == 0x21:
            label = take(1)[0]
            chunks = blocks()
            if label == 0xF9:
                if len(chunks) != 1 or len(chunks[0]) != 4:
                    raise ValueError("Malformed GIF graphics control extension.")
                pending_delay = struct.unpack_from("<H", chunks[0], 1)[0]
            elif label == 0xFF and chunks and chunks[0] in (b"NETSCAPE2.0", b"ANIMEXTS1.0"):
                if len(chunks) < 2 or len(chunks[1]) != 3 or chunks[1][0] != 1:
                    raise ValueError("Malformed GIF loop extension.")
                loop = struct.unpack_from("<H", chunks[1], 1)[0]
        elif marker == 0x2C:
            x, y, fw, fh, image_packed = struct.unpack("<HHHHB", take(9))
            if not fw or not fh or x + fw > width or y + fh > height:
                raise ValueError("GIF frame lies outside its declared canvas.")
            if image_packed & 0x80:
                take(3 * (2 ** ((image_packed & 7) + 1)))
            if not 2 <= take(1)[0] <= 8 or not blocks():
                raise ValueError("Invalid GIF image data.")
            frames += 1
            duration_cs += pending_delay
            pending_delay = 0
        else:
            raise ValueError(f"Unexpected GIF block 0x{marker:02x}.")
    raise ValueError("GIF trailer is missing.")


def inspect_gif(file, max_bytes=MAX_BYTES):
    path = Path(file).expanduser().resolve(strict=True)
    if not path.is_file() or path.suffix.lower() != ".gif":
        raise ValueError("Expected an existing .gif file; convert video inputs first.")
    if max_bytes <= 0 or not 0 < path.stat().st_size <= max_bytes:
        raise ValueError(f"GIF exceeds the explicit {max_bytes}-byte file budget or is empty.")
    data = path.read_bytes()
    info = inspect_gif_bytes(data)
    return {"file": str(path), "size": len(data), "sha256": hashlib.sha256(data).hexdigest(), **info}


def release_info(repo, tag):
    try:
        release = json.loads(run("gh", "api", f"repos/{repo}/releases/tags/{quote(tag, safe='')}"))
    except RuntimeError as error:
        # The by-tag endpoint exposes published releases. Drafts are available
        # through the authenticated list endpoint to callers with push access.
        if not re.search(r"\bHTTP 404\b", str(error)):
            raise
        pages = json.loads(run("gh", "api", "--paginate", "--slurp",
                               f"repos/{repo}/releases?per_page=100"))
        matches = [item for page in pages for item in page if item.get("tag_name") == tag]
        if not matches:
            raise error
        if len(matches) != 1:
            raise RuntimeError(f"Multiple releases match tag {tag}; inspect the existing releases before proceeding.") from error
        release = matches[0]
    if release.get("tag_name") != tag:
        raise RuntimeError("Release tag mismatch.")
    pages = json.loads(run("gh", "api", "--paginate", "--slurp",
                           f"repos/{repo}/releases/{release['id']}/assets?per_page=100"))
    release["assets"] = [asset for page in pages for asset in page]
    return release


def matching_asset(repo, tag, release, info):
    name = Path(info["file"]).name
    matches = [a for a in release["assets"] if a["name"] == name]
    if len(matches) != 1:
        raise RuntimeError("Expected exactly one matching Release asset after upload.")
    asset = matches[0]
    if asset.get("size") != info["size"]:
        raise ValueError("An asset with this name has different bytes; choose a new versioned filename or Release tag.")
    digest = asset.get("digest")
    if not digest:
        result = subprocess.run(["gh", "api", "-H", "Accept: application/octet-stream",
                                 f"repos/{repo}/releases/assets/{asset['id']}"], capture_output=True, check=False)
        if result.returncode:
            raise RuntimeError("Could not compare the existing asset; leave it intact and inspect before retrying.")
        digest = "sha256:" + hashlib.sha256(result.stdout).hexdigest()
    if digest != "sha256:" + info["sha256"]:
        raise ValueError("An asset with this name has different bytes; choose a new versioned filename or Release tag.")
    source = asset_url(asset["browser_download_url"], allow_draft=release.get("draft") is True)
    parts = urlsplit(source).path.split("/")
    actual_tag = unquote(parts[5])
    valid_tag = actual_tag == tag
    if not valid_tag and release.get("draft") is True:
        # Draft assets may use the release's provisional untagged-* identity.
        # Accept only the identity of this authenticated release, never an
        # arbitrary temporary URL; publication must re-read the final URLs.
        page = urlsplit(release.get("html_url", ""))
        page_parts = page.path.split("/")
        valid_tag = (isinstance(release.get("id"), int) and release["id"] > 0
                     and page.scheme == "https" and page.netloc == "github.com"
                     and not page.query and not page.fragment and len(page_parts) == 6
                     and "/".join(page_parts[1:3]).lower() == repo.lower()
                     and page_parts[3:5] == ["releases", "tag"]
                     and actual_tag.startswith("untagged-") and unquote(page_parts[5]) == actual_tag)
    if "/".join(parts[1:3]).lower() != repo.lower() or not valid_tag or unquote(parts[6]) != name:
        raise RuntimeError("Release returned an unexpected asset destination.")
    return asset


def upload(repo, tag, file, publish, max_bytes=MAX_BYTES, *, release=None):
    repo_name(repo)
    tag_name(tag)
    if not publish:
        raise ValueError("Pass --publish for an already authorized publication; this flag performs a network mutation.")
    info = inspect_gif(file, max_bytes)
    if not info["infinite_loop"]:
        raise ValueError("Export a looping gallery GIF with a NETSCAPE loop count of 0.")
    if "#" in info["file"]:
        raise ValueError("Rename the local path to avoid #, which gh interprets as asset label syntax.")
    if release is None:
        release = release_info(repo, tag)
    elif release.get("tag_name") != tag:
        raise RuntimeError("Release tag mismatch.")
    reused = any(a["name"] == Path(info["file"]).name for a in release["assets"])
    if not reused:
        # Keep the resolved identity: a newly created draft may not be indexed
        # by tag yet. The upload response is also the verification receipt.
        endpoint = release.get("upload_url", "").split("{")[0]
        expected = f"https://uploads.github.com/repos/{repo}/releases/{release['id']}/assets"
        if endpoint != expected:
            raise RuntimeError("Release returned an unexpected upload destination.")
        asset = json.loads(run("gh", "api", "--method", "POST",
                               endpoint + "?name=" + quote(Path(info["file"]).name, safe=""),
                               "-H", "Content-Type: image/gif", "--input", info["file"]))
        release["assets"].append(asset)
    asset = matching_asset(repo, tag, release, info)
    return {"release": release["html_url"], "draft": release["draft"],
            "asset": asset["browser_download_url"], "asset_id": asset["id"],
            "reused": reused, "ready_for_embed": not release["draft"], "gif": info}


def make_block(entries):
    if not isinstance(entries, list) or not entries:
        raise ValueError("The gallery manifest must be a nonempty JSON array.")
    images = []
    for item in entries:
        if not isinstance(item, dict):
            raise ValueError("Each gallery item must be an object.")
        source = asset_url(item["asset"])
        alt = item.get("alt", "")
        if not isinstance(alt, str) or not alt.strip() or re.search(r"[\x00-\x1f\x7f]", alt):
            raise ValueError("Write a meaningful, single-line alt description for each image.")
        image = f'<img src="{html.escape(source, quote=True)}" alt="{html.escape(alt, quote=True)}" width="100%" />'
        if item.get("href"):
            image = f'<a href="{html.escape(link_target(item["href"]), quote=True)}">{image}</a>'
        images.append(image)
    return START + "\n\n" + "\n\n".join(images) + "\n\n" + END


def update_markdown(text, entries, replace_line=None):
    block = make_block(entries)
    lines = text.splitlines(keepends=True)
    starts = [i for i, line in enumerate(lines) if line.rstrip("\r\n") == START]
    ends = [i for i, line in enumerate(lines) if line.rstrip("\r\n") == END]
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
        raise ValueError("Create one ordered pair of standalone gallery markers or supply an exact --replace-line.")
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


def embed(path, entries, replace_line=None):
    p = Path(path)
    if p.suffix.lower() != ".md" or not p.is_file() or p.is_symlink():
        raise ValueError("Choose an existing, non-symlink Markdown file.")
    original = p.read_bytes().decode("utf-8")
    updated = update_markdown(original, entries, replace_line)
    if updated != original:
        p.write_bytes(updated.encode("utf-8"))
    return {"readme": str(p), "changed": original != updated, "images": len(entries)}


class GalleryParser(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.source = source
        self.anchors = []
        self.matches = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a":
            self.anchors.append(attrs.get("href", ""))
        if tag == "img" and self.source in (attrs.get("src"), attrs.get("data-canonical-src")):
            self.matches.append({"width": attrs.get("width"), "alt": attrs.get("alt", ""),
                                 "href": self.anchors[-1] if self.anchors else None})

    def handle_endtag(self, tag):
        if tag == "a" and self.anchors:
            self.anchors.pop()


def verify(repo, branch, asset, readmes, href=None, expected_size=None, sha256=None, max_bytes=MAX_BYTES):
    repo_name(repo)
    asset_url(asset)
    if not branch or branch.startswith("-") or re.search(r"[\s\x00-\x1f\x7f]", branch):
        raise ValueError("An explicit branch is required.")
    if max_bytes <= 0:
        raise ValueError("File budget must be positive.")
    if expected_size is not None and expected_size <= 0:
        raise ValueError("Expected size must be positive.")
    if sha256 and not re.fullmatch(r"[0-9a-fA-F]{64}", sha256):
        raise ValueError("Expected SHA-256 must contain 64 hexadecimal digits.")
    if href:
        link_target(href)
    checks = []
    for readme in readmes:
        parts = readme.split("/")
        if any(part in ("", ".", "..") for part in parts) or "\\" in readme or not readme.lower().endswith(".md"):
            raise ValueError("Use a repository-relative Markdown path.")
        url = f"https://github.com/{repo}/blob/{quote(branch, safe='')}/{quote(readme, safe='/')}"
        with urlopen(Request(url, headers={"User-Agent": UA}), timeout=30) as res:
            page = res.read(12 * 1024 * 1024).decode("utf-8", errors="replace")
        parser = GalleryParser(asset)
        parser.feed(page)
        valid = [m for m in parser.matches if m["width"] == "100%" and m["alt"].strip()]
        if href:
            valid = [m for m in valid if m["href"] and urljoin(url, m["href"]) == urljoin(url, href)]
        if not valid:
            raise RuntimeError(f"No expected full-width GIF image, alt text and requested link found at {url}.")
        checks.append({"page": url, "full_width_image": True, "link_checked": bool(href)})
    with urlopen(Request(asset, headers={"User-Agent": UA, "Accept-Encoding": "identity"}), timeout=30) as res:
        status = res.status
        mime = res.headers.get_content_type()
        data = res.read(max_bytes + 1)
    if status != 200 or mime not in ("image/gif", "application/octet-stream") or len(data) > max_bytes:
        raise RuntimeError(f"Unexpected GIF response: HTTP {status}, {mime}, or file budget exceeded.")
    info = inspect_gif_bytes(data)
    actual_hash = hashlib.sha256(data).hexdigest()
    if expected_size is not None and len(data) != expected_size:
        raise RuntimeError("Published GIF size differs from the inspected file.")
    if sha256 and actual_hash != sha256.lower():
        raise RuntimeError("Published GIF SHA-256 differs from the inspected file.")
    if not info["infinite_loop"]:
        raise RuntimeError("Published GIF is not configured for an infinite loop.")
    return {"pages": checks, "asset": asset, "status": status, "mime": mime, "size": len(data),
            "sha256": actual_hash, **info, "browser_animation_tested": False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("inspect")
    p.add_argument("file"); p.add_argument("--max-bytes", type=int, default=MAX_BYTES)
    p = sub.add_parser("upload")
    p.add_argument("--repo", required=True); p.add_argument("--tag", required=True)
    p.add_argument("--publish", action="store_true"); p.add_argument("file")
    p.add_argument("--max-bytes", type=int, default=MAX_BYTES)
    p = sub.add_parser("embed")
    source = p.add_mutually_exclusive_group(required=True)
    source.add_argument("--asset"); source.add_argument("--manifest")
    p.add_argument("--href"); p.add_argument("--alt"); p.add_argument("--readme", required=True)
    p.add_argument("--replace-line")
    p = sub.add_parser("verify")
    p.add_argument("--repo", required=True); p.add_argument("--branch", required=True)
    p.add_argument("--asset", required=True); p.add_argument("--readme", action="append", required=True)
    p.add_argument("--href"); p.add_argument("--expected-size", type=int); p.add_argument("--sha256")
    p.add_argument("--max-bytes", type=int, default=MAX_BYTES)
    args = parser.parse_args()
    try:
        if args.command == "inspect":
            result = inspect_gif(args.file, args.max_bytes)
        elif args.command == "upload":
            result = upload(args.repo, args.tag, args.file, args.publish, args.max_bytes)
        elif args.command == "embed":
            if args.manifest:
                if args.href or args.alt:
                    raise ValueError("Put href and alt in each manifest entry when using --manifest.")
                entries = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
            else:
                entries = [{"asset": args.asset, "href": args.href, "alt": args.alt}]
            result = embed(args.readme, entries, args.replace_line)
        else:
            result = verify(args.repo, args.branch, args.asset, args.readme, args.href,
                            args.expected_size, args.sha256, args.max_bytes)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except (ValueError, RuntimeError, OSError, KeyError, TypeError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
