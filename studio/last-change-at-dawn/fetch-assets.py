#!/usr/bin/env python3
"""Restore the downloaded assets pinned by asset-manifest.json.

Examples:
    python fetch-assets.py                 # Reuse verified files; fetch missing stock.
    python fetch-assets.py --check-only    # Verify all seven assets without networking.
    python fetch-assets.py --root /path/to/project

The two original imagegen character sheets must be supplied separately. This
script uses only Python's standard library and never changes manifest hashes.
"""

from __future__ import annotations

import argparse
from contextlib import contextmanager
import hashlib
from http.client import HTTPException
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time
from urllib.error import URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import zipfile


CHUNK_SIZE = 256 * 1024


class AssetError(Exception):
    """An asset could not be restored with its pinned content."""


def project_path(root: Path, relative: str) -> Path:
    """Resolve a manifest path inside the selected project directory."""
    value = Path(relative)
    if value.is_absolute() or ".." in value.parts:
        raise AssetError(f"Expected a project-relative path: {relative!r}")
    destination = (root / value).resolve()
    if not destination.is_relative_to(root):
        raise AssetError(f"Path leaves the project directory: {relative!r}")
    return destination


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(CHUNK_SIZE), b""):
            digest.update(block)
    return digest.hexdigest()


def verify(path: Path, expected_hash: str, expected_size: int) -> None:
    if not path.is_file():
        raise AssetError(f"File is missing: {path}")
    actual_size = path.stat().st_size
    actual_hash = sha256(path)
    if actual_hash != expected_hash or actual_size != expected_size:
        raise AssetError(
            f"Integrity mismatch for {path.name}:\n"
            f"  expected SHA-256 {expected_hash} ({expected_size} bytes)\n"
            f"  received SHA-256 {actual_hash} ({actual_size} bytes)"
        )


def is_verified(path: Path, expected_hash: str, expected_size: int) -> bool:
    try:
        verify(path, expected_hash, expected_size)
        return True
    except (AssetError, OSError):
        return False


@contextmanager
def temporary_path(parent: Path, prefix: str):
    """Place temporary data beside its target so replacement stays atomic."""
    parent.mkdir(parents=True, exist_ok=True)
    descriptor, filename = tempfile.mkstemp(prefix=prefix, dir=parent)
    os.close(descriptor)
    path = Path(filename)
    try:
        yield path
    finally:
        path.unlink(missing_ok=True)


def download(url: str, target: Path, size: int, timeout: float, retries: int) -> None:
    if urlparse(url).scheme != "https":
        raise AssetError(f"Expected an HTTPS download URL: {url!r}")
    request = Request(url, headers={"User-Agent": "AnimeRemakeAssetFetcher/1.0"})
    for attempt in range(retries + 1):
        try:
            with urlopen(request, timeout=timeout) as response, target.open("wb") as output:
                downloaded = 0
                while True:
                    block = response.read(CHUNK_SIZE)
                    if not block:
                        break
                    downloaded += len(block)
                    if downloaded > size:
                        raise AssetError(
                            f"Downloaded content exceeds pinned size ({size} bytes): {url}\n"
                            "The source may have changed; the existing asset and manifest are unchanged."
                        )
                    output.write(block)
                output.flush()
                os.fsync(output.fileno())
            return
        except (URLError, TimeoutError, OSError, HTTPException) as error:
            if attempt == retries:
                raise AssetError(f"Download failed after {attempt + 1} attempt(s): {url}\n  {error}") from error
            time.sleep(min(2 ** attempt, 4))


def extract_paper_member(archive: Path, target: Path, asset: dict) -> None:
    """Read one named color map; never extract the archive as a directory."""
    member_name = asset["download"]["archive_member"]
    with zipfile.ZipFile(archive) as bundle:
        member = bundle.getinfo(member_name)
        if member.is_dir() or member.file_size != asset["byte_length"]:
            raise AssetError(f"Unexpected ZIP member: {member_name}")
        with bundle.open(member, "r") as source, target.open("wb") as output:
            while True:
                block = source.read(CHUNK_SIZE)
                if not block:
                    break
                output.write(block)
            output.flush()
            os.fsync(output.fileno())


def restore(asset: dict, root: Path, timeout: float, retries: int) -> None:
    destination = project_path(root, asset["path"])
    specification = asset.get("download")
    if not specification:
        raise AssetError(f"No downloadable source for {asset['id']}")

    with temporary_path(destination.parent, f".{destination.name}.fetch-") as prepared:
        if specification["format"] == "file":
            download(specification["url"], prepared, asset["byte_length"], timeout, retries)
        elif specification["format"] == "zip":
            cache = project_path(root, specification["archive_cache_path"])
            archive_hash = specification["archive_sha256"]
            archive_size = specification["archive_byte_length"]
            if is_verified(cache, archive_hash, archive_size):
                extract_paper_member(cache, prepared, asset)
            else:
                with temporary_path(destination.parent, ".asset-archive-") as archive:
                    download(specification["url"], archive, archive_size, timeout, retries)
                    verify(archive, archive_hash, archive_size)
                    extract_paper_member(archive, prepared, asset)
                    verify(prepared, asset["sha256"], asset["byte_length"])
                    cache.parent.mkdir(parents=True, exist_ok=True)
                    os.replace(archive, cache)
        else:
            raise AssetError(f"Unknown download format: {specification['format']!r}")
        verify(prepared, asset["sha256"], asset["byte_length"])
        os.replace(prepared, destination)


def load_manifest(path: Path) -> list[dict]:
    document = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(document, dict) or document.get("schema_version") != 1 or not isinstance(document.get("assets"), list):
        raise AssetError("Expected manifest schema_version 1 with an assets list")
    seen = set()
    for asset in document["assets"]:
        identifier = asset["id"]
        if identifier in seen:
            raise AssetError(f"Duplicate asset ID: {identifier}")
        seen.add(identifier)
        if not re.fullmatch(r"[0-9a-f]{64}", asset["sha256"]):
            raise AssetError(f"Invalid SHA-256 for {identifier}")
        if not isinstance(asset["byte_length"], int) or asset["byte_length"] <= 0:
            raise AssetError(f"Invalid byte length for {identifier}")
        if asset["kind"] == "generated_original" and asset.get("download") is not None:
            raise AssetError(f"Generated asset must not claim a download source: {identifier}")
    return document["assets"]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--manifest", type=Path, default=Path(__file__).resolve().with_name("asset-manifest.json"))
    parser.add_argument("--root", type=Path, help="Destination project root; default: the manifest's directory")
    parser.add_argument("--check-only", action="store_true", help="Verify local files without downloading or changing anything")
    parser.add_argument("--timeout", type=float, default=30, help="Network connect/read timeout in seconds (default: 30)")
    parser.add_argument("--retries", type=int, default=2, help="Additional attempts for transient network failures (default: 2)")
    args = parser.parse_args()
    if args.timeout <= 0 or args.retries < 0:
        parser.error("--timeout must be positive and --retries must be nonnegative")
    try:
        manifest_path = args.manifest.resolve()
        root = (args.root or manifest_path.parent).resolve()
        assets = load_manifest(manifest_path)
        # Resolve every output before any writes, including cached archive paths.
        for asset in assets:
            project_path(root, asset["path"])
            specification = asset.get("download")
            if specification and specification.get("format") == "zip":
                project_path(root, specification["archive_cache_path"])
    except (AssetError, OSError, KeyError, TypeError, ValueError) as error:
        print(f"[manifest error] {error}", file=sys.stderr)
        return 2

    complete = 0
    for asset in assets:
        destination = project_path(root, asset["path"])
        if is_verified(destination, asset["sha256"], asset["byte_length"]):
            print(f"[ok] {asset['id']}: {asset['path']}")
            complete += 1
            continue
        if asset["kind"] == "generated_original":
            status = "missing" if not destination.is_file() else "hash mismatch"
            print(f"[generated asset {status}] {asset['path']}", file=sys.stderr)
            print(f"  {asset['restore_instruction']}", file=sys.stderr)
            print("  No network download or automatic regeneration was attempted.", file=sys.stderr)
            continue
        if args.check_only:
            try:
                verify(destination, asset["sha256"], asset["byte_length"])
            except (AssetError, OSError) as error:
                print(f"[check failed] {asset['id']}: {error}", file=sys.stderr)
            continue
        try:
            print(f"[restore] {asset['id']}: {asset['path']}")
            restore(asset, root, args.timeout, args.retries)
            print(f"[verified] {asset['id']}")
            complete += 1
        except (AssetError, OSError, KeyError, ValueError, zipfile.BadZipFile) as error:
            print(f"[restore failed] {asset['id']}: {error}", file=sys.stderr)
    print(f"Verified {complete}/{len(assets)} project assets.")
    return 0 if complete == len(assets) else 1


if __name__ == "__main__":
    raise SystemExit(main())
