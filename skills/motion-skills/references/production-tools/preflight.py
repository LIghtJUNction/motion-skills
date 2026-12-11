#!/usr/bin/env python3
"""Read-only local manifest/SRT preflight. No network, subprocess, or writes."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import sys

STAMP = r'(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})'
TIMING = re.compile(r'^' + STAMP + r' --> ' + STAMP + r'$')


def seconds(parts):
    h, m, s, ms = map(int, parts)
    return h * 3600 + m * 60 + s + ms / 1000


def inspect(manifest_path):
    manifest_path = Path(manifest_path).resolve(strict=True)
    data = json.loads(manifest_path.read_text(encoding='utf-8'))
    if not isinstance(data, dict):
        raise ValueError('manifest must be an object')
    duration = data.get('duration_seconds')
    if isinstance(duration, bool) or not isinstance(duration, (int, float)) or not math.isfinite(duration) or duration <= 0:
        raise ValueError('duration_seconds must be finite and positive')
    assets = data.get('assets')
    if not isinstance(assets, list) or not assets:
        raise ValueError('assets must be a nonempty array')
    errors = []
    root = manifest_path.parent
    seen = set()
    for i, item in enumerate(assets):
        label = f'asset[{i}]'
        if not isinstance(item, dict):
            raise ValueError(f'{label} must be an object')
        name = item.get('path')
        if not isinstance(name, str) or not name or Path(name).is_absolute() or '://' in name:
            errors.append(f'{label}: expected relative local path')
            continue
        try:
            path = (root / name).resolve(strict=True)
            path.relative_to(root)
            if not path.is_file():
                raise ValueError('not a regular file')
        except (OSError, ValueError, RuntimeError):
            errors.append(f'{label}: missing file or path escapes manifest directory')
            continue
        if path in seen:
            errors.append(f'{label}: duplicate resolved path')
        seen.add(path)
        # A declaration is evidence to review, never an automated legal verdict.
        if item.get('rights') not in ('original', 'licensed', 'public-domain'):
            errors.append(f'{label}: rights must be original, licensed, or public-domain')
        if not isinstance(item.get('evidence'), str) or not item['evidence'].strip():
            errors.append(f'{label}: missing rights evidence note')
        expected = item.get('sha256')
        if expected is not None:
            if not isinstance(expected, str) or not re.fullmatch(r'[0-9a-f]{64}', expected):
                errors.append(f'{label}: sha256 must be 64 lowercase hex characters')
            else:
                digest = hashlib.sha256()
                with path.open('rb') as handle:
                    for block in iter(lambda: handle.read(1024 * 1024), b''):
                        digest.update(block)
                if digest.hexdigest() != expected:
                    errors.append(f'{label}: sha256 mismatch')
        if item.get('role') == 'captions':
            text = path.read_text(encoding='utf-8-sig').replace('\r\n', '\n').strip()
            blocks = re.split(r'\n\s*\n', text) if text else []
            if not blocks:
                errors.append(f'{label}: empty SRT')
            previous_end = 0
            for number, block in enumerate(blocks, 1):
                lines = block.splitlines()
                match = TIMING.fullmatch(lines[1]) if len(lines) >= 3 else None
                if not match or lines[0] != str(number) or not ''.join(lines[2:]).strip():
                    errors.append(f'{label}: invalid SRT cue {number}')
                    continue
                start, end = seconds(match.groups()[:4]), seconds(match.groups()[4:])
                if start < previous_end or end <= start or end > duration:
                    errors.append(f'{label}: overlapping, reversed, or out-of-range cue {number}')
                previous_end = end
    return {'status': 'failed' if errors else 'passed', 'errors': errors,
            'assets_checked': len(assets), 'rights_review': 'pending-human-review',
            'visual_playback_listening': 'not-reviewed'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', help='local JSON; asset paths relative to its directory')
    args = parser.parse_args()
    try:
        report = inspect(args.manifest)
    except (OSError, ValueError, UnicodeError, RuntimeError) as error:
        print(json.dumps({'status': 'invalid-input', 'error': str(error)}, ensure_ascii=False))
        return 2
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 1 if report['errors'] else 0


if __name__ == '__main__':
    sys.exit(main())
