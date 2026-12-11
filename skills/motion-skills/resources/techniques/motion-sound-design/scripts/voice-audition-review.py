#!/usr/bin/env python3
"""Offline audition-record gate; never infers heard performance from numbers."""
import argparse
import copy
import hashlib
import json
import math
from pathlib import Path
import sys

CHECKS = ('dry', 'meaning', 'naturalness', 'mixed', 'low_volume', 'mono', 'encoded')


def number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def material_binding(take, base_dir=None):
    """Local SHA-256 snapshot; audio_files paths are relative to the record.

    Bind before listening with --bind, then mark checks as heard. Keep records
    containing private paths/digests local; this tool never uploads anything.
    """
    material = {key: take.get(key) for key in
                ('id', 'text', 'revision', 'direction', 'start', 'stress', 'end', 'anchors')}
    files = take.get('audio_files', {})
    if not isinstance(files, dict) or any(
            not isinstance(key, str) or not key.strip() or
            not isinstance(path, str) or not path.strip()
            for key, path in files.items()):
        raise ValueError('audio_files must map material names to local paths')
    material['audio_files'] = {}
    for key, path in sorted(files.items()):
        digest = hashlib.sha256()
        with ((Path(base_dir) if base_dir is not None else Path.cwd()) / path).open('rb') as stream:
            for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                digest.update(chunk)
        material['audio_files'][key] = {'path': path, 'sha256': digest.hexdigest()}
    payload = json.dumps(material, ensure_ascii=False, sort_keys=True,
                         separators=(',', ':'), allow_nan=False).encode('utf-8')
    return {'version': 1, 'sha256': hashlib.sha256(payload).hexdigest()}


def bind_record(data, base_dir=None):
    """Prepare a review without inheriting listening claims from other material."""
    review(data, base_dir)
    bound = copy.deepcopy(data)
    for take in bound['takes']:
        binding = material_binding(take, base_dir)
        if take.get('review_binding') != binding:
            take['checks'] = dict.fromkeys(CHECKS, 'pending')
        take['review_binding'] = binding
    return bound


def review(data, base_dir=None):
    if not isinstance(data, dict):
        raise ValueError('record must be an object')
    takes = data.get('takes')
    if not isinstance(takes, list) or len(takes) != 2:
        raise ValueError('exactly two connected takes required')
    ids, pending, failed, densities, bindings = set(), [], [], {}, {}
    for take in takes:
        if not isinstance(take, dict):
            raise ValueError('take must be an object')
        ident = take.get('id')
        if not isinstance(ident, str) or not ident.strip() or ident in ids:
            raise ValueError('take IDs must be unique nonempty strings')
        ids.add(ident)
        text = take.get('text')
        if not isinstance(text, str) or not text.strip():
            raise ValueError('spoken text required')
        if not isinstance(take.get('revision'), str) or not take['revision'].strip():
            raise ValueError('take revision required')
        start, stress, end = (take.get(k) for k in ('start', 'stress', 'end'))
        if not all(number(x) for x in (start, stress, end)) or not 0 <= start <= stress < end:
            raise ValueError('require finite 0 <= start <= stress < end')
        if take.get('anchors') not in ('measured', 'illustrative'):
            raise ValueError('anchors must be measured or illustrative')
        if take['anchors'] != 'measured':
            pending.append(ident + ': anchors')
        checks = take.get('checks')
        if not isinstance(checks, dict) or set(checks) != set(CHECKS):
            raise ValueError('complete listening checklist required')
        for key, status in checks.items():
            if status not in ('heard', 'failed', 'pending'):
                raise ValueError('invalid listening status')
            if status == 'pending':
                pending.append(ident + ': ' + key)
            if status == 'failed':
                failed.append(ident + ': ' + key)
        current = material_binding(take, base_dir)
        saved = take.get('review_binding')
        bindings[ident] = 'unbound' if saved is None else 'current' if saved == current else 'stale'
        if bindings[ident] != 'current':
            pending.append(ident + ': ' + bindings[ident] + ' review binding; rebind and listen again')
        # Diagnostic only: punctuation remains included; no universal speed pass.
        densities[ident] = round(len(text) / (end - start), 2)
    selected = data.get('selected')
    if selected is not None and selected not in ids:
        raise ValueError('selected take does not exist')
    if selected is None:
        pending.append('selection')
    elif not isinstance(data.get('reason'), str) or not data['reason'].strip():
        raise ValueError('selection needs an audible reason')
    return {'status': 'failed' if failed else 'pending' if pending else 'record_complete',
            'failed': failed, 'pending': pending, 'characters_per_second': densities,
            'bindings': bindings,
            'scope': 'record consistency only; listening claims are user supplied'}


def self_test():
    example = Path(__file__).parents[1] / 'assets/voice-audition.example.json'
    data = json.loads(example.read_text(encoding='utf-8'))
    assert review(data)['status'] == 'pending'
    complete = copy.deepcopy(data)
    for take in complete['takes']:
        take['anchors'] = 'measured'
        take['checks'] = dict.fromkeys(CHECKS, 'heard')
    for take in complete['takes']:
        take['review_binding'] = material_binding(take)
    complete.update(selected='B', reason='Fixture only: connected reminder intention.')
    assert review(complete)['status'] == 'record_complete'
    complete['takes'][0]['checks']['meaning'] = 'failed'
    assert review(complete)['status'] == 'failed'
    for mutate in (
        lambda d: d['takes'][0].update(stress=float('nan')),
        lambda d: d['takes'][0].update(start=-1),
        lambda d: d['takes'][0].update(end=True),
        lambda d: d['takes'][0].update(stress=20),
        lambda d: d['takes'][1].update(id='A'),
        lambda d: d.update(selected='missing'),
        lambda d: d['takes'][0]['checks'].update(dry='pass'),
    ):
        broken = copy.deepcopy(data)
        mutate(broken)
        try:
            review(broken)
        except ValueError:
            continue
        raise AssertionError('invalid record accepted')
    print('voice audition smoke: 10 checks passed; no audio generated')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('record', nargs='?', type=Path)
    parser.add_argument('--self-test', action='store_true')
    parser.add_argument('--bind', action='store_true',
                        help='print a locally bound record before listening; changed/unbound checks reset to pending')
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return 0
    if not args.record:
        parser.error('record or --self-test required')
    try:
        data = json.loads(args.record.read_text(encoding='utf-8'))
        if args.bind:
            print(json.dumps(bind_record(data, args.record.parent), ensure_ascii=False, indent=2))
            return 0
        result = review(data, args.record.parent)
    except (OSError, ValueError, TypeError) as exc:
        print('invalid record: ' + str(exc), file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return {'record_complete': 0, 'pending': 2, 'failed': 3}[result['status']]


if __name__ == '__main__':
    sys.exit(main())
