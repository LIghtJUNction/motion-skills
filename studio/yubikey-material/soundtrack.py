#!/usr/bin/env python3
"""Original, deterministic material sound study for an 8.5-second product film.

Generate every sound procedurally; no recordings, samples, or external music.
Requires Python 3, NumPy, SciPy and ffmpeg. Usage: python3 soundtrack.py
"""
from pathlib import Path
import argparse
import json
import math
import subprocess
import wave

import numpy as np
from scipy.signal import butter, sosfilt

RATE = 48_000
PLAN = json.loads((Path(__file__).resolve().parent / "plan.json").read_text())
DURATION = PLAN["video"]["duration"]
EVENTS = {event["id"]: event["at"] for event in PLAN["events"]}
SEED = 350517
ROOT = Path(__file__).resolve().parent
RNG = np.random.default_rng(SEED)
N = round(RATE * DURATION)
MIX = np.zeros((N, 2), dtype=np.float64)


def filtered_noise(n, low, high):
    noise = RNG.standard_normal(n)
    sos = butter(2, [low, high], btype="bandpass", fs=RATE, output="sos")
    y = sosfilt(sos, noise)
    return y / max(np.sqrt(np.mean(y * y)), 1e-9)


def pan_mix(signal, start, pan=0.0, gain=1.0):
    """Equal-power pan; allow a smooth position vector for moving cloth/air."""
    offset = round(start * RATE)
    length = min(len(signal), N - offset)
    if offset < 0 or length <= 0:
        return
    pos = np.clip(pan, -1.0, 1.0)
    angle = (pos + 1.0) * (np.pi / 4)
    left, right = np.cos(angle), np.sin(angle)
    if not np.isscalar(left):
        left, right = left[:length], right[:length]
    s = signal[:length] * gain
    MIX[offset:offset + length, 0] += s * left
    MIX[offset:offset + length, 1] += s * right


def air_sweep(start, dur, strength, pan_start=-0.2, pan_end=0.2, band=(340, 4700)):
    n = round(dur * RATE)
    x = np.linspace(0, 1, n)
    # Smooth, breath-like rise; no explosive attack.
    env = np.sin(np.pi * x) ** 2.5
    grain = filtered_noise(n, *band)
    grain *= 0.78 + 0.14 * np.sin(2 * np.pi * (3.5 * dur * x + .3))
    pan_mix(grain * env, start, np.linspace(pan_start, pan_end, n), strength)


def contact(start, strength, warm=1.0, pan=0.0):
    n = round(0.28 * RATE)
    t = np.arange(n) / RATE
    # Muted metal and polymer contact: predominantly midrange for phone speakers.
    attack = 1 - np.exp(-t * 4000)
    resonances = np.zeros(n)
    for hz, weight, tau in [(246, .46, .055), (731, .32, .023),
                            (1513, .12, .011), (2473, .05, .006)]:
        resonances += weight * np.sin(2 * np.pi * hz * warm * t) * np.exp(-t / tau)
    friction = filtered_noise(n, 800, 6500) * np.exp(-t / .008) * .12
    signal = (resonances + friction) * attack
    pan_mix(signal, start, pan, strength)


def filament_shear(start, dur, strength, bias=0.0, reverse=False):
    n = round(dur * RATE)
    local = np.zeros(n)
    # Closely spaced microscopic grains create a soft, tactile pull.
    for _ in range(round(dur * 100)):
        position = RNG.uniform(0, max(.01, dur - .045))
        gn = round(RNG.uniform(.016, .045) * RATE)
        begin = round(position * RATE)
        gn = min(gn, n - begin)
        if gn < 8:
            continue
        t = np.arange(gn) / RATE
        env = np.sin(np.linspace(0, np.pi, gn)) ** 2
        freq = RNG.uniform(900, 3200)
        grain = (.7 * RNG.standard_normal(gn) +
                 .3 * np.sin(2 * np.pi * freq * t + RNG.uniform(0, 6.283)))
        grain *= env * RNG.uniform(.1, .45)
        local[begin:begin + gn] += grain
    sos = butter(2, [600, 4200], btype="bandpass", fs=RATE, output="sos")
    local = sosfilt(sos, local)
    local /= max(np.sqrt(np.mean(local * local)), 1e-9)
    x = np.linspace(0, 1, n)
    env = np.sin(np.pi * x) ** 1.4
    if reverse:
        local = local[::-1]
    pan_mix(local * env, start, np.linspace(bias - .15, bias + .15, n), strength)


def low_bloom(start, dur, strength):
    n = round(dur * RATE)
    t = np.arange(n) / RATE
    # A body resonance instead of a trailer impact.
    env = (1 - np.exp(-t / .024)) * np.exp(-t / .18)
    phase = 2 * np.pi * (94 * t + 4 * (1 - np.exp(-t * 12)))
    y = np.sin(phase) * .7 + np.sin(2 * phase) * .2
    pan_mix(y * env, start, 0, strength)


def resolve(start, strength):
    n = round(1.28 * RATE)
    t = np.arange(n) / RATE
    env = (1 - np.exp(-t / .007)) * np.exp(-t / .24)
    # Quiet, warm D/A dyad with no attention-seeking notification pattern.
    y = (np.sin(2 * np.pi * 587.33 * t) * .48 +
         np.sin(2 * np.pi * 880.0 * t) * .24 +
         np.sin(2 * np.pi * 1174.66 * t) * .08)
    pan_mix(y * env, start, -.06, strength)
    pan_mix(y * env, start + .017, .12, strength * .35)


def build():
    time = np.arange(N) / RATE
    # A continuous restrained tonal bed gives six cuts one acoustic space.
    growth = np.interp(time, [0, .5, 1.8, 3.35, 4.3, 5.8, 6.8, 7.7, 8.5],
                       [0, .24, .40, 1.0, .68, .8, .56, .15, 0])
    bed = (np.sin(2 * np.pi * 73.416 * time) * .42 +
           np.sin(2 * np.pi * 146.832 * time + .12 * np.sin(time * .8)) * .28 +
           np.sin(2 * np.pi * 220.0 * time + .07 * np.sin(time * 1.2)) * .19)
    pan_mix(bed * growth, 0, 0, .040)
    # Stereo, gently moving air is separately synthesized on each side.
    for position in [-.56, .56]:
        air = filtered_noise(N, 230, 3300)
        env = growth * (.82 + .1 * np.sin(time * 2.7 + position))
        pan_mix(air * env, 0, position, .0062)

    # The first shot starts almost silently and gains material detail.
    air_sweep(.20, 1.55, .010, -.23, .10, (230, 2600))
    filament_shear(.83, .93, .008, -.13)

    # Deliberate accents at editorial changes, with anticipatory air movement.
    air_sweep(1.62, .58, .025, -.22, .22)
    contact(EVENTS["touch-detail"], .23, .92, -.05)
    filament_shear(2.07, 1.05, .021, .05)
    air_sweep(2.92, .69, .034, .16, -.12, (420, 3900))
    contact(EVENTS["connector-detail"], .38, 1.07, .02)
    low_bloom(EVENTS["connector-detail"], .76, .12)
    filament_shear(3.40, .46, .028, -.12)

    contact(EVENTS["seam-detail"], .15, .81, -.10)
    air_sweep(3.87, .47, .020, .08, -.12, (180, 2300))
    filament_shear(4.28, .91, .016, -.02, reverse=True)
    contact(5.24, .055, 1.36, .13)

    air_sweep(5.33, .63, .031, -.2, .2, (380, 4300))
    contact(EVENTS["material-return"], .21, 1.03, .05)
    filament_shear(5.76, .87, .024, .08)

    air_sweep(6.55, .54, .023, .16, -.06, (370, 3000))
    contact(EVENTS["whole-return"], .19, 1.0, 0)
    low_bloom(EVENTS["whole-return"], .55, .045)
    resolve(7.07, .075)

    # Short diffuse room, without a cavernous tail or a loud predelay.
    dry = MIX.copy()
    for delay, gain, cross in [(0.031, .075, True), (.053, .052, False),
                               (.079, .035, True), (.113, .018, False)]:
        d = round(delay * RATE)
        late = dry[:-d, ::-1] if cross else dry[:-d]
        MIX[d:] += late * gain
    fade_in = np.minimum(time / .12, 1)
    fade_out = np.minimum((DURATION - time) / .48, 1)
    MIX[:] *= (np.sin(np.pi / 2 * np.clip(fade_in, 0, 1)) ** 2 *
               np.sin(np.pi / 2 * np.clip(fade_out, 0, 1)) ** 2)[:, None]

    peak = np.max(np.abs(MIX))
    # Headroom for final broadcast-style normalization; no distortion/limiting.
    MIX[:] *= (10 ** (-8 / 20)) / max(peak, 1e-9)


def write_wav(path, samples):
    pcm = np.round(np.clip(samples, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes(pcm.tobytes())


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",type=Path,default=ROOT)
    args=parser.parse_args()
    ROOT=args.output.resolve()
    ROOT.mkdir(parents=True,exist_ok=True)
    build()
    raw = ROOT / "soundtrack-raw.wav"
    final = ROOT / "soundtrack.wav"
    write_wav(raw, MIX)
    probe = subprocess.run([
        "ffmpeg", "-hide_banner", "-i", str(raw), "-af",
        "loudnorm=I=-22:TP=-6:LRA=7:print_format=json", "-f", "null", "-"
    ], capture_output=True, text=True, check=True)
    stats, _ = json.JSONDecoder().raw_decode(probe.stderr[probe.stderr.rfind("{\n"):])
    filt = ("loudnorm=I=-22:TP=-6:LRA=7:linear=true:"
            f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
            f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
            f"offset={stats['target_offset']}:print_format=json")
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(raw),
        "-af", filt, "-ar", str(RATE), "-ac", "2", "-c:a", "pcm_s16le", str(final)
    ], check=True)
    raw.unlink()
    final_probe = subprocess.run([
        "ffmpeg", "-hide_banner", "-i", str(final), "-af",
        "loudnorm=I=-22:TP=-6:LRA=7:print_format=json", "-f", "null", "-"
    ], capture_output=True, text=True, check=True)
    final_stats, _ = json.JSONDecoder().raw_decode(final_probe.stderr[final_probe.stderr.rfind("{\n"):])
    report = {"duration_seconds": DURATION, "sample_rate": RATE, "channels": 2,
              "sample_format": "signed 16-bit PCM", "seed": SEED,
              "integrated_lufs": float(final_stats["input_i"]),
              "true_peak_dbtp": float(final_stats["input_tp"]),
              "loudness_range_lu": float(final_stats["input_lra"]),
              "origin": "All layers procedurally synthesized; no third-party samples."}
    (ROOT / "soundtrack-report.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
