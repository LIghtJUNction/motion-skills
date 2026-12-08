#!/usr/bin/env python3
"""Compose the original Specular Relay soundtrack from its 30-second event clock.

Requires Python 3, NumPy and FFmpeg with loudnorm. No samples, downloads, voice
models or third-party recordings are used. The two WAV stems retain their
authored levels; mix.wav is a measured two-pass delivery master.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import re
import shutil
import subprocess
import wave

import numpy as np


SR = 48000
DURATION = 30.0
DEFAULT_EVENTS = {
    "edge-reveal": 0.0, "orbit-open": 4.0, "segment-release": 9.0,
    "aperture-pass": 14.0, "facet-order": 18.5, "reassembly": 23.0,
    "settle": 27.5, "end": 30.0,
}
TAU = 2 * np.pi


def midi(note):
    return 440.0 * 2 ** ((note - 69) / 12)


def db(value):
    return 20 * math.log10(max(float(value), 1e-12))


def clock(duration):
    return np.arange(round(duration * SR), dtype=np.float64) / SR


def edge_fade(signal, attack=.008, release=.06):
    n = len(signal)
    a, r = min(n, round(attack * SR)), min(n, round(release * SR))
    if a:
        signal[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if r:
        signal[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return signal


def filtered_noise(duration, rng, low, high):
    t = clock(duration)
    noise = rng.normal(size=len(t))
    spectrum = np.fft.rfft(noise)
    frequency = np.fft.rfftfreq(len(t), 1 / SR)
    # Smooth spectral edges avoid ringing from a brick-wall noise band.
    weight = (1 - np.exp(-(frequency / low) ** 4)) * np.exp(-(frequency / high) ** 4)
    signal = np.fft.irfft(spectrum * weight, n=len(t))
    return signal / max(np.std(signal), 1e-12)


def voice(kind, note, duration, rng, intensity=1.0):
    t = clock(duration)
    f = midi(note)
    if kind == "glass":
        index = 2.4 * np.exp(-t / .17)
        signal = np.sin(TAU * f * t + index * np.sin(TAU * f * 1.41421 * t))
        signal += .25 * np.sin(TAU * f * 2.756 * t) * np.exp(-t / .24)
        signal *= np.exp(-t / (.35 + duration * .22))
        return edge_fade(signal / 1.25, .004, min(.16, duration * .3))
    if kind == "pluck":
        # A finite additive voice keeps its partials well below Nyquist.
        signal = sum((1 / k ** 1.6) * np.sin(TAU * f * k * t + k * .14)
                     for k in range(1, 7) if f * k < SR * .35)
        signal *= np.exp(-t / .19)
        return edge_fade(signal / 1.8, .007, min(.09, duration * .25))
    if kind == "pad":
        signal = (.46 * np.sin(TAU * f * .9985 * t)
                  + .46 * np.sin(TAU * f * 1.0015 * t)
                  + .16 * np.sin(TAU * f * 2 * t))
        signal *= .84 + .16 * np.sin(TAU * .11 * t + .3)
        return edge_fade(signal / 1.08, min(.7, duration * .25), min(1.2, duration * .4))
    if kind == "bass":
        signal = np.sin(TAU * f * t) + .20 * np.sin(TAU * 2 * f * t)
        signal *= np.exp(-t / max(.25, duration * .48))
        return edge_fade(signal / 1.2, .012, min(.15, duration * .25))
    if kind == "kick":
        # Analytic integral of an exponential pitch fall: continuous phase.
        phase = 49 * t + (145 - 49) * .026 * (1 - np.exp(-t / .026))
        signal = np.sin(TAU * phase) * np.exp(-t / .13)
        click = filtered_noise(duration, rng, 700, 3900) * np.exp(-t / .006)
        return edge_fade(signal + .075 * click, .002, .05)
    if kind == "tick":
        signal = filtered_noise(duration, rng, 2600, 9500) * np.exp(-t / .027)
        return edge_fade(signal * .35, .002, min(.045, duration * .3))
    if kind == "metal":
        ratios = (1.0, 1.618, 2.414, 3.14159, 4.47)
        signal = sum((.70 ** k) * np.sin(TAU * f * ratio * t + .2 * k)
                     * np.exp(-t / (.8 / (1 + .38 * k)))
                     for k, ratio in enumerate(ratios))
        return edge_fade(signal / 2.8, .004, min(.22, duration * .3))
    if kind == "air":
        signal = filtered_noise(duration, rng, 320, 6300)
        envelope = np.sin(np.pi * np.minimum(t / duration, 1)) ** 2
        envelope *= .65 + .35 * np.cos(TAU * .37 * t)
        return edge_fade(signal * envelope * .25, .03, .15)
    if kind == "reverse":
        signal = voice("glass", note, duration, rng)
        return edge_fade(signal[::-1].copy(), .10, .008)
    raise ValueError("Unknown voice: " + kind)


class Score:
    def __init__(self, events):
        self.events = events
        self.music = np.zeros((round(SR * DURATION), 2), np.float64)
        self.effects = np.zeros_like(self.music)
        self.cues = []
        self.rng = np.random.default_rng(70193)

    def add(self, stem, kind, at, note, duration, gain, pan=0, event=None,
            echo=False):
        if at < 0 or at + duration > DURATION + 1e-8:
            raise ValueError(f"Cue outside timeline: {kind} at {at} for {duration}")
        signal = voice(kind, note, duration, self.rng) * gain
        stereo = signal[:, None] * np.array([
            math.sqrt((1 - pan) / 2), math.sqrt((1 + pan) / 2)
        ])[None, :]
        target = self.music if stem == "music" else self.effects
        start = round(at * SR)
        target[start:start + len(stereo)] += stereo
        if echo:
            # Discrete early reflections are part of this authored material sound.
            # Low frequencies do not receive these reflections.
            for delay, level in ((.137, .16), (.293, .10), (.487, .055)):
                index = start + round(delay * SR)
                count = min(len(stereo), len(target) - index)
                if count > 0:
                    target[index:index + count] += stereo[:count, ::-1] * level
        self.cues.append({"stem": stem, "voice": kind, "at": round(at, 5),
                          "duration": duration, "midi": note, "gain": gain,
                          "pan": pan, "event": event})


def compose(events):
    s = Score(events)
    e = events
    # Opening: an emerging reflection, no beat grid and no full-band impact.
    for note, pan, gain in ((50, -.3, .037), (57, .3, .028), (64, 0, .022)):
        s.add("music", "pad", .06, note, 5.0, gain, pan, "edge-reveal")
    s.add("effects", "air", .10, 0, 3.8, .038, -.2, "edge-reveal")
    for at, note, pan in ((.48, 86, -.55), (1.60, 81, .50), (2.85, 88, -.12)):
        s.add("effects", "glass", at, note, 1.05, .052, pan, "edge-reveal", True)
    s.add("effects", "reverse", e["orbit-open"] - .8, 74, .8, .055, .1, "orbit-open")

    # First complete shape: a sparse original phrase with air between its notes.
    orbit = [(0, 74, .12), (.625, 69, .09), (1.25, 76, .10),
             (2.50, 81, .09), (3.125, 77, .075), (3.75, 74, .09), (4.375, 69, .065)]
    for i, (offset, note, gain) in enumerate(orbit):
        s.add("music", "pluck", e["orbit-open"] + offset, note, .64,
              gain, (-1) ** i * .34, "orbit-open", True)
    for offset, note in ((0, 38), (1.875, 45), (3.75, 41)):
        s.add("music", "bass", 4 + offset, note, 1.0, .13, 0, "orbit-open")
    for at in (4, 5.875, 7.75):
        s.add("music", "kick", at, 0, .34, .18, 0, "orbit-open")
    for note, pan in ((53, -.35), (60, .35), (67, 0)):
        s.add("music", "pad", 7.3, note, 4.2, .025, pan, "segment-release")

    # Segments release: the rhythm becomes denser while the individual fragments
    # gain their own short metallic answers across the stereo field.
    s.add("effects", "metal", e["segment-release"], 62, 1.5, .20, -.08, "segment-release", True)
    for i, offset in enumerate((.10, .27, .49, .73, 1.01, 1.32, 1.69)):
        s.add("effects", "glass", 9 + offset, (86, 81, 88, 93, 89, 86, 81)[i],
              .65, .045, -.72 + i * .24, "segment-release", True)
    for i, at in enumerate((9, 9.75, 10.5, 11.25, 12, 12.5, 13, 13.5)):
        s.add("music", "kick", at, 0, .32, .20 if i % 2 == 0 else .145, 0, "segment-release")
        s.add("music", "bass", at + .035, (38, 38, 41, 45)[i % 4], .48, .11, 0, "segment-release")
    for i, at in enumerate((9.375, 10.125, 10.875, 11.625, 12.25, 12.75, 13.125, 13.375, 13.625, 13.875)):
        s.add("music", "tick", at, 0, .11, .050 + i * .002, (-1) ** i * .5, "segment-release")
    for i, at in enumerate((9, 9.75, 10.5, 11.25, 12, 12.5, 13, 13.25, 13.5, 13.75)):
        s.add("music", "pluck", at + .07, (74, 77, 81, 84, 81, 77, 76, 81, 86, 88)[i],
              .45, .09, (-1) ** i * .4, "segment-release", True)
    s.add("effects", "reverse", 13.12, 81, .88, .10, .2, "aperture-pass")

    # A passage opens in space: the beat withdraws; sustained intervals and
    # staggered reflections continue through the shot boundary.
    for note, pan, gain in ((55, -.35, .034), (62, .35, .030), (69, -.1, .027), (76, .1, .019)):
        s.add("music", "pad", e["aperture-pass"] - .15, note, 5.0, gain, pan, "aperture-pass")
    s.add("effects", "air", 13.70, 0, 3.9, .070, .45, "aperture-pass")
    s.add("effects", "metal", 14, 50, 2.3, .13, 0, "aperture-pass", True)
    for at, note, pan in ((14.48, 88, -.7), (15.32, 86, .6), (16.55, 81, -.35), (17.55, 93, .30)):
        s.add("music", "glass", at, note, 1.15, .075, pan, "aperture-pass", True)
    for at, note in ((14.3, 43), (16.55, 50)):
        s.add("music", "bass", at, note, 1.6, .09, 0, "aperture-pass")

    # Facets order themselves. Pan positions tighten as the same motif becomes
    # rhythmically explicit; the harmony leans toward its resolution.
    ordered = [(0, 69), (.6, 74), (1.2, 76), (1.8, 81), (2.3, 77),
               (2.8, 74), (3.2, 76), (3.55, 81), (3.85, 86), (4.1, 88)]
    for i, (offset, note) in enumerate(ordered):
        pan = (-1) ** i * (.62 - .045 * i)
        s.add("music", "pluck", e["facet-order"] + offset, note, .50, .10, pan, "facet-order", True)
    for i, at in enumerate((18.5, 19.5, 20.5, 21.25, 22, 22.5)):
        s.add("music", "kick", at, 0, .34, .18, 0, "facet-order")
        s.add("music", "bass", at + .04, (46, 41, 45, 45, 45, 45)[i], .60, .11, 0, "facet-order")
        s.add("music", "tick", at + .30, 0, .1, .065, (-1) ** i * .34, "facet-order")
    for i, offset in enumerate((.13, .62, 1.16, 1.93, 2.59, 3.12, 3.67)):
        s.add("effects", "metal", 18.5 + offset, (86, 81, 88, 77, 86, 81, 93)[i],
              .55, .046, (-1) ** i * .44, "facet-order", True)
    s.add("effects", "reverse", 22.22, 74, .78, .09, 0, "reassembly")

    # Reassembly has one decisive transient, followed by a lower-density
    # affirmative phrase. No repeated generic whoosh is used for each cut.
    s.add("music", "kick", e["reassembly"], 0, .44, .26, 0, "reassembly")
    s.add("effects", "metal", e["reassembly"], 50, 2.0, .18, 0, "reassembly", True)
    for note, pan, gain in ((50, -.25, .05), (57, .25, .037), (65, -.15, .026), (76, .15, .022)):
        s.add("music", "pad", 22.9, note, 5.2, gain, pan, "reassembly")
    for i, (at, note) in enumerate(((23.5, 74), (24.125, 81), (24.75, 77), (25.5, 76), (26.25, 74))):
        s.add("music", "pluck", at, note, .75, .11, (-1) ** i * .28, "reassembly", True)
    for at, note in ((23.1, 38), (24.6, 45), (26.1, 38)):
        s.add("music", "bass", at, note, 1.1, .13, 0, "reassembly")
    for at in (24.5, 26):
        s.add("music", "kick", at, 0, .34, .15, 0, "reassembly")
    for at, note, pan in ((23.18, 93, -.5), (24.98, 88, .5), (26.48, 86, -.2)):
        s.add("effects", "glass", at, note, .8, .05, pan, "reassembly", True)

    # Final pose: an upper harmonic and a long low-level body ring out within
    # the picture duration. The final half-second fades to an exact zero.
    s.add("music", "glass", e["settle"], 86, 2.20, .105, 0, "settle", True)
    for note, pan, gain in ((50, -.18, .038), (57, .18, .028), (64, 0, .018)):
        s.add("music", "pad", 27.2, note, 2.7, gain, pan, "settle")
    return s


def write_wav(path, signal):
    values = np.round(np.clip(signal, -1, 1) * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as out:
        out.setnchannels(2)
        out.setsampwidth(2)
        out.setframerate(SR)
        out.writeframes(values.tobytes())


def read_wav(path):
    with wave.open(str(path), 'rb') as source:
        if (source.getnchannels(), source.getsampwidth(), source.getframerate()) != (2, 2, SR):
            raise ValueError('Unexpected mastered WAV format')
        return np.frombuffer(source.readframes(source.getnframes()), '<i2').reshape(-1, 2) / 32768


def statistics(signal):
    nonzero = np.flatnonzero(np.max(np.abs(signal), axis=1) > 10 ** (-70 / 20))
    mono = signal.mean(axis=1)
    return {
        'samples_per_channel': len(signal), 'duration_seconds': len(signal) / SR,
        'sample_peak_dbfs': round(db(np.max(np.abs(signal))), 3),
        'rms_dbfs': round(db(np.sqrt(np.mean(signal ** 2))), 3),
        'dc_mean': [float(x) for x in signal.mean(axis=0)],
        'mono_rms_dbfs': round(db(np.sqrt(np.mean(mono ** 2))), 3),
        'first_above_minus_70_dbfs': round(nonzero[0] / SR, 5) if len(nonzero) else None,
        'last_above_minus_70_dbfs': round(nonzero[-1] / SR, 5) if len(nonzero) else None,
        'last_sample': signal[-1].tolist(),
    }


def measure(path):
    args = ['ffmpeg', '-hide_banner', '-nostdin', '-i', str(path), '-af',
            'loudnorm=I=-16:TP=-1.8:LRA=11:print_format=json', '-f', 'null', '-']
    done = subprocess.run(args, capture_output=True, text=True, check=True)
    matches = re.findall(r'\{\s*"input_i"[\s\S]*?\}', done.stderr)
    if not matches:
        raise RuntimeError('FFmpeg did not return loudness measurements')
    return json.loads(matches[-1])


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output', type=Path, required=True)
    p.add_argument('--plan', type=Path)
    args = p.parse_args()
    if not shutil.which('ffmpeg'):
        p.error('FFmpeg with loudnorm is required')
    events = dict(DEFAULT_EVENTS)
    plan_source = 'authored standalone event clock'
    if args.plan:
        plan = json.loads(args.plan.read_text())
        if plan.get('video', {}).get('audio') == 'forbidden':
            p.error('The production plan forbids audio')
        if float(plan['video']['duration']) != DURATION:
            p.error('This composition is authored for a 30-second film')
        listed = {item['id']: float(item['at']) for item in plan['events']}
        if len(listed) != len(plan['events']):
            p.error('Duplicate production event IDs')
        if any(key not in listed or abs(listed[key] - value) > 1 / SR
               for key, value in DEFAULT_EVENTS.items()):
            p.error('Production events changed; retime the composition before rendering')
        events = {key: listed[key] for key in DEFAULT_EVENTS}
        plan_source = str(args.plan)
    args.output.mkdir(parents=True, exist_ok=True)
    score = compose(events)
    # Remove residual near-DC energy from both stems without changing event time.
    for stem in (score.music, score.effects):
        frequencies = np.fft.rfftfreq(len(stem), 1 / SR)
        hpf = 1 - np.exp(-(frequencies / 24) ** 4)
        for channel in (0, 1):
            stem[:, channel] = np.fft.irfft(np.fft.rfft(stem[:, channel]) * hpf, n=len(stem))
            edge_fade(stem[:, channel], .06, .48)
    combined = score.music + score.effects
    largest = max(np.max(np.abs(combined)), np.max(np.abs(score.music)), np.max(np.abs(score.effects)))
    headroom = min(1.0, 10 ** (-3 / 20) / max(largest, 1e-12))
    score.music *= headroom
    score.effects *= headroom
    write_wav(args.output / 'music.wav', score.music)
    write_wav(args.output / 'effects.wav', score.effects)
    premix = args.output / 'premix.wav'
    write_wav(premix, score.music + score.effects)
    measured = measure(premix)
    if not all(math.isfinite(float(measured[k])) for k in ('input_i', 'input_tp', 'input_lra', 'input_thresh', 'target_offset')):
        raise RuntimeError('The mix has no usable loudness measurement')
    normalization = ('loudnorm=I=-16:TP=-1.8:LRA=11:linear=true:print_format=json'
                     f":measured_I={measured['input_i']}:measured_TP={measured['input_tp']}"
                     f":measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}"
                     f":offset={measured['target_offset']}")
    mastered = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-y', '-i', str(premix),
                              '-af', normalization, '-ar', str(SR), '-ac', '2',
                              '-c:a', 'pcm_s16le', str(args.output / 'mix.wav')],
                             check=True, capture_output=True, text=True)
    normalization_report = json.loads(re.findall(r'\{\s*"input_i"[\s\S]*?\}', mastered.stderr)[-1])
    final_measurement = measure(args.output / 'mix.wav')
    mastered_signal = read_wav(args.output / 'mix.wav')
    if len(mastered_signal) != round(SR * DURATION):
        raise RuntimeError('Mastered audio duration differs from the picture clock')
    if float(final_measurement['input_tp']) > -1.5:
        raise RuntimeError('Mastered true peak exceeds the project ceiling')
    report = {
        'title': 'Specular Relay — original instrumental composition',
        'sample_rate': SR, 'channels': 2, 'duration_seconds': DURATION,
        'dependencies': ['Python 3', 'NumPy', 'FFmpeg loudnorm'],
        'plan_source': plan_source, 'events': [{'id': k, 'at': v} for k, v in events.items()],
        'instrumentation': ['finite-partial plucks', 'glass-like FM pings', 'inharmonic metallic accents',
                            'detuned sine pads', 'controlled pitch-drop percussion', 'band-limited air'],
        'source_assets': 'Original synthesis; no external recordings or reference soundtrack copied.',
        'cue_counts': {'music': sum(c['stem'] == 'music' for c in score.cues),
                       'effects': sum(c['stem'] == 'effects' for c in score.cues)},
        'common_pre_master_gain': headroom,
        'stem_stage': 'Authored pre-master stems; delivery loudness processing applies only to mix.wav.',
        'normalization': normalization_report,
        'final_loudness': final_measurement,
        'music_signal': statistics(read_wav(args.output / 'music.wav')),
        'effects_signal': statistics(read_wav(args.output / 'effects.wav')),
        'mix_signal': statistics(mastered_signal),
        'review': {'signal': 'performed', 'event_schedule': 'checked against shared plan when supplied',
                   'normal_speed_listening': 'not performed', 'mono_listening': 'not performed',
                   'encoded_aac': 'to be measured after final video encoding'},
    }
    (args.output / 'score-report.json').write_text(json.dumps(report, indent=2) + '\n')
    (args.output / 'resolved-cues.json').write_text(json.dumps(score.cues, indent=2) + '\n')
    print(json.dumps({'output': str(args.output), 'duration': DURATION,
                      'integrated_lufs': final_measurement['input_i'],
                      'true_peak_dbtp': final_measurement['input_tp'],
                      'normalization': normalization_report['normalization_type'],
                      'cue_counts': report['cue_counts']}))


if __name__ == '__main__':
    main()
