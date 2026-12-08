#!/usr/bin/env python3
"""Original PRINT score: deterministic synthesis and editable stems.

No recording or sampled reference music is used. All material is generated here.
Usage: python3 compose_print_score.py --out /absolute/audio-directory
The shared picture clock is declared in EVENTS. Rendered WAV stems are not Git assets.
"""
from __future__ import annotations
import argparse
import json
import math
from pathlib import Path
import re
import subprocess

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
DURATION = 42.0
BPM = 120
BEAT = 60.0 / BPM
PICTURE = json.loads(Path(__file__).with_name('brief.json').read_text())
EVENTS = [{'id': s['id'], 'time': s['start'], 'end': s['end']} for s in PICTURE['shots']]
if PICTURE['duration'] != DURATION:
    raise ValueError('The score and picture duration must agree.')
RNG = np.random.default_rng(120942)
N = round(SR * DURATION)
STEMS = {key: np.zeros((N, 2), np.float64) for key in
         ["harmony", "glass", "bass", "drums", "motion"]}
SCORE = []


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def grid(duration):
    return np.arange(round(duration * SR)) / SR


def shape(length, attack=.008, release=.06):
    env = np.ones(length)
    a = min(length, round(attack * SR))
    r = min(length, round(release * SR))
    if a:
        env[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if r:
        env[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return env


def filt(x, kind, cutoff, order=2):
    return signal.sosfilt(signal.butter(order, cutoff, btype=kind, fs=SR,
                                      output="sos"), x, axis=0)


def place(stem, at, samples, gain=1.0, pan=0.0, desc=None):
    start = round(at * SR)
    wave = np.asarray(samples)
    if start < 0 or start + len(wave) > N:
        raise ValueError(f"Cue outside 42-second delivery: {stem} at {at}, {len(wave)/SR}")
    if wave.ndim == 1:
        angle = (pan + 1) * np.pi / 4
        wave = np.column_stack([wave * np.cos(angle), wave * np.sin(angle)])
    STEMS[stem][start:start + len(wave)] += gain * wave
    if desc:
        SCORE.append({"stem": stem, "at": at, "duration": len(wave) / SR,
                      "gain": gain, "pan": pan, **desc})


def glass(midi, duration=1.35, brightness=1.0):
    t = grid(duration)
    f = hz(midi)
    fm = .35 * np.sin(2 * np.pi * f * 1.997 * t) * np.exp(-t / .12)
    y = np.sin(2 * np.pi * f * t + fm) * np.exp(-t / .48)
    for ratio, amp, decay in [(2.004, .23, .27), (3.011, .065, .16), (4.01, .018, .11)]:
        y += brightness * amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / decay)
    return y * shape(len(t), .004, .13)


def pad(midi, duration):
    t = grid(duration)
    f = hz(midi)
    y = np.zeros((len(t), 2))
    phases = [0.0, .8]
    for ch, cents in enumerate([-3.2, 3.2]):
        detune = 2 ** (cents / 1200)
        for partial, amp in [(1, 1), (2, .19), (3, .11), (4, .035), (5, .02)]:
            phase = 2 * np.pi * f * detune * partial * t + phases[ch]
            y[:, ch] += amp * np.sin(phase + .02 * np.sin(2 * np.pi * .21 * t))
    y *= (.94 + .06 * np.sin(2 * np.pi * .17 * t))[:, None]
    return filt(y, "lowpass", 2400) * shape(len(t), .8, 1.1)[:, None]


def bass(midi, duration=.41, emphasis=1.0):
    t = grid(duration)
    f = hz(midi)
    phase = 2 * np.pi * f * t + .11 * np.exp(-t / .025)
    y = np.sin(phase) + .16 * np.sin(2 * phase) + .08 * np.sin(3 * phase)
    env = (np.exp(-t / .32) * .75 + .25) * shape(len(t), .008, .09)
    return y * env * emphasis


def kick():
    t = grid(.34)
    # A soft short membrane: no harsh click or long club sub tail.
    f = 48 + 80 * np.exp(-t / .022)
    phase = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(phase) * np.exp(-t / .085)
    noise = filt(RNG.normal(0, 1, len(t)), "lowpass", 1900)
    return (body + .08 * noise * np.exp(-t / .008)) * shape(len(t), .001, .035)


def snare():
    t = grid(.18)
    n = filt(RNG.normal(0, 1, len(t)), "bandpass", [750, 6800])
    body = .2 * np.sin(2 * np.pi * 178 * t) * np.exp(-t / .045)
    # Three close bursts produce a cloth-like snap rather than white-noise hiss.
    env = np.exp(-t / .045) + .55 * np.exp(-np.maximum(t - .012, 0) / .03) * (t > .012)
    env += .25 * np.exp(-np.maximum(t - .022, 0) / .022) * (t > .022)
    return (n * env * .48 + body) * shape(len(t), .001, .04)


def hat(opened=False):
    dur = .16 if opened else .052
    t = grid(dur)
    n = filt(RNG.normal(0, 1, len(t)), "bandpass", [5900, 12500])
    return n * np.exp(-t / (.036 if opened else .012)) * shape(len(t), .001, .015)


def tick(duration=.024):
    t = grid(duration)
    n = filt(RNG.normal(0, 1, len(t)), "bandpass", [2000, 7200])
    y = .8 * n + .13 * np.sin(2 * np.pi * 1680 * t)
    return y * np.exp(-t / .006) * shape(len(t), .001, .008)


def swish(duration=1.1, rise=.65):
    t = grid(duration)
    n = filt(RNG.normal(0, 1, len(t)), "bandpass", [380, 4200])
    env = np.sin(np.pi * np.clip(t / duration, 0, 1)) ** 2
    # Soft moving texture, with a gentle peak rather than an explosive impact.
    env *= .4 + .6 * np.exp(-((t / duration - rise) / .26) ** 2)
    left = n * env
    delay = round(.008 * SR)
    right = np.concatenate([np.zeros(delay), n[:-delay]]) * env
    return np.column_stack([left, right]) * shape(len(t), .06, .16)[:, None]


def event_effect(event_id, offset, samples, gain, pan=0.0, anchor=0.0, role="response"):
    event = next(e for e in EVENTS if e["id"] == event_id)
    # Measure the generated sound's 25 ms energy crest as its audible landmark.
    # The supplied anchor is only a compositional hint, never a reported measurement.
    power = samples ** 2
    if power.ndim == 2:
        power = power.mean(axis=1)
    smooth = signal.fftconvolve(power, np.ones(round(.025 * SR)) / round(.025 * SR), mode="same")
    anchor = int(np.argmax(smooth)) / SR
    at = event["time"] + offset - anchor
    place("motion", at, samples, gain, pan,
          {"event_id": event_id, "intentional_offset": offset,
           "asset_anchor": anchor, "role": role})


def build():
    # Harmonic progression; chord boundaries follow semantic picture sections.
    chords = [
        (0, 4, [50, 57, 64, 65, 69]),       # Dm(add9)
        (4, 4, [50, 57, 60, 64, 69]),
        (8, 5, [53, 60, 64, 67, 69]),      # Fmaj9
        (13, 3, [52, 59, 60, 64, 67]),     # Cmaj7/E
        (16, 3, [55, 62, 64, 69, 71]),     # G6/9
        (19, 4, [50, 57, 60, 64, 65]),
        (23, 3, [45, 52, 55, 60, 64]),
        (26, 3, [43, 50, 57, 59, 64]),
        (29, 3, [53, 60, 64, 67, 69]),
        (32, 3, [48, 55, 59, 62, 64]),
        (35, 2, [50, 57, 60, 64, 69]),
        (37, 2, [55, 62, 65, 69, 74]),
        (39, 3, [50, 57, 62, 64, 69]),
    ]
    for start, dur, notes in chords:
        tail = min(.7, DURATION - start - dur)
        gain = .014 if start < 4 else .019
        if start >= 39:
            gain = .022
        for note in notes:
            place("harmony", start, pad(note, dur + tail), gain,
                  desc={"voice": "air_pad", "midi": note})

    # Five-note PRINT motif, followed by space. Piano-like register, glass timbre.
    intro = [(0.65, 74), (1.4, 81), (2.15, 76), (2.65, 77), (3.25, 84)]
    for at, note in intro:
        place("glass", at, glass(note, 1.4, .72), .045,
              .25 * math.sin(at), {"voice": "print_motif", "midi": note})
    motifs = [
        (4, [(0,74),(.5,81),(.875,76),(1.5,77),(2.25,84),(3,81),(3.5,77)]),
        (8, [(0,76),(.5,81),(1.25,79),(1.75,76),(2.5,84),(3.25,81),(4,79)]),
        (13, [(0,76),(.75,79),(1.5,83),(2.25,86),(3,81),(4,78),(5,74)]),
        (19, [(0,74),(.5,81),(.875,76),(1.5,77),(2.25,84),(3,81),(3.5,77)]),
        (23, [(0,72),(.5,76),(1.25,79),(1.75,83),(2.5,79)]),
        (26, [(0,74),(.5,79),(1.25,81),(1.75,83),(2.5,86)]),
        (29, [(0,77),(.75,81),(1.5,84),(2.25,88)]),
        (32, [(0,76),(.75,79),(1.5,83),(2.25,86)]),
        (35, [(0,74),(.25,81),(.5,76),(.75,77),(1,84),(1.5,81)]),
        (37, [(0,79),(.25,86),(.5,81),(.75,83),(1,89),(1.5,86)]),
    ]
    for start, notes in motifs:
        for i, (offset, note) in enumerate(notes):
            at = start + offset
            gain = .056 if start not in [13,29,32] else .046
            place("glass", at, glass(note), gain,
                  .32 * math.sin(i * 1.35), {"voice": "glass_motif", "midi": note})
    # The math fan has a lower register answer so it opens rather than only accelerates.
    for at, note in [(13.5,60),(14.5,67),(15.5,71),(16.5,62),(17.5,69)]:
        place("glass", at, glass(note, 1.6, .6), .033, -.18,
              {"voice": "curve_answer", "midi": note})

    roots = [(4,8,38),(8,13,41),(13,16,40),(16,19,43),
             (19,23,38),(23,26,33),(26,29,31),(29,32,41),
             (32,35,36),(35,37,38),(37,39,43)]
    for start, end, root in roots:
        for k, at in enumerate(np.arange(start, end, .5)):
            if start in [13,16,29,32] and k % 4 not in [0,3]:
                continue
            if k % 8 == 6:
                continue
            note = root + (12 if k % 8 == 5 else 0)
            place("bass", float(at), bass(note), .11 if k % 4 == 0 else .076,
                  desc={"voice": "round_bass", "midi": note})

    kicks = []
    # Dry groove, deliberate gaps in reading passages; no hard restart on every shot.
    for at in np.arange(4, 39, .5):
        beat = round((at - 4) / .5)
        sparse = 13 <= at < 19 or 29 <= at < 35
        if sparse and beat % 4 not in [0,2]:
            continue
        if 12.5 <= at < 13 or 28.5 <= at < 29 or 38.5 <= at < 39:
            continue
        kicks.append(float(at))
        place("drums", float(at), kick(), .16 if not sparse else .12,
              desc={"voice": "kick"})
    for at in np.arange(4.5, 39, 1.0):
        sparse = 13 <= at < 19 or 29 <= at < 35
        if sparse and int(at * 2) % 4 != 1:
            continue
        place("drums", float(at), snare(), .061 if not sparse else .037,
              .07, {"voice": "cloth_snap"})
    for k, at in enumerate(np.arange(4.25, 39, .25)):
        if (13 <= at < 19 or 29 <= at < 35) and k % 4:
            continue
        if at >= 38.5:
            continue
        gain = .025 * [1,.6,.8,.55][k % 4]
        place("drums", float(at), hat(opened=k % 8 == 6), gain,
              .22 if k % 2 else -.18, {"voice": "soft_hat"})

    # Gentle sidechain breathing around bass drum contacts, preserves pad tails.
    duck = np.ones(N)
    for at in kicks:
        idx = round(at * SR)
        tt = grid(.24)
        duck[idx:idx+len(tt)] *= 1 - .18 * np.exp(-tt / .07)
    STEMS["harmony"] *= duck[:, None]

    # Audible swish peak is deliberately prepared ahead of the picture arrival.
    event_effect("tether", 0.95, swish(1.4), .11, anchor=.8, role="preparation")
    event_effect("polyglot", 0.0, swish(.8), .07, anchor=.50, role="anticipation")
    event_effect("mathematics", 0.0, swish(1.1), .095, anchor=.72, role="anticipation")
    event_effect("architecture", 0.0, swish(.65), .08, anchor=.40, role="anticipation")
    event_effect("wat", 0.0, swish(1.2), .075, anchor=.78, role="anticipation")
    event_effect("convergence", 0.0, swish(1.0), .11, anchor=.65, role="anticipation")
    event_effect("resolve", 0.0, swish(.95), .11, anchor=.60, role="anticipation")
    # Microclick passages express substitution and become finer toward synthesis.
    for start, end, step, gain in [(4,13,.5,.027),(19,29,.5,.023),(29,35,.75,.018),(35,39,.125,.025)]:
        for k, at in enumerate(np.arange(start, end, step)):
            place("motion", float(at), tick(), gain * (1 if k % 4 == 0 else .65),
                  .4 * math.sin(k * .85), {"voice": "syntax_microclick"})
    # Memory -> host reply: one distinct paired gesture, restrained under readable WAT.
    for at, note, pan in [(30.0,72,-.3),(30.28,79,.3),(33.0,76,-.3),(33.28,83,.3)]:
        place("motion", at, glass(note,.65,.35), .03, pan,
              {"voice": "memory_host_reply"})

    # Final chord settles; no drums after 39 s and no tail cut at the file boundary.
    for note, at in [(62,39.0),(69,39.035),(74,39.07),(76,39.105),(81,39.14)]:
        place("glass", at, glass(note, 2.4, .4), .038, .06 * (note - 72),
              {"voice": "print_resolution", "midi": note})
    # Modest tempo delay and decorrelated short room. Neither carries a new melody.
    dry = STEMS["glass"].copy()
    for delay, gain in [(.375,.23),(.75,.11),(1.125,.045)]:
        shift = round(delay * SR)
        wet = filt(dry, "lowpass", 4100)
        STEMS["glass"][shift:] += wet[:-shift, ::-1] * gain
    for key in ["harmony", "glass", "motion"]:
        source = STEMS[key].copy()
        for delay, gain in [(.043,.045),(.071,.035),(.113,.025),(.173,.018)]:
            shift = round(delay * SR)
            STEMS[key][shift:] += source[:-shift, ::-1] * gain
    # Author a complete release in the last 0.65 s, including all delay tails.
    fade = shape(N, .025, .65)
    for key in STEMS:
        STEMS[key] = filt(STEMS[key], "highpass", 28) * fade[:, None]


def pcmwrite(path, data):
    if np.max(np.abs(data)) >= 1:
        raise ValueError("Would clip PCM export")
    wavfile.write(path, SR, np.round(data * 32767).astype(np.int16))


def loudness(path):
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af",
           "loudnorm=I=-16:TP=-1.8:LRA=11:print_format=json", "-f", "null", "-"]
    p = subprocess.run(cmd, capture_output=True, text=True, check=True)
    m = re.search(r"\{\s*\"input_i\"[\s\S]*?\}", p.stderr)
    if not m:
        raise RuntimeError("Missing loudness measurements")
    return json.loads(m.group())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path(__file__).parent)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    build()
    raw = sum(STEMS.values())
    # Transparent common gain initially preserves stem summation exactly.
    initial_gain = min(1, .72 / float(np.max(np.abs(raw))))
    pcmwrite(args.out / "mix-premaster.wav", raw * initial_gain)
    measured = loudness(args.out / "mix-premaster.wav")
    gain_db = -16 - float(measured["input_i"])
    peak_after = float(measured["input_tp"]) + gain_db
    if peak_after > -1.8:
        gain_db -= peak_after + 1.8
    common_gain = initial_gain * 10 ** (gain_db / 20)
    for key, data in STEMS.items():
        pcmwrite(args.out / f"stem-{key}.wav", data * common_gain)
    pcmwrite(args.out / "mix.wav", raw * common_gain)
    final = loudness(args.out / "mix.wav")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i",
                    str(args.out / "mix.wav"), "-c:a", "aac", "-b:a", "192k",
                    str(args.out / "mix-aac.m4a")], check=True)
    encoded = loudness(args.out / "mix-aac.m4a")
    corr = np.corrcoef((raw * common_gain).T)[0, 1]
    _, pcm = wavfile.read(args.out / "mix.wav")
    decoded = pcm.astype(float) / 32768
    checks = {
        "wav_duration": len(pcm) / SR,
        "channels": pcm.shape[1],
        "pcm_clipped_samples": int(np.count_nonzero(np.abs(pcm.astype(np.int32)) >= 32767)),
        "end_sample": pcm[-1].tolist(),
        "last_100ms_rms_dbfs": float(20 * np.log10(np.sqrt(np.mean(decoded[-4800:] ** 2)) + 1e-12)),
        "master_processing": "common constant gain; no dynamic loudness processing applied",
        "measured_wav_lufs": float(final["input_i"]),
        "measured_wav_true_peak_dbtp": float(final["input_tp"]),
        "measured_aac_lufs": float(encoded["input_i"]),
        "measured_aac_true_peak_dbtp": float(encoded["input_tp"]),
        "section_rms_dbfs": {
            f"{e['time']}-{e['end']}": float(20 * np.log10(np.sqrt(np.mean(
                decoded[round(e['time'] * SR):round(e['end'] * SR)] ** 2)) + 1e-12))
            for e in EVENTS
        },
    }
    report = {
        "duration_seconds": DURATION, "sample_rate": SR, "channels": 2,
        "samples": N, "bpm": BPM, "original_synthesis": True,
        "reference_audio_used": False, "final_wav": final, "encoded_aac": encoded,
        "common_stem_gain_db": 20 * math.log10(common_gain),
        "sample_peak_dbfs": 20 * math.log10(float(np.max(np.abs(raw * common_gain)))),
        "stereo_correlation": float(corr),
        "signal_checks": checks,
        "listening_review": "not reviewed: no listening facility available",
        "design": "D-minor / modal glass motif, warm pads, dry rhythmic lift, print resolution",
        "timeline": EVENTS,
    }
    (args.out / "audio-report.json").write_text(json.dumps(report, indent=2))
    (args.out / "score-events.json").write_text(json.dumps({
        "duration": DURATION, "sample_rate": SR, "tempo": BPM,
        "events": EVENTS, "cues": SCORE,
        "source": "All oscillators and noise synthesized in compose_print_score.py",
        "permission": "Original project sound synthesis; no third-party recordings",
    }, indent=2))
    (args.out / "mix-premaster.wav").unlink()
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
