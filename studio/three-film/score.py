#!/usr/bin/env python3
"""Render an original 48-second stereo score for the Three.js film.

Requires Python, NumPy, SciPy and FFmpeg. No samples or network services are
used. The same seed and timeline always produce the same floating-point mix.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import re
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt


SAMPLE_RATE = 48_000
DURATION = 48.0
SEED = 3980_3981
TIMELINE = [
    {"time": 0.0, "event": "trace", "end": 6.0},
    {"time": 6.0, "event": "ribbon", "end": 12.0},
    {"time": 12.0, "event": "anatomy", "end": 18.0},
    {"time": 18.0, "event": "ignition", "end": 26.0},
    {"time": 26.0, "event": "macro", "end": 34.0},
    {"time": 34.0, "event": "assembly", "end": 42.0},
    {"time": 42.0, "event": "resolution", "end": 48.0},
]


def smoothstep(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def frequency(midi):
    return 440.0 * 2.0 ** ((midi - 69.0) / 12.0)


def envelope(t, duration, attack=0.015, release=0.1):
    return smoothstep(t / attack) * smoothstep((duration - t) / release)


def filtered_noise(rng, n, low, high):
    signal = rng.standard_normal(n)
    sos = butter(2, [low, high], btype="bandpass", fs=SAMPLE_RATE, output="sos")
    signal = sosfilt(sos, signal)
    return signal / (np.sqrt(np.mean(signal * signal)) + 1e-12)


def generate_mix():
    rng = np.random.default_rng(SEED)
    count = round(DURATION * SAMPLE_RATE)
    mix = np.zeros((count, 2), dtype=np.float64)
    events = []

    def add(signal, start, gain=1.0, pan=0.0, echo=0.0, label=None):
        start_sample = round(start * SAMPLE_RATE)
        if start_sample >= count:
            return
        if signal.ndim == 1:
            angle = (float(np.clip(pan, -1.0, 1.0)) + 1.0) * math.pi / 4
            signal = np.column_stack((signal * math.cos(angle), signal * math.sin(angle)))
        length = min(signal.shape[0], count - start_sample)
        if length <= 0:
            return
        mix[start_sample:start_sample + length] += signal[:length] * gain
        if echo:
            # Fixed, quiet reflections suggest an acoustic space without a wash.
            for delay, decay in [(0.137, 0.30), (0.293, 0.19), (0.467, 0.11), (0.719, 0.06)]:
                destination = start_sample + round(delay * SAMPLE_RATE)
                available = min(length, count - destination)
                if available > 0:
                    mix[destination:destination + available] += signal[:available, ::-1] * gain * echo * decay
        if label:
            events.append({"time": round(start, 5), "sound": label, "pan": round(pan, 3)})

    def pad(start, duration, notes, gain, attack, release, brightness=0.30):
        t = np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE
        sound = np.zeros((len(t), 2))
        for index, note in enumerate(notes):
            f = frequency(note)
            phase = rng.uniform(-math.pi, math.pi)
            # Very small independent detuning makes width; the low fundamentals
            # remain correlated so the result also works on a phone speaker.
            for channel, cents in enumerate([-2.1, 2.0]):
                fr = f * 2 ** (cents / 1200)
                drift = 0.019 * np.sin(2 * math.pi * (0.13 + index * 0.017) * t + phase)
                base = 2 * math.pi * fr * t + drift + phase
                signal = np.sin(base) + brightness * np.sin(base * 2.003 + 0.3)
                signal += brightness * 0.22 * np.sin(base * 3.001 + 1.1)
                sound[:, channel] += signal / len(notes)
        shape = envelope(t, duration, attack, release)
        shape *= 0.91 + 0.09 * np.sin(2 * math.pi * 0.105 * t)
        add(sound * shape[:, None], start, gain, echo=0.20)

    def felt(start, note, gain=0.11, pan=0.0, duration=2.3):
        t = np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE
        f = frequency(note)
        sound = np.sin(2 * math.pi * f * t) * np.exp(-t / 0.83)
        sound += 0.26 * np.sin(2 * math.pi * f * 2.002 * t + 0.3) * np.exp(-t / 0.37)
        sound += 0.085 * np.sin(2 * math.pi * f * 3.989 * t) * np.exp(-t / 0.17)
        sound *= envelope(t, duration, 0.009, 0.4)
        add(sound, start, gain, pan, echo=0.75, label="felt tone")

    def tick(start, gain=0.025, pan=0.0, pitch=1800):
        duration = 0.115
        t = np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE
        sound = filtered_noise(rng, len(t), 1000, 6000) * np.exp(-t / 0.009)
        sound += 0.24 * np.sin(2 * math.pi * pitch * t) * np.exp(-t / 0.028)
        sound *= envelope(t, duration, 0.0017, 0.025)
        add(sound, start, gain, pan, echo=0.45, label="construction tick")

    def thump(start, gain=0.075, pan=0.0):
        duration = 0.72
        t = np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE
        phase = 2 * math.pi * (52 * t + 2.8 * (1 - np.exp(-t / 0.037)))
        sound = np.sin(phase) * np.exp(-t / 0.16)
        sound += 0.075 * filtered_noise(rng, len(t), 130, 650) * np.exp(-t / 0.055)
        sound *= envelope(t, duration, 0.008, 0.1)
        add(sound, start, gain, pan, echo=0.3, label="soft weight")

    def brush(start, duration, gain, pan, band=(700, 2400)):
        t = np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE
        sound = filtered_noise(rng, len(t), *band)
        shape = envelope(t, duration, min(1.2, duration * 0.4), min(1.8, duration * 0.5))
        shape *= 0.73 + 0.15 * np.sin(2 * math.pi * 0.81 * t) + 0.12 * np.sin(2 * math.pi * 1.37 * t + 1.2)
        add(sound * shape, start, gain, pan, echo=0.5, label="fiber air")

    # Long overlapping harmonies leave room around the geometric events.
    # D and A begin without a major/minor third. The F-sharp arrives as the
    # formerly analytical object gains light and depth.
    pad(0.0, 8.0, [38, 45, 57], 0.100, 2.0, 2.2, 0.15)
    pad(4.8, 9.0, [38, 45, 52, 62], 0.115, 1.7, 2.3, 0.20)
    pad(11.5, 8.8, [38, 45, 55, 64], 0.098, 1.3, 2.1, 0.21)
    pad(17.0, 11.0, [38, 45, 54, 61, 64], 0.175, 2.0, 2.6, 0.30)
    pad(24.6, 11.0, [35, 42, 54, 61, 66], 0.140, 2.0, 2.4, 0.26)
    pad(32.3, 11.8, [31, 43, 50, 57, 62], 0.164, 1.5, 2.4, 0.27)
    pad(40.9, 7.1, [38, 45, 54, 62, 64], 0.174, 1.1, 3.5, 0.21)

    # Curve construction: sparse, directionally placed precision.
    for i, at in enumerate([0.72, 1.46, 2.31, 3.27, 4.42, 5.34]):
        tick(at, 0.019 + 0.0015 * i, -0.46 + i * 0.17, 1550 + 110 * i)
    felt(2.1, 74, 0.050, -0.24, 2.9)
    felt(4.7, 81, 0.036, 0.31, 2.9)

    # The ribbon has gentle weight and rounded attacks.
    thump(6.0, 0.095)
    for at, note, pan in [(6.1, 62, -0.2), (7.4, 69, 0.25), (8.65, 76, -0.1),
                           (10.0, 66, 0.35), (11.05, 69, -0.28)]:
        felt(at, note, 0.080, pan)
    brush(8.0, 3.4, 0.0045, 0.24, (350, 1500))

    # A small string of clicks matches separated ribs, then deliberately rests.
    thump(12.0, 0.070)
    for i, offset in enumerate([0.08, 0.34, 0.66, 1.05, 1.51, 2.05, 2.68, 3.40]):
        tick(12 + offset, 0.029 * (1 - i * 0.055), -0.58 + 0.16 * i, 2050 - 80 * i)
    felt(13.7, 64, 0.060, -0.15)
    felt(16.1, 71, 0.050, 0.22)

    # Ignition is a harmonic arrival, not a loud impact or a sweeping alarm.
    brush(16.7, 4.9, 0.0075, -0.24, (450, 2200))
    thump(18.0, 0.095)
    for at, note, pan, gain in [(18.06, 62, -0.25, 0.103), (18.32, 69, 0.22, 0.060),
                                (19.1, 78, -0.33, 0.070), (20.45, 76, 0.33, 0.065),
                                (21.65, 73, -0.18, 0.064), (22.9, 69, 0.23, 0.069),
                                (24.1, 78, -0.28, 0.048), (25.2, 81, 0.30, 0.038)]:
        felt(at, note, gain, pan, 3.4)

    # Macro detail: overlapping grains derived from the same harmonic material.
    # Grain placement and pan are seeded; no noise state changes with playback.
    brush(25.8, 8.7, 0.0095, -0.35, (1000, 3000))
    brush(27.0, 6.9, 0.0075, 0.42, (600, 2100))
    for i in range(20):
        at = 26.25 + i * 0.365 + rng.uniform(-0.08, 0.08)
        duration = rng.uniform(0.22, 0.43)
        t = np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE
        f = frequency([71, 73, 78, 81, 85][i % 5])
        shape = np.sin(math.pi * np.clip(t / duration, 0, 1)) ** 2
        tone = (np.sin(2 * math.pi * f * t) + 0.18 * np.sin(2 * math.pi * f * 2.005 * t)) * shape
        add(tone, at, rng.uniform(0.008, 0.016), rng.uniform(-0.6, 0.6), echo=0.8, label="woven grain")
    felt(26.05, 59, 0.074, -0.08, 3.2)
    felt(29.0, 66, 0.066, 0.22, 3.2)
    felt(31.8, 73, 0.049, -0.2, 3.2)

    # A bounded assembly phrase, 110 bpm, ends before the title is held.
    beat = 60 / 110
    sequence = [62, 69, 74, 78, 76, 69, 66, 74, 69, 78, 81, 76, 74, 69]
    for i, note in enumerate(sequence):
        at = 34 + i * beat
        strength = 0.072 + 0.025 * math.sin(math.pi * i / (len(sequence) - 1))
        felt(at, note, strength, -0.32 + 0.64 * (i % 4) / 3, 2.2)
        if i % 2 == 0:
            thump(at, 0.062)
        if 3 <= i <= 10:
            tick(at + beat * 0.5, 0.009, 0.35 if i % 2 else -0.35, 2200)

    # A single soft chord resolves, with an intentionally quiet natural tail.
    thump(42.0, 0.064)
    for offset, note, pan in [(0, 62, -0.1), (0.055, 69, 0.18), (0.13, 78, -0.25), (0.22, 88, 0.29)]:
        felt(42 + offset, note, 0.075 if note < 80 else 0.029, pan, 5.6 - offset)

    # Remove DC and apply only broad timeline dynamics. No hard clipping.
    mix -= np.mean(mix, axis=0, keepdims=True)
    t = np.arange(count) / SAMPLE_RATE
    tail = smoothstep((DURATION - t) / 2.8)
    fade_in = smoothstep(t / 0.35)
    mix *= (tail * fade_in)[:, None]
    peak = float(np.max(np.abs(mix)))
    mix *= 0.72 / max(peak, 1e-12)
    return mix.astype("<f4"), sorted(events, key=lambda event: event["time"])


def read_loudness(stderr):
    matches = re.findall(r'\{\s*"input_i"[\s\S]*?\}', stderr)
    if not matches:
        raise RuntimeError("FFmpeg did not return loudness measurements.\n" + stderr[-2000:])
    return json.loads(matches[-1])


def run_ffmpeg(args, data=None):
    result = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *args],
                            input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode:
        raise RuntimeError(result.stderr.decode(errors="replace")[-4000:])
    return result.stderr.decode(errors="replace")


def render(output: Path, report: Path | None = None):
    mix, events = generate_mix()
    raw = mix.tobytes(order="C")
    input_args = ["-f", "f32le", "-ar", str(SAMPLE_RATE), "-ac", "2", "-i", "pipe:0"]
    settings = "loudnorm=I=-16:TP=-2:LRA=11"
    measured = read_loudness(run_ffmpeg([*input_args, "-af", settings + ":print_format=json", "-f", "null", "-"], raw))
    second_pass = settings + (
        f":measured_I={measured['input_i']}:measured_TP={measured['input_tp']}"
        f":measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}"
        f":offset={measured['target_offset']}:linear=true:print_format=json"
    )
    output.parent.mkdir(parents=True, exist_ok=True)
    run_ffmpeg(["-y", *input_args, "-af", second_pass, "-ar", str(SAMPLE_RATE),
                "-c:a", "pcm_s24le", str(output)], raw)
    final = read_loudness(run_ffmpeg(["-i", str(output), "-af", settings + ":print_format=json", "-f", "null", "-"]))
    result = {
        "title": "A Curve Becomes a World — original score",
        "duration_seconds": DURATION,
        "sample_rate": SAMPLE_RATE,
        "channels": 2,
        "codec": "pcm_s24le",
        "seed": SEED,
        "source": "Original procedural synthesis; no external samples or reference audio.",
        "integrated_lufs": float(final["input_i"]),
        "true_peak_dbtp": float(final["input_tp"]),
        "loudness_range_lu": float(final["input_lra"]),
        "timeline": TIMELINE,
        "events": events,
        "listening_status": "No auditory playback verification performed; signal metrics and synthesis inspected.",
        "output": str(output.resolve()),
    }
    if not -16.5 <= result["integrated_lufs"] <= -15.5:
        raise RuntimeError(f"Unexpected integrated loudness: {result['integrated_lufs']}")
    if result["true_peak_dbtp"] > -1.5:
        raise RuntimeError(f"True peak exceeds delivery ceiling: {result['true_peak_dbtp']}")
    if report:
        report.parent.mkdir(parents=True, exist_ok=True)
        report.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps({key: value for key, value in result.items() if key not in ["timeline", "events"]}, indent=2))
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("dist/three-film/score.wav"))
    parser.add_argument("--report", type=Path)
    arguments = parser.parse_args()
    render(arguments.output, arguments.report)
