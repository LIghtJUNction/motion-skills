#!/usr/bin/env python3
"""Render dry notes, songbook guide scores or a level-matched listening round."""
import argparse
import base64
import json
import math
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np

from timbres import BANK, SR, imaginary, note, pcm
from timbres.sfz import export_sfz

# Onset, gate, MIDI and touch. Each voice gets the same seven gestures.
PHRASE = [
    (.08, .86, 62, .59), (1.20, .74, 69, .88), (2.02, .85, 67, .68),
    (3.18, .43, 65, .80), (3.72, .84, 64, .60), (4.90, .48, 60, .46),
    (5.51, 1.04, 62, .70),
]


def family(voice):
    return '虚构乐器' if BANK[voice].model is imaginary else '乐器原型'


def number(value, label, low, high):
    if type(value) not in (float, int) or not low <= value <= high:
        raise ValueError(f"{label} must be in [{low}, {high}]")
    return value


def score(data, override=None, seed=0, sr=SR):
    """Play only pitched music cues with absolute onsets. Preserve guide timing."""
    if not isinstance(data, dict) or not isinstance(data.get('cues'), list) or not data['cues']:
        raise ValueError("Expected a nonempty songbook score")
    duration = number(data.get('duration'), 'duration', .04, 600)
    notes, bright = [], []
    for i, c in enumerate(data['cues']):
        if not isinstance(c, dict) or c.get('stem', 'music') != 'music':
            raise ValueError(f"Cue {i+1} requires a pitched music part")
        instrument = override or c.get('voice')
        if not isinstance(instrument, str) or instrument not in BANK:
            raise ValueError(f"Cue {i+1} needs an instrument ID or --voice")
        at = number(c.get('at'), 'at', 0, duration)
        gate = number(c.get('duration'), 'cue duration', .04, 12)
        if at + gate > duration + 1e-7:
            raise ValueError(f"Cue {i+1} exceeds the score duration")
        keys = c.get('notes')
        if not isinstance(keys, list) or not keys:
            raise ValueError(f"Cue {i+1} needs MIDI notes")
        touch = number(c.get('velocity', .75), 'velocity', 0, 1)
        gain = 10 ** (number(c.get('gainDb', -6), 'gainDb', -96, 0) / 20) / math.sqrt(len(keys))
        for key in keys:
            number(key, 'MIDI note', 24, 96)
            notes.append((instrument, at, key, gate, touch, gain))
            if touch and instrument in ('cedar', 'mute', 'tine', 'bronze', 'rosewood') and key >= 60:
                bright.append(at)
    run = []
    for at in sorted(bright):
        if run and at - run[-1] < .04:
            continue
        if run and at - run[-1] > 1:
            run.clear()
        run.append(at)
        if len(run) >= 3:
            raise ValueError(f"Repeated bright attacks at {run} s. Lower the line or use sustained notes.")
    mix = np.zeros(round(duration * sr))
    for i, (instrument, at, key, gate, touch, gain) in enumerate(notes):
        start = round(sr * at)
        y = note(instrument, key, gate, touch, sr, seed + i)
        part = mix[start:start + len(y)]
        part += gain * y[:len(part)]
    end = min(len(mix), round(.015 * sr))
    mix[-end:] *= np.linspace(1, 0, end)
    return mix * min(1, .87 / max(1e-9, np.max(np.abs(mix))))


def write(path, data):
    with path.open('xb') as f:
        f.write(data)


def ffmpeg(y, *flags, output='pipe:1'):
    return subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', 'pipe:0', *flags, output],
                          input=pcm(y), capture_output=True, check=True)


def audition(folder, seed):
    folder.mkdir(parents=True, exist_ok=False)
    takes = []
    target = -19.
    for voice in BANK:
        data = dict(duration=8, cues=[dict(at=a, duration=d, notes=[m], velocity=v, gainDb=0)
                                      for a, d, m, v in PHRASE])
        y = score(data, voice, seed)
        stats = ffmpeg(y, '-af', 'loudnorm=print_format=json', '-f', 'null').stderr.decode()
        values = json.loads(stats[stats.rindex('{'):stats.rindex('}') + 1])
        loudness = float(values['input_i'])
        # Measure only. Lower the shared target to protect the sharpest transient.
        target = min(target, loudness - float(values['input_tp']) - 2.)
        takes.append((voice, y, loudness))
    clips, sequence = [], []
    for index, (voice, raw, loudness) in enumerate(takes, 1):
        y = raw * 10 ** ((target - loudness) / 20)
        sequence.append(y)
        write(folder / f'{index:02}.wav', pcm(y))
        with TemporaryDirectory() as tmp:
            encoded = Path(tmp) / 'clip.mp3'
            ffmpeg(y, '-c:a', 'libmp3lame', '-b:a', '192k', output=encoded)
            mp3 = encoded.read_bytes()
        wave_data = np.abs(y).reshape(120, -1).max(axis=1)
        clips.append(dict(id=voice, name=BANK[voice].name, family=family(voice),
                          desc=BANK[voice].sound, wave=(wave_data / wave_data.max()).round(4).tolist(),
                          src='data:audio/mpeg;base64,' + base64.b64encode(mp3).decode()))
    template = (Path(__file__).parent / 'timbres' / 'listen.template.html').read_text(encoding='utf8')
    html = template.replace('__CLIPS__', json.dumps(clips, ensure_ascii=False).replace('</', '<\\/'))
    write(folder / 'index.html', html.encode())
    write(folder / 'blind.wav', pcm(np.concatenate(sequence)))
    print(f"{folder / 'index.html'} · {len(clips)} × 8 s · {target:.2f} LUFS · pending listening")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='cmd', required=True)
    commands.add_parser('list')
    one = commands.add_parser('note')
    one.add_argument('voice', choices=BANK)
    one.add_argument('midi', type=float)
    one.add_argument('--seconds', type=float, default=1.)
    one.add_argument('--velocity', type=float, default=.75)
    line = commands.add_parser('line', help='Render a continuous phrase with a single attack')
    line.add_argument('voice', choices=['silk', 'haze', 'throat'])
    line.add_argument('file', type=Path)
    song = commands.add_parser('score')
    song.add_argument('file', type=Path)
    song.add_argument('--voice', choices=BANK)
    listening = commands.add_parser('audition')
    samples = commands.add_parser('sfz')
    for sub in (one, song, listening, samples, line):
        sub.add_argument('output', type=Path)
        sub.add_argument('--seed', type=int, default=17)
    args = parser.parse_args()
    if args.cmd == 'list':
        for i, (key, item) in enumerate(BANK.items(), 1):
            lo, hi = item.register
            print(f"{i:02} {key:10} {family(key)}  {item.name}  {lo}–{hi}  {item.sound}")
        return
    if args.seed < 0:
        parser.error("Seed must be nonnegative")
    try:
        if args.cmd == 'sfz':
            export_sfz(args.output, args.seed)
            print(f"{len(BANK)} SFZ maps in {args.output}")
            return
        if args.cmd == 'audition':
            return audition(args.output, args.seed)
        if args.cmd == 'line':
            from timbres.legato import phrase
            data = json.loads(args.file.read_text(encoding='utf8'))
            if not isinstance(data, dict):
                raise ValueError('Expected a phrase with duration and points')
            y = phrase(args.voice, data.get('points'), data.get('duration'), args.seed)
        elif args.cmd == 'note':
            y = note(args.voice, args.midi, args.seconds, args.velocity, SR, args.seed)
        else:
            y = score(json.loads(args.file.read_text(encoding='utf8')), args.voice, args.seed)
        write(args.output, pcm(y))
        print(args.output)
    except subprocess.CalledProcessError as exc:
        parser.error(exc.stderr.decode(errors='replace')[-500:])
    except (ValueError, TypeError, OSError) as exc:
        parser.error(str(exc))


if __name__ == '__main__':
    main()
