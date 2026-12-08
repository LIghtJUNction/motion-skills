#!/usr/bin/env python3
"""Map MFA Mandarin phone intervals to rig controls and optional vowel targets.

The time boundaries come from acoustic forced alignment, not sound amplitude.
The mapping into a stylized face and the within-diphthong movement are authored
approximations. This is not facial motion capture or an accuracy guarantee.
"""
from __future__ import annotations
import argparse
import bisect
import hashlib
import json
import math
import re
from pathlib import Path

VOWELS = ('A', 'I', 'U', 'E', 'O')
CONTROLS = ('mouthOpen', 'lipRound', 'lipSpread', 'lipClose', 'lowerLipUp')
TONES = str.maketrans('', '', '˥˦˧˨˩')

def shape(category, vowels=None, **controls):
    return {'category': category,
            'vowels': {name: float((vowels or {}).get(name, 0)) for name in VOWELS},
            'controls': {name: float(controls.get(name, 0)) for name in CONTROLS}}

REST = shape('rest', lipClose=1)
CLOSED = shape('bilabial_closure', lipClose=1)
A = shape('open_vowel', {'A': .80}, mouthOpen=.70, lipSpread=.12)
I = shape('spread_vowel', {'I': .72}, mouthOpen=.20, lipSpread=.68)
U = shape('rounded_vowel', {'U': .78}, mouthOpen=.18, lipRound=.85)
E = shape('mid_vowel', {'E': .65}, mouthOpen=.38, lipSpread=.25)
O = shape('rounded_open_vowel', {'O': .75}, mouthOpen=.46, lipRound=.75)

def base_phone(phone):
    return re.sub(r'_(?:B|E|I|S)$', '', phone.translate(TONES))

def phone_shape(phone, word=''):
    p = base_phone(phone)
    if p in ('', 'sil', 'sp', '<eps>'):
        return REST
    if p in ('spn', '<unk>'):
        raise ValueError(f'Unrecognized speech in acoustic alignment: {phone!r}')
    if p.startswith(('p', 'm')):
        return CLOSED
    if p == 'f':
        return shape('labiodental', {'I': .20}, mouthOpen=.10, lowerLipUp=.90)
    if p in ('a', 'aj', 'aw'):
        return A
    if p in ('i', 'j'):
        return I
    if p in ('u', 'w'):
        return U
    if p in ('y', 'ɥ'):
        return shape('rounded_front_vowel', {'U': .62, 'I': .18}, mouthOpen=.18, lipRound=.78, lipSpread=.12)
    if p == 'o' and word in ('这', '这次', '二'):
        # The model's broad o label also covers Mandarin unrounded e/er.
        # Preserve that lexical distinction when selecting the face pose.
        return shape('unrounded_mid_back_vowel', {'E': .58}, mouthOpen=.34, lipSpread=.12)
    if p in ('o', 'ow'):
        return O
    if p in ('e', 'ej', 'ə'):
        return E
    if p in ('z̩', 'ʐ̩'):
        return shape('apical_vowel', {'I': .36, 'E': .10}, mouthOpen=.14, lipSpread=.28)
    if p in ('n', 'ŋ', 'ɲ', 'l', 'ʎ', 'ɻ'):
        return shape('tongue_consonant', {'E': .12}, mouthOpen=.13)
    if any(p.startswith(c) for c in ('ts', 'tɕ', 'ʈʂ', 's', 'ʂ', 'ɕ', 'ʐ')):
        return shape('sibilant', {'I': .20}, mouthOpen=.10, lipSpread=.22)
    if p.startswith(('k', 't', 'x', 'ʔ')):
        return shape('open_consonant', {'E': .13}, mouthOpen=.15)
    raise ValueError(f'No authored mouth mapping for MFA phone {phone!r} ({p!r})')

def lerp_shape(a, b, q):
    q = max(0, min(1, q))
    return {'category': b['category'], **{
        group: {k: a[group][k] * (1-q) + b[group][k] * q for k in a[group]}
        for group in ('vowels', 'controls')}}

def shaped_at(cue, t):
    initial = phone_shape(cue['phone'], cue.get('word',''))
    terminal = {'aj': I, 'aw': U, 'ej': I, 'ow': U}.get(base_phone(cue['phone']))
    if terminal is None:
        return initial
    progress = (t-cue['start']) / max(.001, cue['end']-cue['start'])
    return lerp_shape(initial, terminal, max(0, min(1, (progress-.42)/.45)))

def read_textgrid(path):
    text = Path(path).read_text(encoding='utf-8-sig')
    number = r'([-+0-9.eE]+)'
    result = {}
    for section in re.split(r'\n\s*item \[\d+\]:\s*', text)[1:]:
        name_match = re.search(r'\bname\s*=\s*"([^"]*)"', section)
        if not name_match:
            continue
        intervals = []
        pattern = r'intervals \[\d+\]:\s*xmin\s*=\s*'+number+r'\s*xmax\s*=\s*'+number+r'\s*text\s*=\s*"((?:[^"\n]|"")*)"'
        for match in re.finditer(pattern, section):
            a, b, label = match.groups()
            intervals.append({'start': float(a), 'end': float(b), 'label': label.replace('""', '"')})
        result[name_match.group(1)] = intervals
    phone_tiers = [v for k, v in result.items() if k == 'phones' or k.endswith(' - phones')]
    if len(phone_tiers) != 1:
        raise ValueError(f'{path}: expected one MFA phones tier in long TextGrid format; found {list(result)}')
    return phone_tiers[0], result

def evaluate(cues, t):
    starts = [x['start'] for x in cues]
    i = bisect.bisect_right(starts, t)-1
    if i < 0 or t >= cues[i]['end']:
        return REST
    cue = cues[i]
    target = shaped_at(cue, t)
    # Short, bounded transitions preserve complete bilabial closure at the
    # middle of its measured interval instead of opening the jaw on every peak.
    blend = min(.025, (cue['end']-cue['start'])*.22)
    if blend > 0 and t < cue['start']+blend:
        previous = shaped_at(cues[i-1], cues[i-1]['end']) if i and abs(cues[i-1]['end']-cue['start']) < .002 else REST
        target = lerp_shape(previous, target, (t-cue['start'])/blend)
    elif blend > 0 and t > cue['end']-blend:
        following = shaped_at(cues[i+1], cues[i+1]['start']) if i+1 < len(cues) and abs(cues[i+1]['start']-cue['end']) < .002 else REST
        target = lerp_shape(target, following, (t-(cue['end']-blend))/blend)
    return target

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--alignment-dir', type=Path, required=True)
    parser.add_argument('--manifest', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--corpus-record', type=Path, help='ASCII token to Chinese word record from prepare_corpus.py')
    parser.add_argument('--fps', type=int, default=60)
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text())
    token_words = {}
    if args.corpus_record:
        record = json.loads(args.corpus_record.read_text())
        token_words = {info['token']: word for word, info in record['lexicon'].items()}
    clips = []
    for line in manifest['lines']:
        matches = list(args.alignment_dir.rglob(f"{line['id']}.TextGrid"))
        if len(matches) != 1:
            raise ValueError(f"{line['id']}: expected exactly one aligned TextGrid, found {matches}")
        intervals, tiers = read_textgrid(matches[0])
        word_tiers = [v for k,v in tiers.items() if k == 'words' or k.endswith(' - words')]
        aligned_words = word_tiers[0] if len(word_tiers) == 1 else []
        cues = []
        for x in intervals:
            if x['end'] <= x['start']:continue
            midpoint = (x['start']+x['end'])/2
            token = next((w['label'] for w in aligned_words if w['start'] <= midpoint < w['end']), '')
            word = token_words.get(token,token)
            cues.append({'start':x['start'], 'end':x['end'], 'phone':x['label'], 'word':word, **phone_shape(x['label'],word)})
        duration = float(line['duration'])
        if any(c['start'] < 0 or c['end'] > duration+.03 for c in cues):
            raise ValueError(f"{line['id']}: aligned interval outside audio")
        if any(a['end'] > b['start']+.0001 for a,b in zip(cues,cues[1:])):
            raise ValueError(f"{line['id']}: overlapping phone intervals")
        samples = []
        for frame in range(math.ceil(duration*args.fps)+1):
            t = min(frame/args.fps, duration)
            sample = evaluate(cues, t)
            samples.append({'t': round(t,6), **{group:{k:round(v,5) for k,v in sample[group].items()}
                                             for group in ('vowels','controls')}})
        clips.append({'id':line['id'], 'text':line['text'], 'duration':duration,
                      'alignment_sha256':hashlib.sha256(matches[0].read_bytes()).hexdigest(),
                      'phone_intervals':cues, 'samples':samples})
    payload = {'schema_version':1, 'method':'MFA Mandarin acoustic phone forced alignment',
               'acoustic_model':'mandarin_mfa v3.0.0', 'dictionary':'mandarin_china_mfa v3.0.0',
               'fps':args.fps, 'timeline':'Clip-local seconds; add each clip start exactly once.',
               'mapping_note':'Authored stylized-face mapping, including within-diphthong shape transitions. Not facial capture; not a claim of zero alignment error.',
               'controls_note':'Normalized controls: mouthOpen, lipRound, lipSpread, lipClose, lowerLipUp. Reset the mouth between samples; lipClose must override jaw opening. Calibrate the actual rig with a mouth-pose contact sheet.',
               'clips':clips}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'output':str(args.output),'clips':len(clips),'phones':sum(len(c['phone_intervals']) for c in clips)}))

if __name__ == '__main__':
    main()
