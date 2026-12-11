#!/usr/bin/env python3
"""Offline audition-record gate; never infers heard performance from numbers."""
import argparse
import copy
import json
import math
from pathlib import Path
import sys

CHECKS = ('dry', 'meaning', 'naturalness', 'mixed', 'low_volume', 'mono', 'encoded')


def number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def review(data):
    if not isinstance(data, dict):
        raise ValueError('record must be an object')
    takes = data.get('takes')
    if not isinstance(takes, list) or len(takes) != 2:
        raise ValueError('exactly two connected takes required')
    ids, pending, failed, densities = set(), [], [], {}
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
            'scope': 'record consistency only; listening claims are user supplied'}


def self_test():
    example = Path(__file__).parents[1] / 'assets/voice-audition.example.json'
    data = json.loads(example.read_text(encoding='utf-8'))
    assert review(data)['status'] == 'pending'
    complete = copy.deepcopy(data)
    for take in complete['takes']:
        take['anchors'] = 'measured'
        take['checks'] = dict.fromkeys(CHECKS, 'heard')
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
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return 0
    if not args.record:
        parser.error('record or --self-test required')
    try:
        result = review(json.loads(args.record.read_text(encoding='utf-8')))
    except (OSError, ValueError, TypeError) as exc:
        print('invalid record: ' + str(exc), file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return {'record_complete': 0, 'pending': 2, 'failed': 3}[result['status']]


if __name__ == '__main__':
    sys.exit(main())
