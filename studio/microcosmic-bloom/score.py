#!/usr/bin/env python3
"""Render original deterministic score stems and measure the actual WAV mix."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import wave

import numpy as np
from scipy import signal


def midi(note):
    return 440.0 * 2 ** ((note - 69) / 12)


def envelope(t, duration, attack, release):
    a = np.clip(t / max(attack, .001), 0, 1)
    r = np.clip((duration - t) / max(release, .001), 0, 1)
    return np.sin(a * np.pi / 2) ** 2 * np.sin(r * np.pi / 2) ** 2


def synth(cue, sample_rate, rng):
    n = round(cue['duration'] * sample_rate)
    t = np.arange(n, dtype=np.float64) / sample_rate
    duration = cue['duration']
    voice = cue['voice']
    notes = cue.get('notes', [])
    x = np.zeros(n, dtype=np.float64)
    if voice == 'pad':
        for j, note in enumerate(notes):
            frequency = midi(note)
            phase = rng.uniform(0, 2 * np.pi)
            drift = .008 * np.sin(2 * np.pi * (.11 + j * .017) * t + phase)
            fundamental = np.sin(2 * np.pi * frequency * t + drift + phase)
            soft_harmonic = .13 * np.sin(2 * np.pi * frequency * 2 * t + phase * .7)
            shimmer = .045 * np.sin(2 * np.pi * frequency * 3 * t + phase * 1.3)
            x += (fundamental + soft_harmonic + shimmer) * (.94 + .06 * np.sin(2 * np.pi * .17 * t + phase))
        x /= math.sqrt(len(notes))
        x *= envelope(t, duration, cue['attack'], cue['release'])
    elif voice == 'crystal':
        frequency = midi(notes[0])
        for ratio, amplitude, decay in [(1, 1, 1.22), (2.006, .23, .68), (2.987, .085, .34), (4.11, .022, .18)]:
            x += amplitude * np.sin(2 * np.pi * frequency * ratio * t) * np.exp(-t / decay)
        x *= envelope(t, duration, .013, min(.6, duration * .3))
    elif voice == 'pulse':
        frequency = midi(notes[0])
        phase = 2 * np.pi * frequency * (t + .015 * (1 - np.exp(-t / .08)))
        x = (np.sin(phase) + .16 * np.sin(phase * 2)) * np.exp(-t / .30)
        x *= envelope(t, duration, .026, .4)
    elif voice in ('membrane', 'glass'):
        frequency = midi(notes[0])
        modes = [(1, 1, .47), (1.51, .25, .36), (2.18, .11, .21)]
        if voice == 'glass':
            modes = [(1, .8, .82), (1.998, .20, .64), (2.73, .07, .38)]
        for ratio, amplitude, decay in modes:
            bend = .018 * frequency * (1 - np.exp(-t / .18))
            x += amplitude * np.sin(2 * np.pi * (frequency * ratio * t + bend)) * np.exp(-t / decay)
        x *= envelope(t, duration, .018 if voice == 'membrane' else .08, .45)
    elif voice == 'air':
        noise = rng.standard_normal(n)
        sos = signal.butter(3, [300, 1800], btype='bandpass', fs=sample_rate, output='sos')
        x = signal.sosfilt(sos, noise)
        x /= max(float(np.std(x)), .01)
        x *= .32 * envelope(t, duration, 1.4, 1.6) * (.65 + .35 * np.sin(np.pi * t / duration) ** 2)
    elif voice == 'bubble':
        frequency = midi(notes[0])
        phase = 2 * np.pi * frequency * (t - .016 * (1 - np.exp(-t / .045)))
        x = (np.sin(phase) + .12 * np.sin(phase * 2.04)) * np.exp(-t / .16)
        x *= envelope(t, duration, .012, .30)
    else:
        raise ValueError(f'Unknown voice: {voice}')
    return x * 10 ** (cue['gain_db'] / 20)


def spatial_delay(stereo, sample_rate, taps):
    out = stereo.copy()
    # A finite, quiet, dark stereo reflection network; never a new cut accent.
    filtered = signal.sosfilt(signal.butter(2, 2600, fs=sample_rate, output='sos'), stereo, axis=0)
    for i, tap in enumerate(taps):
        delay = round(tap['seconds'] * sample_rate)
        reflected = filtered[:-delay, ::-1] if i % 2 == 0 else filtered[:-delay]
        out[delay:] += reflected * tap['gain']
    return out


def write_pcm24(path, samples, sample_rate):
    if np.max(np.abs(samples)) >= 1:
        raise ValueError(f'Clipping would occur in {path.name}')
    pcm = np.rint(np.clip(samples, -.999999, .999999) * 8388607).astype(np.int32)
    flat = pcm.reshape(-1)
    packed = np.empty((len(flat), 3), dtype=np.uint8)
    packed[:, 0] = flat & 255
    packed[:, 1] = (flat >> 8) & 255
    packed[:, 2] = (flat >> 16) & 255
    with wave.open(str(path), 'wb') as output:
        output.setnchannels(2)
        output.setsampwidth(3)
        output.setframerate(sample_rate)
        output.writeframes(packed.tobytes())


def measure(path, target):
    command = ['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af',
               f'loudnorm=I={target["integrated_lufs"]}:TP={target["true_peak_dbfs_max"]}:LRA=12:print_format=json',
               '-f', 'null', '-']
    result = subprocess.run(command, capture_output=True, text=True, check=True)
    blocks = re.findall(r'\{\s*"input_i".*?\}', result.stderr, flags=re.S)
    if not blocks:
        raise RuntimeError('FFmpeg did not return a loudnorm measurement')
    parsed = json.loads(blocks[-1])
    # The filter is an analyzer here: its processed output goes to a null sink.
    # Report only INPUT metrics, which describe the actual WAV being delivered.
    report = {key: parsed[key] for key in ['input_i', 'input_tp', 'input_lra', 'input_thresh']}
    for key in ['input_i', 'input_tp', 'input_lra', 'input_thresh']:
        if not math.isfinite(float(report[key])):
            raise ValueError(f'Invalid measured loudness {key}')
    return report


def stats(samples, sample_rate):
    peak = float(np.max(np.abs(samples)))
    rms = float(np.sqrt(np.mean(samples ** 2)))
    mono = samples.mean(axis=1)
    mono_rms = float(np.sqrt(np.mean(mono ** 2)))
    active = np.flatnonzero(np.max(np.abs(samples), axis=1) > 10 ** (-60 / 20))
    return {'sample_peak_dbfs': 20 * math.log10(max(peak, 1e-12)),
            'rms_dbfs': 20 * math.log10(max(rms, 1e-12)),
            'mono_rms_dbfs': 20 * math.log10(max(mono_rms, 1e-12)),
            'first_above_minus60_dbfs_seconds': float(active[0] / sample_rate) if len(active) else None,
            'last_above_minus60_dbfs_seconds': float(active[-1] / sample_rate) if len(active) else None,
            'frames': len(samples), 'channels': 2}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plan', type=Path, default=Path(__file__).with_name('score-plan.json'))
    parser.add_argument('--output-dir', type=Path, required=True)
    args = parser.parse_args()
    plan = json.loads(args.plan.read_text())
    duration, sr = float(plan['duration']), int(plan['sample_rate'])
    if not 0 < duration <= 600 or not 8000 <= sr <= 96000:
        raise ValueError('Invalid duration/sample rate')
    n = round(duration * sr)
    stems = {name: np.zeros((n, 2), dtype=np.float64) for name in ['music', 'effects']}
    events = {event['id']: float(event['at']) for event in plan['events']}
    if len(events) != len(plan['events']):
        raise ValueError('Duplicate event IDs')
    resolved = []
    ids = set()
    max_tail = max(tap['seconds'] for tap in plan['delay_taps'])
    for cue in plan['cues']:
        if cue['id'] in ids:
            raise ValueError('Duplicate cue ID')
        ids.add(cue['id'])
        onset = events[cue['event']] + float(cue.get('offset', 0))
        length = float(cue['duration'])
        if not onset >= 0 or not length > 0 or onset + length + max_tail > duration + 1e-9:
            raise ValueError(f'Cue including its authored delay tail falls outside film: {cue["id"]}')
        if not -1 <= cue.get('pan', 0) <= 1 or not -96 <= cue['gain_db'] <= 0:
            raise ValueError('Invalid pan/gain')
        if cue['stem'] not in stems:
            raise ValueError('Unknown stem')
        seed_bytes = hashlib.sha256(f'{plan["seed"]}:{cue["id"]}'.encode()).digest()[:8]
        rng = np.random.default_rng(int.from_bytes(seed_bytes, 'little'))
        mono = synth(cue, sr, rng)
        pan = (float(cue.get('pan', 0)) + 1) * np.pi / 4
        stereo = mono[:, None] * np.array([np.cos(pan), np.sin(pan)])[None, :]
        start = round(onset * sr)
        stems[cue['stem']][start:start + len(mono)] += stereo
        resolved.append({'id': cue['id'], 'event': cue['event'], 'onset': onset, 'duration': length,
                         'purpose': cue['voice'], 'stem': cue['stem'], 'end_with_delay': onset + length + max_tail})
    for name in stems:
        stems[name] = spatial_delay(stems[name], sr, plan['delay_taps'])
        fade = envelope(np.arange(n) / sr, duration, .025, .10)
        stems[name] *= fade[:, None]
    raw = stems['music'] + stems['effects']
    args.output_dir.mkdir(parents=True, exist_ok=True)
    raw_path = args.output_dir / 'score.raw.wav'
    write_pcm24(raw_path, raw, sr)
    before = measure(raw_path, plan['targets'])
    gain_db = min(plan['targets']['integrated_lufs'] - float(before['input_i']),
                  plan['targets']['true_peak_dbfs_max'] - float(before['input_tp']) - .05)
    gain = 10 ** (gain_db / 20)
    paths = {}
    for name in stems:
        stems[name] *= gain
        paths[name] = args.output_dir / f'score.{name}.wav'
        write_pcm24(paths[name], stems[name], sr)
    mix = stems['music'] + stems['effects']
    mix_path = args.output_dir / 'score.mix.wav'
    write_pcm24(mix_path, mix, sr)
    final = measure(mix_path, plan['targets'])
    report = {'duration': duration, 'sample_rate': sr, 'channels': 2, 'pcm_bits': 24,
              'seed': plan['seed'], 'plan_sha256': hashlib.sha256(args.plan.read_bytes()).hexdigest(),
              'source_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
              'raw_loudnorm': before, 'shared_gain_db': gain_db, 'final_loudnorm': final,
              'stems': {name: stats(value, sr) for name, value in stems.items()},
              'mix': stats(mix, sr), 'resolved_cues': resolved,
              'origin': plan['origin'],
              'review': {'signal': 'loudness measured on actual delivered PCM24 WAV; stem statistics computed before PCM24 rounding', 'listening': 'not reviewed',
                         'mono': 'numerically inspected; not listened', 'picture_sync': 'authored to supplied event clock; final mux not inspected',
                         'encoded_film': 'measure again after AAC/video mux'}}
    (args.output_dir / 'score.report.json').write_text(json.dumps(report, indent=2) + '\n')
    raw_path.unlink()
    print(json.dumps({'mix': str(mix_path), 'integrated_lufs': final['input_i'], 'true_peak_dbfs': final['input_tp'],
                      'loudness_range': final['input_lra'], 'shared_gain_db': gain_db, 'duration': duration}, indent=2))


if __name__ == '__main__':
    main()
