#!/usr/bin/env python3
"""Synthesize rain heard through glass. Requires NumPy and SciPy.

python3 rain_ambience.py rain.wav --seconds 6 --wipe 1.5 --flash 3 --distance 500 --seed 42

All cue times are seconds from frame zero. The blade takes 0.66 s outward,
rests for 0.10 s and takes 0.72 s back. The flash itself makes no sound.
Only arrivals inside the requested window are heard. Late tails fade out
with the bed. This is a sound design model, not an acoustic measurement.
"""
import argparse
import math
from pathlib import Path
import wave

import numpy as np
from scipy import signal

RATE = 48_000


def timeline(seconds):
    return np.arange(round(seconds * RATE), dtype=np.float32) / RATE


def ramp(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def band(rng, t, low, high):
    sos = signal.butter(2, (low, high), btype="bandpass", fs=RATE, output="sos")
    y = signal.sosfilt(sos, rng.standard_normal(len(t), dtype=np.float32)).astype(np.float32)
    return y / max(np.sqrt(np.mean(y * y)), 1e-8)


def drift(rng, t, hz):
    points = np.arange(math.ceil(t[-1] * hz) + 2) / hz
    return np.interp(t, points, rng.standard_normal(len(points))).astype(np.float32)


def place(mix, x, at, pan):
    start = round(at * RATE)
    dst = mix[start:start + len(x)]
    for channel, sign in enumerate((-1, 1)):
        dst[:, channel] += (x * np.sqrt(1 + sign * pan))[:len(dst)]


def rain(mix, rng):
    t = timeline(len(mix) / RATE)
    wind = np.clip(1 + .15 * drift(rng, t, .62) + .065 * drift(rng, t, 4), .5, 1.6)
    # A diffuse wash behind the nearby taps. One common layer keeps the
    # outside air audible on a single speaker.
    for pan in (-.88, 0, .88):
        air = .008 * band(rng, t, 63, 310) + .006 * band(rng, t, 430, 2050)
        air += .0028 * band(rng, t, 1800, 6800)
        place(mix, air * wind, 0, pan)

    # Poisson impacts excite several small zones of glass and roof. Light
    # spray and occasional heavy drops have different resonance and density.
    u = timeline(.06)
    for rate, level, lo, hi in [(960, .019, 520, 5400), (205, .021, 270, 3400),
                                (27, .015, 170, 1860)]:
        for pan in (-.78, -.21, .39, .81):
            count = rng.poisson(1.6 * rate * len(t) / RATE / 4)
            idx = rng.integers(len(t), size=count)
            idx = idx[rng.uniform(0, 1.6, count) < wind[idx]]
            taps = np.zeros_like(t)
            mass = np.clip(rng.lognormal(-.28, .55, len(idx)), .1, 2.7)
            np.add.at(taps, idx, mass * wind[idx] ** .36)
            ir = band(rng, u, lo, hi) * np.exp(-u / rng.uniform(.0007, .002))
            for f in np.geomspace(lo * .6, hi * .7, 16):
                f *= rng.uniform(.87, 1.13)
                decay = rng.uniform(.004, .011) * (lo / f) ** .45
                ir += .18 * np.sin(2 * np.pi * f * u) * np.exp(-u / decay)
            ir *= ramp(u / .00021) * ramp((u[-1] - u) / .006)
            ir *= level * math.sqrt(RATE / rate) / np.linalg.norm(ir)
            hits = signal.oaconvolve(taps, ir)[:len(t)]
            place(mix, hits, 0, pan)
    mix[:] = .29 * np.tanh(mix / .29)


def wipe(mix, rng, start):
    # Quiet motor under the moving ridge of water and the rubber lip.
    t = timeline(1.48)
    phase = 2 * np.pi * np.cumsum(86 + 2 * drift(rng, t, 14), dtype=np.float64) / RATE
    motor = .008 * np.sin(phase) + .005 * np.sin(phase * 6) + .007 * band(rng, t, 80, 310)
    place(mix, motor * ramp(t / .1) * ramp((1.48 - t) / .11), start, 0)
    for offset, duration, direction in [(0, .66, 1), (.76, .72, -1)]:
        t = timeline(duration)
        phase = np.pi * t / duration
        speed = np.maximum(np.sin(phase), 0)
        drag = .047 * band(rng, t, 98, 295) + .034 * band(rng, t, 262, 571)
        spray = .037 * band(rng, t, 510, 1680) + .016 * band(rng, t, 1900, 4700)
        x = drag * np.sqrt(speed) + spray * speed ** 1.6 * (1 if direction > 0 else .62)
        x *= (1 + .11 * drift(rng, t, 18)) * ramp(t / .025) * ramp((duration - t) / .032)
        place(mix, x, start + offset, direction * .38 * np.cos(phase))
    for offset, pan, gain in [(0, .22, .06), (.71, -.34, .11), (1.48, .23, .13)]:
        t = timeline(.21)
        x = band(rng, t, 76, 225) * np.exp(-t / .038)
        x += .69 * band(rng, t, 245, 1320) * np.exp(-t / .011)
        place(mix, gain * x * ramp(t / .002), start + offset, pan)


def thunder(mix, rng, arrival, metres):
    # Front, reflected transients and diffuse low roll. The brighter
    # components diminish with distance. No gain change before arrival.
    gain = .105 / math.sqrt(.5 + metres / 1000)
    for lag, scale, decay, pan in [(0, 1, .33, -.23), (.103, .81, .49, -.15),
                                   (.38, .66, .61, .07), (.96, .43, .79, .17),
                                   (1.64, .31, .95, -.32)]:
        if arrival + lag >= len(mix) / RATE:
            break
        t = timeline(6 * decay)
        x = band(rng, t, 31, 97) + .64 * band(rng, t, 88, 266)
        crack = band(rng, t, 270, 760) + .52 * band(rng, t, 790, 2400)
        x += crack * np.exp(-4 * t / decay - 2 * lag - metres / 1250)
        x *= ramp(t / (.003 + .022 * lag)) * np.exp(-t / decay) * ramp((t[-1] - t) / .08)
        place(mix, x * gain * scale, arrival + lag, pan)
    t = timeline(7)
    for pan in (-.76, .75):
        roll = band(rng, t, 29, 126) + .34 * band(rng, t, 122, 335)
        roll *= (1 + .21 * drift(rng, t, 3)) * np.exp(-t / 2.4)
        place(mix, roll * gain * .54 * ramp(t / .49) * ramp((7 - t) / .83), arrival, pan)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("output", type=Path, help="new .wav path, 48 kHz stereo PCM16")
    parser.add_argument("--seconds", type=float, default=6, help="1 to 60 seconds (default 6)")
    parser.add_argument("--wipe", type=float, help="start of one wipe cycle, in seconds")
    parser.add_argument("--flash", type=float, help="lightning time in seconds")
    parser.add_argument("--distance", type=float, default=500, help="distance to lightning in metres (default 500)")
    parser.add_argument("--seed", type=int, default=42, help="nonnegative integer (default 42)")
    args = parser.parse_args()
    if not 1 <= args.seconds <= 60:
        parser.error("--seconds must be between 1 and 60")
    for key in ("wipe", "flash"):
        at = getattr(args, key)
        if at is not None and not 0 <= at < args.seconds:
            parser.error(f"--{key} must be in [0, seconds)")
    if not math.isfinite(args.distance) or args.distance <= 0:
        parser.error("--distance must be finite and positive")
    if args.seed < 0:
        parser.error("--seed must be nonnegative")
    if args.output.suffix.lower() != ".wav" or args.output.exists() or args.output.is_symlink():
        parser.error("choose a new .wav path")

    # Separate streams keep the rain unchanged when a cue is enabled.
    wet, motor, storm = [np.random.default_rng(s) for s in np.random.SeedSequence(args.seed).spawn(3)]
    mix = np.zeros((round(args.seconds * RATE), 2), dtype=np.float32)
    rain(mix, wet)
    if args.wipe is not None:
        wipe(mix, motor, args.wipe)
    if args.flash is not None:
        arrival = args.flash + args.distance / 343
        if arrival < args.seconds:
            thunder(mix, storm, arrival, args.distance)
    fade = ramp(timeline(.04) / .04)[:, None]
    mix[:len(fade)] *= fade
    mix[-len(fade):] *= fade[::-1]
    pcm = np.rint(.80 * 32767 * np.tanh(mix / .80)).astype("<i2")
    try:
        with args.output.open("xb") as handle, wave.open(handle, "wb") as out:
            out.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
            out.writeframes(pcm.tobytes())
    except OSError as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
