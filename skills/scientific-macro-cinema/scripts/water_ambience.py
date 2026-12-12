#!/usr/bin/env python3
"""Synthesize a continuous stereo water bed. Usage: water_ambience.py SECONDS OUTPUT.wav"""
import argparse
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

RATE = 48000


def render(seconds, seed=8472):
    rng = np.random.default_rng(seed)
    n = round(seconds * RATE)
    mix = np.zeros((n, 2))
    time = np.arange(n) / RATE

    def wash(length, low, high):
        """Band-limit a fresh source, dropping its filter startup transient."""
        filt = butter(2, (low, high), btype="bandpass", fs=RATE, output="sos")
        y = sosfilt(filt, rng.normal(size=length + 2400))[2400:]
        return y / max(y.std(), 1e-8)

    def drift(t, period):
        # Four incommensurable components retain motion below wave scale.
        return sum(np.sin(2*np.pi * t * rng.uniform(.55, 1.65) / period
                          + rng.uniform(0, 2*np.pi)) for _ in range(4)) * .25

    def place(at, samples, pan):
        # Small interaural lag plus equal-power panning.
        for ch, ear in enumerate((-1, 1)):
            start = round(RATE * (at + max(0, -ear * pan) * .00046))
            a, b = max(0, start), min(start + len(samples), n)
            if b > a:
                mix[a:b, ch] += np.sqrt(.5 + .42 * pan * ear) * samples[a-start:b-start]

    # Broad, spatially diffuse swell persists across camera cuts.
    tide = .90 + .62 * drift(time, 5.3)
    for low, high, level, width in [(42, 155, .058, .19), (130, 480, .075, .44),
                                     (425, 1850, .043, .63), (1600, 6900, .018, .72),
                                     (6500, 13500, .005, .75)]:
        shared = wash(n, low, high) * np.sqrt(1 - width**2)
        env = level * tide * (1 + .58 * drift(time, 2.8) + .15 * drift(time, .23))
        for ch in range(2):
            mix[:, ch] += env * (shared + width * wash(n, low, high))

    # Each small wave catches, folds, then drains into a scattering of bubbles.
    at = -1.2
    while at < seconds:
        at += rng.uniform(.54, 1.52)
        width = rng.uniform(.39, .93)
        pan = rng.uniform(-.84, .84)
        strength = rng.uniform(.36, .9)
        shallow = np.exp(-((at / seconds - .5) / .18)**4)
        for low, high, level, delay in [(66, 276, .57, -.12), (255, 950, .45, -.04),
                                         (800, 3200, .24, .035), (2400, 11000, .15, .11)]:
            t = np.arange(round(width*2.8*RATE)) / RATE
            x = t / width
            env = (1 - np.exp(-8*x))**2 * np.exp(-2.7*x)
            flutter = 1 + .71 * drift(t, .17) + .38 * drift(t, .042)
            y = wash(len(t), low, high) * env * flutter
            place(at + delay, y * level * strength, pan + rng.uniform(-.09, .09))

        for _ in range(rng.integers(4, 10)):
            lag = min(rng.exponential(.31), 1.25)
            start = at + width * (.17 + lag)
            side = np.clip(pan + rng.normal(0, .24), -.93, .93)
            gain = strength * rng.uniform(.35, 1) * np.exp(-lag) * (.88 + shallow*.37)
            decay = rng.uniform(.026, .10)
            t = np.arange(round(decay * 6 * RATE)) / RATE
            slap = wash(len(t), rng.uniform(110, 430), rng.uniform(1100, 4500))
            env = (1 - np.exp(-t/.003))**2 * np.exp(-t/decay)
            place(start, .27 * gain * env * slap, side)

            # Overlapping low-Q cavity resonances. Smaller bubbles arrive later.
            for _ in range(rng.integers(28, 76)):
                off = rng.exponential(decay * .9)
                f = np.clip(rng.lognormal(6.87 + min(1.1, off/decay*.47), .8), 225, 9300)
                tau = rng.uniform(1.9, 5.9) / f
                tb = np.arange(round(tau * 7 * RATE)) / RATE
                pulse = np.sin(2*np.pi * f * tb) * np.exp(-tb/tau)
                volume = gain * rng.uniform(.13, .63) * np.exp(-off / (3*decay))
                place(start + off, pulse * volume, side)

    fade = np.clip(np.minimum(time / .30, (seconds - time) / .86), 0, 1)
    mix *= (np.sin(fade*np.pi*.5)**2)[:, None]
    mix *= .068 / max(np.sqrt(np.mean(mix**2)), 1e-9)
    return np.round(32767 * .86 * np.tanh(mix / .86)).astype(np.int16)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("seconds", type=float)
    parser.add_argument("output")
    parser.add_argument("--seed", type=int, default=8472)
    args = parser.parse_args()
    if not np.isfinite(args.seconds) or args.seconds < .1:
        parser.error("Use a finite duration of at least 0.1 seconds.")
    wavfile.write(args.output, RATE, render(args.seconds, args.seed))
