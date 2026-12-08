#!/usr/bin/env python3
"""Compose the original TYPE / SHIFT score from its shared visual-event plan.

Python 3 + NumPy + SciPy and FFmpeg are the only dependencies.  No samples,
model downloads, recorded performances or reference melodies are used.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
TAU = 2 * np.pi


def clock(seconds):
    return np.arange(round(seconds * SR), dtype=np.float64) / SR


def frequency(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def ends(t, duration, attack=.003, release=.045):
    return smooth(t / attack) * smooth((duration - t) / release)


def filtered_noise(t, seed, lower, upper):
    source = np.random.default_rng(seed).normal(0, 1, len(t))
    cutoff = [lower, upper] if lower else upper
    sos = butter(3, cutoff, btype='bandpass' if lower else 'lowpass', fs=SR, output='sos')
    source = sosfilt(sos, source)
    return source / max(np.std(source), 1e-12)


def kick(strength=1., pitch=50.):
    duration = .49
    t = clock(duration)
    phase = TAU * (pitch * t + 92 * .024 * (1 - np.exp(-t / .024)))
    body = np.sin(phase) * np.exp(-t / .135)
    click = np.sin(TAU * 1850 * t) * np.exp(-t / .0028) * .045
    signal = .82 * np.tanh((body + click) * 1.2)
    return strength * signal * ends(t, duration, .0006, .065)


def snare(seed, strength=1.):
    duration = .21
    t = clock(duration)
    noise = filtered_noise(t, seed, 1100, 9000)
    body = np.sin(TAU * 182 * t) * np.exp(-t / .028)
    grain = noise * (np.exp(-t / .043) + .18 * np.exp(-((t - .016) / .006) ** 2))
    return strength * (.16 * grain + .115 * body) * ends(t, duration, .001, .04)


def hat(seed, opened=False):
    duration = .17 if opened else .066
    t = clock(duration)
    noise = filtered_noise(t, seed, 5800, 13000)
    env = np.exp(-t / (.046 if opened else .014))
    return .047 * noise * env * ends(t, duration, .0008, .024)


def rim(midi=82, duration=.12):
    t = clock(duration)
    f = frequency(midi)
    carrier = np.sin(TAU * f * t + 1.7 * np.sin(TAU * f * 1.39 * t) * np.exp(-t / .018))
    return .11 * carrier * np.exp(-t / .024) * ends(t, duration, .0007, .025)


def bass(midi, duration, strength=1., bright=.5):
    t = clock(duration)
    f = frequency(midi)
    # Harmonic additive oscillators stay far below Nyquist, without a saw alias.
    wave = np.sin(TAU * f * t)
    color = np.zeros_like(t)
    for k in range(2, 11):
        color += (1 / k ** 1.25) * np.sin(TAU * f * k * t + .12 * k)
    color *= .25 * bright * np.exp(-t / .085)
    body = (wave + color + .12 * np.sin(TAU * f * 2 * t))
    env = (.65 + .35 * np.exp(-t / .12)) * ends(t, duration, .006, min(.09, duration / 3))
    return strength * .285 * body * env


def pluck(midi, duration=.85, softness=.5):
    t = clock(duration)
    f = frequency(midi)
    phase = TAU * f * t + 1.15 * (1 - softness) * np.sin(TAU * f * 2 * t) * np.exp(-t / .09)
    wave = np.sin(phase) + .17 * np.sin(TAU * f * 3 * t) * np.exp(-t / .16)
    return .115 * wave * np.exp(-t / (.19 + .17 * softness)) * ends(t, duration, .0025, .1)


def chime(midi, duration=1.7):
    t = clock(duration)
    f = frequency(midi)
    signal = np.zeros_like(t)
    for ratio, gain, decay in [(1, .14, .60), (2.005, .065, .38), (3.011, .023, .21), (4.18, .009, .14)]:
        signal += gain * np.sin(TAU * f * ratio * t) * np.exp(-t / decay)
    return signal * ends(t, duration, .0015, .22)


def pad(chord, duration, seed=1):
    t = clock(duration)
    stereo = np.zeros((len(t), 2))
    for k, note in enumerate(chord):
        f = frequency(note)
        l = np.sin(TAU * f * t + .07 * np.sin(TAU * .23 * t))
        r = np.sin(TAU * f * 1.0012 * t + .07 * np.sin(TAU * .27 * t))
        l += .17 * np.sin(TAU * f * 2 * t)
        r += .17 * np.sin(TAU * f * 2.002 * t)
        stereo += np.stack([l, r], axis=1) * .021
    env = ends(t, duration, min(.65, duration / 5), min(1.4, duration / 2))
    return stereo * env[:, None]


def glide(duration, start_midi, end_midi, seed=1):
    t = clock(duration)
    f = frequency(start_midi) * 2 ** (((end_midi - start_midi) / 12) * smooth(t / duration))
    phase = TAU * np.cumsum(f) / SR
    carrier = np.sin(phase + .65 * np.sin(phase * 1.5))
    air = filtered_noise(t, seed, 1600, 5500)
    env = np.sin(np.pi * t / duration) ** 1.5
    return .09 * (carrier * .8 + air * .06) * env * ends(t, duration, .04, .2)


def parse_measurement(stderr):
    matches = re.findall(r'\{\s*"input_i".*?\}', stderr, flags=re.S)
    if not matches:
        raise RuntimeError('FFmpeg did not return a loudnorm measurement.\n' + stderr[-2000:])
    return json.loads(matches[-1])


def run(command):
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(' '.join(command[:5]) + '\n' + result.stderr[-5000:])
    return result


def loudness(path):
    return parse_measurement(run(['ffmpeg', '-hide_banner', '-nostdin', '-i', str(path),
        '-af', 'loudnorm=I=-16:TP=-2:LRA=11:print_format=json', '-f', 'null', '-']).stderr)


def write_pcm(path, samples):
    if not np.all(np.isfinite(samples)) or np.max(np.abs(samples)) >= 1:
        raise ValueError('Nonfinite or clipped PCM: ' + str(path))
    wavfile.write(path, SR, np.round(samples * 2147483647).astype(np.int32))


def compose(plan):
    duration = float(plan['video']['duration'])
    if duration != 32 or plan['video']['audio'] == 'forbidden':
        raise ValueError('This arrangement requires the authored 32-second sound-capable plan.')
    events = {e['id']: float(e['at']) for e in plan['events']}
    cues = {c['id']: events[c['event']] + float(c.get('offset', 0)) for c in plan['sound_cues']}
    n = round(duration * SR)
    stems = {name: np.zeros((n, 2), np.float64) for name in ['drums', 'bass', 'texture', 'effects']}
    placements = []

    def add(stem, at, signal, gain=1., pan=0., role=None):
        start = round(at * SR)
        if start < 0 or start + len(signal) > n:
            raise ValueError(f'Cue outside authored delivery: {stem} at {at}, len {len(signal) / SR}')
        if signal.ndim == 1:
            theta = (np.clip(pan, -1, 1) + 1) * np.pi / 4
            signal = np.stack([signal * np.cos(theta), signal * np.sin(theta)], axis=1)
        stems[stem][start:start+len(signal)] += signal * gain
        if role:
            placements.append({'role': role, 'stem': stem, 'at': at, 'duration': len(signal) / SR,
                               'gain': gain, 'pan': pan})

    # The note grid is musical time; semantic cue times are resolved separately.
    beat = 60 / float(plan['music']['bpm'])
    roots = [38, 38, 41, 36, 38, 41, 38, 38, 36, 43, 38, 41, 36, 38, 38, 38]
    for bar in range(16):
        at = bar * 4 * beat
        if at >= events['signature']:
            continue
        sparse = events['pool'] <= at < events['light']
        peak = events['drive'] <= at < events['title']
        # First bar arrives on the visual impact; the final two bars deliberately thin.
        positions = [0, 1.5, 2.5, 3] if bar % 4 == 3 else [0, 1, 2.5]
        if bar == 0:
            positions = [3]
        if sparse:
            positions = [0] if bar == 7 else []
        if peak:
            positions = [0, 1, 2, 2.75, 3.5]
        if at >= events['title']:
            positions = [0]
        for j, pos in enumerate(positions):
            when = at + pos * beat
            if when < events['signature']:
                add('drums', when, kick(.80 if j else .96), .72)
        if bar > 0 and not sparse and at < events['title']:
            for j in [1, 3]:
                add('drums', at + j * beat, snare(300 + bar * 4 + j), .75, -.06 if j == 1 else .06)
            for j in range(8):
                if (bar < 3 and j % 2 == 0) or (bar == 9 and j in [0, 3]):
                    continue
                when = at + j * beat / 2 + (.008 if j % 2 else 0)
                add('drums', when, hat(500 + bar * 8 + j, opened=(peak and j == 7)),
                    (.65 if j % 2 else .42) * (1.2 if peak else 1), -.3 if j % 2 else .3)
        bpattern = [(0, 0, .31), (1.5, 0, .22), (2.5, 7, .22), (3.25, 0, .28)]
        if bar == 0:
            bpattern = [(1.5, 0, .25), (3, 7, .27)]
        if sparse:
            bpattern = [(0, 0, .8)]
        if at >= events['title']:
            bpattern = [(0, 0, .5)]
        for pos, interval, length in bpattern:
            when = at + pos * beat
            if when + length < events['signature']:
                add('bass', when + .012, bass(roots[bar] + interval, length,
                    .75 if sparse else (1.05 if peak else .9), .85 if peak else .55))

    # A composed four-note idea returns in different register and density.
    motifs = [
        (1.0, 74, -.22), (2.75, 69, .2), (3.5, 77, -.18),
        (4.25, 74, -.25), (5.0, 81, .16), (6.25, 77, -.15), (7.25, 76, .18),
        (8.25, 72, -.22), (8.875, 79, .18), (9.5, 76, -.15),
        (10.25, 74, -.22), (11.0, 81, .18), (11.75, 77, -.12),
        (16.25, 72, -.25), (17., 79, .2), (17.75, 76, -.15),
        (19., 74, -.2), (19.75, 77, .25),
        (20.5, 74, -.28), (21.25, 81, .22), (22., 77, -.15), (22.75, 76, .12),
        (23.5, 74, -.2), (23.875, 81, .22), (24.25, 77, -.18), (24.75, 76, .2),
        (25., 74, -.2), (25.375, 77, .22), (25.75, 81, -.18), (26.125, 86, .18),
        (27., 77, -.22), (27.75, 76, .22), (28.5, 74, -.12)
    ]
    for index, (at, note, pan) in enumerate(motifs):
        signal = pluck(note, softness=.65 if at < 23.25 else .35)
        add('texture', at, signal, .72, pan)
        add('texture', at + .375, signal, .21, -pan)
        add('texture', at + .75, signal, .07, pan * .6)
    for at, chord, length in [
        (.25, [50, 57, 64], 3.4), (4., [53, 60, 64], 3.8),
        (8., [48, 55, 62], 3.6), (12.25, [50, 57, 64, 65], 3.4),
        (16., [48, 55, 62], 3.7), (20., [50, 57, 64], 3.3),
        (24., [53, 60, 64], 2.4), (26.5, [50, 57, 62, 64], 5.25)
    ]:
        add('texture', at, pad(chord, length), .8 if at < 26 else 1.1)

    # One chosen material vocabulary per event, with no reflexive cut whooshes.
    add('effects', cues['opening-contact'], kick(.8, 57), .55, role='opening-contact')
    add('effects', cues['opening-contact'], rim(86), .35, .1)
    add('effects', cues['elastic-release'], glide(.52, 51, 69, 41), .7, -.1,
        role='elastic-release')
    for offset, note, gain in [(0, 86, .65), (.0625, 89, .4), (.125, 93, .25)]:
        add('effects', cues['lattice-contact'] + offset, rim(note), gain,
            -.25 + offset * 4, role='lattice-contact' if offset == 0 else None)
    add('effects', cues['optical-glide'], glide(1.85, 69, 60, 42), .75, -.15,
        role='optical-glide')
    add('effects', cues['serif-cut'], pluck(69, .9, .9), 1.15, .1, role='serif-cut')
    # A stable seeded cloud of short digital contacts thins as replacement resolves.
    rng = np.random.default_rng(17031)
    for k in range(19):
        offset = .065 * k + float(rng.uniform(-.007, .007))
        if k == 0:
            offset = 0
        signal = rim(int(rng.choice([86, 89, 93, 98])), .06)
        add('effects', cues['pixel-grains'] + offset, signal,
            .25 * (1 - k / 25), float(rng.uniform(-.45, .45)),
            role='pixel-grains' if k == 0 else None)
    add('effects', cues['ink-bloom'], glide(1.9, 46, 38, 43), 1., .0, role='ink-bloom')
    add('effects', cues['light-chime'], chime(81, 1.9), .8, -.15, role='light-chime')
    add('effects', cues['light-chime'] + .24, chime(88, 1.3), .17, .25)
    echo_signal = pluck(81, .8, .5)
    for k in range(5):
        add('effects', cues['outline-echo'] + k * .125, echo_signal,
            .65 * .55 ** k, (-1) ** k * .38,
            role='outline-echo' if k == 0 else None)
    for k in range(12):
        offset = k * (.0625 if k < 6 else .075)
        add('effects', cues['sample-clicks'] + offset, rim(81 + k % 4 * 3, .07),
            .22 * (1 - k / 16), -.3 + k / 18,
            role='sample-clicks' if k == 0 else None)
    add('effects', cues['coda-attack'], kick(.8, 52), .48, role='coda-attack')
    add('effects', cues['coda-attack'], chime(86, 1.2), .33, .15)
    add('effects', cues['title-accent'], bass(38, .8, .85, .3), .8, role='title-accent')
    add('effects', cues['title-accent'], chime(74, 2), .6, .0)
    add('effects', cues['release'], chime(74, 2.4), .45, -.08, role='release')
    add('effects', cues['release'] + .125, chime(81, 2.35), .17, .15)

    # Slow, bounded tonal air during actual optical/material passages only.
    for at, length, seed in [(events['refract'], 2.3, 501), (events['light'], 3.1, 502)]:
        t = clock(length)
        air = filtered_noise(t, seed, 1000, 4300) * .008
        air *= ends(t, length, .4, .6)
        add('texture', at, air, 1., -.15)

    # Every stem has exact head/tail bounds; final 150 ms is deliberate silence.
    timeline = clock(duration)
    tail = 1 - smooth((timeline - (duration - .9)) / .75)
    head = smooth(timeline / .006)
    for name in stems:
        stems[name] *= (head * tail)[:, None]
    mix = sum(stems.values())
    master_gain = min(1., .83 / max(float(np.max(np.abs(mix))), 1e-9))
    for name in stems:
        stems[name] *= master_gain
    return stems, sum(stems.values()), placements, master_gain


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plan', type=Path, default=Path(__file__).with_name('plan.json'))
    parser.add_argument('--out', type=Path, default=Path(__file__).parent / 'render/audio')
    args = parser.parse_args()
    plan = json.loads(args.plan.read_text())
    args.out.mkdir(parents=True, exist_ok=True)
    stems, mix, placements, master_gain = compose(plan)
    for name, signal in stems.items():
        write_pcm(args.out / (name + '.wav'), signal)
    premaster = args.out / 'premaster.wav'
    write_pcm(premaster, mix)
    measured = loudness(premaster)
    params = ':'.join([
        'loudnorm=I=-16', 'TP=-2', 'LRA=11',
        'measured_I=' + measured['input_i'], 'measured_TP=' + measured['input_tp'],
        'measured_LRA=' + measured['input_lra'], 'measured_thresh=' + measured['input_thresh'],
        'offset=' + measured['target_offset'], 'linear=true', 'print_format=json'])
    final = args.out / 'type-shift-score.wav'
    result = run(['ffmpeg', '-hide_banner', '-nostdin', '-y', '-i', str(premaster), '-af', params,
                  '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s24le', str(final)])
    normalization = parse_measurement(result.stderr)
    final_measurement = loudness(final)
    # Verify actual delivered PCM, not just the floating point source arrays.
    rate, raw = wavfile.read(final)
    decoded = raw.astype(np.float64) / 2147483648
    audible = np.where(np.max(np.abs(decoded), axis=1) > 10 ** (-60 / 20))[0]
    segments = {}
    for name, a, b in [
        ('opening', 0, 3.75), ('lattice_optics', 3.75, 8), ('pixel', 10, 12.5),
        ('ink_breath', 12.5, 15.25), ('metal', 15.25, 18.5),
        ('coda', 23.25, 26.5), ('release', 29, 32)
    ]:
        signal = decoded[round(a * rate):round(b * rate)]
        segments[name] = {'start': a, 'end': b,
            'rms_dbfs': round(float(20 * np.log10(np.sqrt(np.mean(signal ** 2)))), 2),
            'peak_dbfs': round(float(20 * np.log10(np.max(np.abs(signal)))), 2)}
    report = {
        'title': plan['title'], 'source': 'Original deterministic additive/FM/noise synthesis; no imported audio.',
        'sample_rate': int(rate), 'channels': int(decoded.shape[1]),
        'samples_per_channel': int(len(decoded)), 'duration': len(decoded) / rate,
        'tempo_bpm': plan['music']['bpm'], 'master_input_gain': master_gain,
        'target': {'integrated_lufs': -16, 'true_peak_dbtp': -2, 'range_lu': 11,
                   'scope': 'Project delivery choices, not platform requirements.'},
        'pre_normalization': measured, 'normalization': normalization,
        'final_measurement': final_measurement,
        'sample_peak_dbfs': float(20 * np.log10(np.max(np.abs(decoded)))),
        'rms_dbfs': float(20 * np.log10(np.sqrt(np.mean(decoded ** 2)))),
        'stereo_correlation': float(np.corrcoef(decoded[:, 0], decoded[:, 1])[0, 1]),
        'first_above_minus_60_dbfs': float(audible[0] / rate),
        'last_above_minus_60_dbfs': float(audible[-1] / rate),
        'final_sample': decoded[-1].tolist(), 'cue_placements': placements,
        'stems': {name: {'file': name + '.wav', 'sha256': hashlib.sha256((args.out / (name + '.wav')).read_bytes()).hexdigest()}
                  for name in stems},
        'mix': {'file': final.name, 'sha256': hashlib.sha256(final.read_bytes()).hexdigest(), 'bytes': final.stat().st_size},
        'segment_signal_checks': segments,
        'validation': {'finite_pcm': bool(np.isfinite(decoded).all()),
            'exact_duration': len(decoded) == round(plan['video']['duration'] * rate),
            'zero_final_samples': bool(np.max(np.abs(decoded[-int(.15 * rate):])) == 0),
            'no_sample_clipping': bool(np.max(np.abs(decoded)) < 1),
            'cue_anchors': 'The first insertion for each of the 13 sound cue IDs is resolved from plan.events via plan.sound_cues.'},
        'listening_review': {'status': 'not_performed',
            'note': 'Signal and timing measurements do not establish heard quality or sound/picture alignment.'}
    }
    (args.out / 'score-report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({k: report[k] for k in ['duration','final_measurement','sample_peak_dbfs','stereo_correlation','last_above_minus_60_dbfs','mix']}, indent=2))


if __name__ == '__main__':
    main()
