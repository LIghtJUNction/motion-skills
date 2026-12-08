#!/usr/bin/env python3
"""Refresh captions and measured take lengths without inventing new edit times."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
plan = json.loads((ROOT / 'timeline.json').read_text())
manifest = json.loads((ROOT / 'audio/dialogue-manifest.json').read_text())
recorded = {line['id']: line for line in manifest['lines']}
updated = []
for old in plan['lines']:
    line = {key: value for key, value in recorded[old['id']].items() if key != 'mouth_envelope'}
    line['start'] = old['start']
    line['end'] = round(old['start'] + line['duration'], 6)
    updated.append(line)
for current, following in zip(updated, updated[1:]):
    if current['end'] + .2 > following['start']:
        raise ValueError(f"Take {current['id']} no longer fits its edit slot; adjust the shared timeline before mixing.")
if updated[-1]['end'] + .2 > plan['duration']:
    raise ValueError('Last take exceeds film duration.')
plan['lines'] = updated
plan['captions'] = [
    {'line_id': line['id'], 'speaker': line['speaker'], 'text': line['text'],
     'start': round(max(0, line['start'] - .03), 6), 'end': round(line['end'] + .18, 6)}
    for line in updated
]

def timestamp(seconds):
    ms = round(seconds * 1000)
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'

srt = '\n\n'.join(
    f"{index}\n{timestamp(caption['start'])} --> {timestamp(caption['end'])}\n{caption['text']}"
    for index, caption in enumerate(plan['captions'], 1)
) + '\n'
(ROOT / 'timeline.json').write_text(json.dumps(plan, ensure_ascii=False, indent=2) + '\n')
(ROOT / 'captions.srt').write_text(srt)
print(f"Updated {len(updated)} takes and captions in the shared timeline; {plan['duration']} seconds.")
