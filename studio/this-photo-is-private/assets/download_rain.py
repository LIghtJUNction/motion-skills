#!/usr/bin/env python3
"""Fetch the pinned official Rain archive and verify recorded asset members.

The third-party model, rig and textures remain outside Git. Existing files with
different bytes are preserved and reported rather than silently overwritten.
Use --verify-only with a cached archive to check it without network or writes.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil
import stat
import tempfile
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parent


def digest(path: Path) -> str:
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def verified(path: Path, sha256: str, size: int) -> bool:
    return path.is_file() and path.stat().st_size == size and digest(path) == sha256


def member_path(destination: Path, member: str) -> Path:
    relative = PurePosixPath(member)
    if relative.is_absolute() or '..' in relative.parts or '\\' in member:
        raise ValueError('Unsafe archive member: ' + member)
    path = destination.joinpath(*relative.parts)
    if not path.resolve().is_relative_to(destination.resolve()):
        raise ValueError('Archive member escapes destination: ' + member)
    return path


def main() -> None:
    record = json.loads((ROOT / 'rain-provenance.json').read_text())
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive', type=Path, default=ROOT / record['archive_path'])
    parser.add_argument('--destination', type=Path, default=ROOT / 'rain')
    parser.add_argument('--verify-only', action='store_true')
    args = parser.parse_args()
    archive = args.archive.resolve()
    destination = args.destination.resolve()

    if archive.exists():
        if not verified(archive, record['archive_sha256'], record['archive_bytes']):
            raise ValueError('Existing archive differs from the pinned source; retained: ' + str(archive))
    elif args.verify_only:
        raise FileNotFoundError('A cached archive is required for --verify-only: ' + str(archive))
    else:
        archive.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(prefix=archive.name + '.', suffix='.part', dir=archive.parent, delete=False) as temporary:
            pending = Path(temporary.name)
            try:
                request = urllib.request.Request(record['download_url'], headers={'User-Agent': 'motion-skills-rain-reproducer/1.0'})
                with urllib.request.urlopen(request, timeout=60) as response:
                    shutil.copyfileobj(response, temporary, length=1024 * 1024)
                temporary.flush()
                if not verified(pending, record['archive_sha256'], record['archive_bytes']):
                    raise ValueError('Downloaded Rain archive does not match the pinned SHA-256 and byte count.')
                if archive.exists():
                    raise FileExistsError('Archive appeared during download; retained: ' + str(archive))
                pending.replace(archive)
            finally:
                pending.unlink(missing_ok=True)

    with zipfile.ZipFile(archive) as source:
        bad_member = source.testzip()
        if bad_member is not None:
            raise ValueError('ZIP CRC check failed: ' + bad_member)
        for item in record['files']:
            member = item['archive_member']
            info = source.getinfo(member)
            if info.is_dir() or stat.S_ISLNK(info.external_attr >> 16):
                raise ValueError('Expected an ordinary file: ' + member)
            target = member_path(destination, member)
            content = source.read(info)
            if len(content) != item['bytes'] or hashlib.sha256(content).hexdigest() != item['sha256']:
                raise ValueError('Asset member differs from provenance: ' + member)
            if args.verify_only:
                continue
            if target.exists():
                if not verified(target, item['sha256'], item['bytes']):
                    raise ValueError('Existing asset differs; retained: ' + str(target))
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(prefix=target.name + '.', suffix='.part', dir=target.parent, delete=False) as temporary:
                pending = Path(temporary.name)
                try:
                    temporary.write(content)
                    temporary.flush()
                    if target.exists():
                        raise FileExistsError('Asset appeared during extraction; retained: ' + str(target))
                    pending.replace(target)
                finally:
                    pending.unlink(missing_ok=True)

    print(('Verified archive and members: ' if args.verify_only else 'Verified assets: ') + str(archive))
    print(record['attribution'] + ' | ' + record['license'])
    print(record['source_url'])


if __name__ == '__main__':
    main()
