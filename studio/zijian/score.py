#!/usr/bin/env python3
"""Original score for 字间 — 20 seconds, stereo 48 kHz.

Usage:
    python score.py --output /absolute/path/zijian-score.wav
    python score.py --check-only

All sound is synthesized here. No recordings, downloads, external instruments,
music services or hidden assets are used. Dependencies: NumPy and SciPy.
The output is dithered 24-bit PCM. The authored clock is in seconds, independent
of the picture's uneven cuts. No events are retriggered after the 17.6 s release.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import wave

import numpy as np
from scipy import ndimage, signal


SR = 48_000
DURATION = 20.0
N = int(SR * DURATION)
SEED = 20261209
TARGET_LUFS = -14.0
CEILING_DBTP = -1.15
PI2 = 2.0 * np.pi
CUTS = (2.7, 4.5, 6.2, 7.6, 9.0, 10.2, 11.1, 11.9, 12.55,
        13.1, 13.55, 13.95, 14.3, 14.55, 14.8, 15.15, 15.55, 16.4, 17.6)


def db(value: float) -> float:
    return 20.0 * math.log10(max(float(value), 1e-15))


def hz(midi: float) -> float:
    return 440.0 * 2.0 ** ((midi - 69.0) / 12.0)


def clock(seconds: float) -> np.ndarray:
    return np.arange(max(1, round(seconds * SR)), dtype=np.float64) / SR


def smoothstep(x: np.ndarray) -> np.ndarray:
    a = np.clip(x, 0.0, 1.0)
    return a * a * (3.0 - 2.0 * a)


def filtered(x: np.ndarray, cutoff, kind: str, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, cutoff, btype=kind, fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def fade_end(x: np.ndarray, seconds: float = 0.018) -> np.ndarray:
    count = min(len(x), max(2, round(seconds * SR)))
    x[-count:] *= np.cos(np.linspace(0.0, np.pi / 2, count)) ** 2
    return x


def key(midi: float, duration: float, velocity: float,
        rng: np.random.Generator, glass: float = 0.0) -> np.ndarray:
    """Damped tuned modes: a felted, plucked key with a small glass overtone.

    Independent modal decays and a brief FM attack keep the tone from becoming
    an unchanging sine beep. The upper modes leave before the fundamental.
    """
    t = clock(duration)
    f = hz(midi)
    fm = (0.55 + 0.9 * velocity) * np.exp(-t / 0.021)
    phase = PI2 * f * t + fm * np.sin(PI2 * f * 2.003 * t)
    body = 0.66 * np.sin(phase) * np.exp(-t / (0.48 + 0.28 * velocity))
    for ratio, amp, decay in ((2.002, .21, .24), (3.008, .12, .13),
                              (4.017, .055, .075), (6.029, .026, .043)):
        body += amp * np.sin(PI2 * f * ratio * t + .09) * np.exp(-t / decay)
    if glass:
        for ratio, amp, decay in ((2.76, .10, .30), (5.41, .055, .16)):
            body += glass * amp * np.sin(PI2 * f * ratio * t) * np.exp(-t / decay)
    noise = filtered(rng.normal(0.0, 1.0, len(t)), (1800, 7800), "bandpass")
    body += noise * .055 * velocity * np.exp(-t / .006)
    body *= (1.0 - np.exp(-t / .0017)) * velocity
    return fade_end(body)


def bass(midi: float, duration: float, velocity: float = 1.0) -> np.ndarray:
    """Rounded, centered bass; quiet upper harmonics preserve small-speaker pitch."""
    t = clock(duration)
    f = hz(midi)
    phase = PI2 * f * t + .12 * (1.0 - np.exp(-t / .018))
    tone = np.sin(phase) + .16 * np.sin(2 * phase) + .065 * np.sin(3 * phase)
    tone += .024 * np.sin(5 * phase)
    tone = np.tanh(1.15 * tone) / 1.15
    envelope = (1.0 - np.exp(-t / .008)) * np.exp(-t / max(.16, duration * .62))
    envelope *= 1.0 - smoothstep((t - duration + .10) / .10)
    return tone * envelope * velocity


def kick(velocity: float, rng: np.random.Generator) -> np.ndarray:
    t = clock(.42)
    # Analytic integral of a pitch fall; there is no looped drum sample.
    phase = PI2 * (46.0 * t + 82.0 * .024 * (1.0 - np.exp(-t / .024)))
    fundamental = np.sin(phase) * np.exp(-t / .105)
    head = np.sin(PI2 * 171 * t) * np.exp(-t / .011) * .13
    dust = filtered(rng.normal(size=len(t)), (1400, 4700), "bandpass")
    dust *= .025 * np.exp(-t / .003)
    env = 1.0 - np.exp(-t / .00065)
    return fade_end((fundamental + head + dust) * env * velocity)


def rim(velocity: float, rng: np.random.Generator, shade: float = 1.0) -> np.ndarray:
    t = clock(.15)
    body = np.zeros_like(t)
    for f, a, decay in ((670, .43, .014), (1127, .31, .020), (1861, .13, .009)):
        body += a * np.sin(PI2 * f * shade * t) * np.exp(-t / decay)
    dust = filtered(rng.normal(size=len(t)), (1900, 7900), "bandpass")
    body += .20 * dust * (np.exp(-t / .021) + .28 * np.exp(-((t - .009) / .003) ** 2))
    return fade_end(body * (1.0 - np.exp(-t / .0006)) * velocity)


def hat(duration: float, velocity: float, rng: np.random.Generator) -> np.ndarray:
    t = clock(duration)
    noise = filtered(rng.normal(size=len(t)), (5300, 11_000), "bandpass", 2)
    # A few quiet non-octave modes give the noise a fine metallic edge.
    for f in (6143, 7979, 10103):
        noise += .075 * np.sin(PI2 * f * t + rng.uniform(-np.pi, np.pi))
    env = (1.0 - np.exp(-t / .0007)) * np.exp(-t / (duration * .20))
    return fade_end(noise * env * velocity, .009)


def chord(notes: tuple[int, ...], duration: float,
          rng: np.random.Generator, attack: float = .38) -> np.ndarray:
    """Slow, softly detuned harmonic air; shared fundamental stays mono-stable."""
    t = clock(duration)
    out = np.zeros((len(t), 2), dtype=np.float64)
    for j, note in enumerate(notes):
        f = hz(note)
        phases = rng.uniform(0.0, PI2, 3)
        for ch, detune in enumerate((-.00085, .00085)):
            v = np.sin(PI2 * f * t + phases[0]) * .66
            v += .24 * np.sin(PI2 * f * (1 + detune) * t + phases[1])
            v += .14 * np.sin(PI2 * 2 * f * (1 - detune * .7) * t + phases[2])
            v += .045 * np.sin(PI2 * 3 * f * t + phases[0])
            v *= .92 + .08 * np.sin(PI2 * (.17 + j * .037) * t + phases[1])
            out[:, ch] += v
    env = smoothstep(t / attack) * (1.0 - smoothstep((t - duration + 1.35) / 1.35))
    return out * env[:, None] / math.sqrt(len(notes))


class Studio:
    def __init__(self) -> None:
        self.rng = np.random.default_rng(SEED)
        self.dry = np.zeros((N, 2), dtype=np.float64)
        self.room_send = np.zeros_like(self.dry)
        self.echo_send = np.zeros_like(self.dry)
        self.cues = []

    def add(self, sound: np.ndarray, when: float, gain: float,
            pan: float = 0.0, room: float = .12, echo: float = 0.0,
            label: str = "") -> None:
        start = round(when * SR)
        if sound.ndim == 1:
            angle = (float(np.clip(pan, -1, 1)) + 1) * np.pi / 4
            stereo = sound[:, None] * np.array([np.cos(angle), np.sin(angle)])
        else:
            stereo = sound
        end = min(N, start + len(stereo))
        if start < 0 or start >= N:
            raise ValueError(f"Cue outside delivery: {when}")
        v = stereo[:end-start] * gain
        self.dry[start:end] += v
        self.room_send[start:end] += v * room
        self.echo_send[start:end] += v * echo
        self.cues.append({"time": when, "voice": label, "gain": gain})

    def note(self, when: float, midi: float, gain: float, pan: float = 0,
             velocity: float = .85, glass: float = 0, duration: float = 1.25,
             echo: float = .15, room: float = .22) -> None:
        self.add(key(midi, duration, velocity, self.rng, glass), when, gain,
                 pan, room, echo, "key")

    def finish(self) -> np.ndarray:
        wet = np.zeros_like(self.dry)
        # Sparse early reflections become a short decorrelated, filtered tail.
        for ch in range(2):
            t = clock(1.25)
            ir = self.rng.normal(size=len(t)) * np.exp(-t / .245)
            ir *= smoothstep(t / .055)
            ir = filtered(ir, (420, 6100), "bandpass")
            ir *= .32 / max(np.linalg.norm(ir), 1e-12)
            predelay = round((.023 + .008 * ch) * SR)
            ir[:predelay] = 0
            for delay, amount in ((.033, .16), (.061, .10), (.107, .065), (.173, .032)):
                ir[round((delay + .004 * ch) * SR)] += amount
            source = .78 * self.room_send[:, ch] + .22 * self.room_send[:, 1-ch]
            wet[:, ch] = signal.fftconvolve(source, ir, mode="full")[:N]
        # Delays only receive pitched voices, never the kick or the noise hats.
        echoes = np.zeros_like(self.dry)
        for step, amount in enumerate((.28, .115, .042), start=1):
            offset = round(.20 * step * SR)
            source = self.echo_send[:, ::-1] if step % 2 else self.echo_send
            source = filtered(source, 4300 / step ** .35, "lowpass")
            echoes[offset:] += source[:-offset] * amount
        return self.dry + wet + echoes


def compose() -> tuple[np.ndarray, list[dict]]:
    s = Studio()
    # The opening has one precise contact, then enough space to recognize it.
    s.note(.055, 74, .38, -.08, .91, duration=1.45, room=.12, echo=0)
    s.note(1.54, 69, .12, .19, .63, duration=.95, room=.18, echo=0)
    for when, note, gain in ((.10, 38, .31), (1.66, 38, .18),
                             (2.70, 38, .33), (4.50, 34, .36)):
        s.add(bass(note, .83), when, gain, room=.015, label="sparse bass")
    s.add(chord((50, 57, 60, 64), 6.0, s.rng, .65), .43, .055, room=.16, label="D minor 9 air")

    # Reflection retains the D–E–A identity while changing register and decay.
    for when, note, gain, pan in ((2.70, 74, .30, -.19), (3.02, 81, .16, .34),
                                  (3.38, 76, .19, -.36), (4.50, 74, .34, .05),
                                  (4.64, 76, .19, .40), (4.88, 81, .21, -.42),
                                  (5.34, 79, .18, .20), (5.82, 76, .15, -.20)):
        s.note(when, note, gain, pan, .78, .5, echo=.31, room=.32)

    s.add(chord((46, 53, 57, 64), 4.85, s.rng, .42), 5.95, .079,
          room=.18, label="B flat major 7 sharp 11 air")
    # Grains turn into a short, legible melody. Its rests survive the density.
    melody = [
        (6.20, 74, .30, -.25), (6.40, 76, .22, .28), (6.70, 81, .28, -.10),
        (7.10, 79, .21, .36), (7.60, 77, .28, -.15), (7.90, 76, .23, .12),
        (8.30, 74, .29, -.27), (8.70, 72, .16, .22),
        (9.00, 74, .29, -.35), (9.16, 86, .13, .35), (9.40, 76, .23, .26),
        (9.70, 81, .25, -.29),
        (10.20, 74, .36, -.18), (10.50, 76, .27, .20), (10.90, 81, .34, -.24),
        (11.30, 79, .29, .23), (11.90, 77, .33, -.18), (12.10, 76, .23, .26),
        (12.55, 74, .35, -.15), (12.85, 72, .23, .21),
        (13.10, 76, .32, -.22), (13.40, 79, .29, .22), (13.70, 81, .34, -.18),
        (13.95, 84, .29, .24), (14.30, 88, .25, -.16), (14.55, 86, .21, .20),
        (14.80, 86, .39, -.15), (14.98, 84, .24, .18), (15.15, 81, .35, -.20),
        (15.35, 79, .26, .17), (15.55, 76, .35, -.15), (15.76, 77, .25, .14),
        (15.96, 76, .23, -.18), (16.18, 74, .22, .15),
    ]
    for when, note, gain, pan in melody:
        s.note(when, note, gain, pan, .86, .16, duration=1.12, echo=.26, room=.24)

    # Bass rhythm uses the same harmony; its phrases span multiple picture cuts.
    for when, note, length, gain in (
        (6.20, 34, .58, .35), (7.00, 34, .43, .27), (7.60, 34, .55, .37),
        (8.20, 41, .36, .26), (9.00, 34, .55, .37), (9.60, 36, .38, .28),
        (10.20, 31, .57, .42), (10.98, 31, .40, .32), (11.58, 38, .39, .31),
        (11.90, 31, .60, .42), (12.70, 38, .37, .31),
        (13.10, 33, .58, .43), (13.90, 33, .34, .36), (14.30, 45, .26, .26),
        (14.80, 38, .47, .48), (15.36, 38, .34, .36), (15.76, 45, .30, .28),
        (16.40, 38, 1.30, .33),
    ):
        s.add(bass(note, length), when, gain, room=.018, label="bass")

    s.add(chord((43, 50, 53, 57), 4.10, s.rng, .28), 9.95, .097,
          room=.19, label="G minor 9 air")
    s.add(chord((45, 52, 55, 62), 3.65, s.rng, .25), 12.96, .104,
          room=.17, label="A suspended air")
    s.add(chord((50, 57, 64, 65), 4.05, s.rng, .34), 15.93, .090,
          room=.25, label="D minor add 9 release")

    # A deliberate two-step electronic groove, first suggested, then completed.
    kicks = ((6.20, .68), (7.00, .48), (7.60, .72), (8.20, .54), (9.00, .72),
             (9.60, .51), (10.20, .88), (11.00, .70), (11.40, .56),
             (12.20, .81), (13.00, .74), (13.80, .79), (14.20, .61),
             (14.80, 1.0), (15.40, .80), (15.80, .64), (16.40, .53))
    for when, velocity in kicks:
        s.add(kick(velocity, s.rng), when, .44, room=.014, label="kick")
    for j, when in enumerate((7.00, 8.60, 9.80, 10.60, 11.80, 12.60,
                              13.40, 14.20, 14.60, 15.20, 16.00)):
        strength = .17 if when < 10 else .23
        s.add(rim(.88 if j % 3 else .68, s.rng, 1 + (j % 3 - 1) * .045),
              when, strength, (-.16, .18)[j % 2], .11, label="rim")
    # Air detail is grouped, not sprayed continuously across every cut.
    hat_times = [6.60, 7.30, 7.80, 8.50, 8.80, 9.30, 9.70]
    hat_times += [10.4 + .2 * i for i in range(29) if i % 8 != 5]
    hat_times += [13.55, 13.95, 14.45, 14.55, 14.90, 15.10, 15.50]
    for j, when in enumerate(sorted(hat_times)):
        strength = .085 if when < 10 else .105
        velocity = (.55, .80, .64, .95)[j % 4]
        s.add(hat(.067 if j % 5 else .13, velocity, s.rng), when, strength,
              (-.39, .33)[j % 2], .12, label="air percussion")

    # Quiet off-beat upper fragments only appear in the acceleration.
    for j, (when, note) in enumerate(((11.50, 86), (12.30, 88), (12.95, 81),
                                     (13.55, 88), (14.10, 91), (14.40, 88),
                                     (14.68, 93), (15.06, 93), (15.66, 88))):
        s.note(when, note, .105, (-.52, .50)[j % 2], .63, .35,
               duration=.78, echo=.39, room=.31)

    # Withdrawal answers the opening, an octave lower; no giant final impact.
    s.note(16.40, 74, .25, -.08, .70, duration=2.05, echo=.15, room=.35)
    s.note(16.68, 69, .14, .20, .58, duration=1.9, echo=.14, room=.40)
    s.note(17.57, 62, .20, 0, .58, duration=2.4, echo=0, room=.44)
    s.note(17.59, 76, .078, -.18, .45, duration=2.35, echo=0, room=.44)

    mixed = filtered(s.finish(), 25.0, "highpass")
    time = np.arange(N, dtype=np.float64) / SR
    # Two overlapping filtered tails produce a continuous darkening release.
    a = smoothstep((time - 17.6) / .95)[:, None]
    b = smoothstep((time - 18.35) / 1.25)[:, None]
    dark = (1 - b) * filtered(mixed, 1850, "lowpass") + b * filtered(mixed, 520, "lowpass")
    mixed = (1 - a) * mixed + a * dark
    mixed *= np.exp(-np.maximum(time - 17.6, 0) / 2.5)[:, None]
    mixed *= (1 - smoothstep((time - 19.42) / .55))[:, None]
    mixed *= smoothstep(time / .003)[:, None]
    return mixed, s.cues


def integrated_loudness(x: np.ndarray) -> float:
    """48 kHz BS.1770 K-weighting, 400 ms blocks, 100 ms hops, dual gating.

    Stereo channel weights are both 1. No LFE, surround, or dialogue gating.
    Coefficients are the standard 48 kHz prefilter and RLB high-pass stages.
    """
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a1 = [1.0, -1.69065929318241, .73248077421585]
    b2 = [1.0, -2.0, 1.0]
    a2 = [1.0, -1.99004745483398, .99007225036621]
    weighted = signal.lfilter(b1, a1, x, axis=0)
    weighted = signal.lfilter(b2, a2, weighted, axis=0)
    power = np.sum(weighted * weighted, axis=1)
    integral = np.concatenate(([0.0], np.cumsum(power)))
    block, hop = round(.400 * SR), round(.100 * SR)
    starts = np.arange(0, len(x) - block + 1, hop)
    energies = (integral[starts + block] - integral[starts]) / block
    levels = -.691 + 10 * np.log10(np.maximum(energies, 1e-30))
    absolute = energies[levels > -70]
    if not len(absolute):
        return -math.inf
    relative_gate = -.691 + 10 * np.log10(np.mean(absolute)) - 10
    selected = energies[(levels > -70) & (levels > relative_gate)]
    return float(-.691 + 10 * np.log10(np.mean(selected)))


def true_peak(x: np.ndarray, oversample: int = 4) -> float:
    reconstructed = signal.resample_poly(x, oversample, 1, axis=0,
                                          window=("kaiser", 8.6))
    return float(np.max(np.abs(reconstructed)))


def limit(x: np.ndarray, ceiling: float) -> tuple[np.ndarray, float]:
    # A stereo-linked lookahead envelope protects spatial balance. A short
    # smoothed attack and 65 ms recovery operate only on exceptional peaks.
    peak = np.max(np.abs(x), axis=1)
    look = round(.006 * SR)
    future = ndimage.maximum_filter1d(peak, 2 * look + 1, origin=-look, mode="nearest")
    desired = np.minimum(1.0, ceiling / np.maximum(future, 1e-12))
    envelope = np.empty_like(desired)
    release = math.exp(-1.0 / (.065 * SR))
    current = 1.0
    for i, value in enumerate(desired):
        current = min(value, value + release * (current - value))
        envelope[i] = current
    envelope = ndimage.gaussian_filter1d(envelope, .00065 * SR, mode="nearest")
    return x * envelope[:, None], db(np.min(envelope))


def master(x: np.ndarray) -> tuple[np.ndarray, dict]:
    original = integrated_loudness(x)
    x = x * 10 ** ((TARGET_LUFS - original) / 20)
    ceiling = 10 ** (CEILING_DBTP / 20)
    greatest_reduction = 0.0
    # A second small pass recovers any loudness lost to isolated peak control.
    for _ in range(2):
        if true_peak(x) > ceiling:
            x, reduction = limit(x, ceiling * .992)
            greatest_reduction = min(greatest_reduction, reduction)
        loudness = integrated_loudness(x)
        if loudness < TARGET_LUFS - .10:
            x *= 10 ** (min(.55, TARGET_LUFS - loudness) / 20)
        else:
            break
    peak = true_peak(x)
    if peak > ceiling:
        x *= ceiling / peak
    return x, {"premaster_lufs": round(original, 3),
               "largest_limiter_reduction_db": round(-greatest_reduction, 3)}


def analyze(x: np.ndarray) -> dict:
    segment_edges = (0, 2.7, 6.2, 10.2, 14.8, 16.4, 17.6, 20)
    segments = []
    for a, b in zip(segment_edges, segment_edges[1:]):
        v = x[round(a * SR):round(b * SR)]
        segments.append({"seconds": [a, b], "rms_dbfs": round(db(np.sqrt(np.mean(v * v))), 3)})
    tail = x[-round(.1 * SR):]
    return {
        "sample_rate": SR, "channels": 2, "samples_per_channel": len(x),
        "duration_seconds": len(x) / SR,
        "integrated_lufs": round(integrated_loudness(x), 3),
        "sample_peak_dbfs": round(db(np.max(np.abs(x))), 3),
        "true_peak_dbtp_4x": round(db(true_peak(x, 4)), 3),
        "stereo_correlation": round(float(np.corrcoef(x.T)[0, 1]), 6),
        "dc_offset": [float(v) for v in np.mean(x, axis=0)],
        "nonfinite_samples": int(np.count_nonzero(~np.isfinite(x))),
        "clipped_samples": int(np.count_nonzero(np.abs(x) >= 1)),
        "last_100ms_rms_dbfs": round(db(np.sqrt(np.mean(tail * tail))), 3),
        "last_sample": [float(v) for v in x[-1]],
        "segments": segments,
        "listening_review": "Not performed by this script; signal measurements only.",
    }


def render_score() -> tuple[np.ndarray, dict]:
    original, cues = compose()
    mastered, mastering = master(original)
    report = {"title": "字间", "seed": SEED, "authored_cues": len(cues),
              "last_authored_onset_seconds": max(c["time"] for c in cues),
              **mastering, **analyze(mastered)}
    return mastered, report


def write_wav(path: Path, x: np.ndarray) -> None:
    # Fixed-seed TPDF dither before conversion to little-endian signed 24-bit PCM.
    rng = np.random.default_rng(SEED + 1)
    scale = 2 ** 23
    dither = (rng.random(x.shape) - rng.random(x.shape)) / scale
    pcm = np.clip(np.rint((x + dither) * scale), -scale, scale - 1).astype(np.int32)
    flat = pcm.reshape(-1)
    packed = np.empty((len(flat), 3), dtype=np.uint8)
    packed[:, 0] = flat & 255
    packed[:, 1] = (flat >> 8) & 255
    packed[:, 2] = (flat >> 16) & 255
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as stream:
        stream.setnchannels(2)
        stream.setsampwidth(3)
        stream.setframerate(SR)
        stream.writeframes(packed.tobytes())


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Destination for 24-bit stereo WAV")
    parser.add_argument("--check-only", action="store_true", help="Render and measure entirely in memory")
    args = parser.parse_args()
    if args.output is None and not args.check_only:
        parser.error("provide --output PATH or --check-only")
    audio, report = render_score()
    if args.output is not None and not args.check_only:
        write_wav(args.output, audio)
        report["output"] = str(args.output.resolve())
        report["pcm_bits"] = 24
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
