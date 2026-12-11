"""Original 24-second stereo cue for the flight of the manta.

Run with Python 3.10+, NumPy and SciPy. Pass a WAV path and the renderer's
contact table. All instruments, water sounds and room responses are synthesized here.
"""
import os

for variable in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[variable] = "1"

import argparse
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
LENGTH = 24
BEAT = 0.625
TAU = 2 * np.pi


def timeline(length):
    return np.arange(round(length * SR), dtype=np.float64) / SR


def pitch(note):
    return 440 * 2 ** ((note - 69) / 12)


def ease(x):
    u = np.clip(x, 0, 1)
    return u * u * (3 - 2 * u)


def band(x, low, high):
    filt = signal.butter(2, [low, high], btype="bandpass", output="sos", fs=SR)
    return signal.sosfilt(filt, x)


def phase(frequency):
    return np.cumsum(frequency) * (TAU / SR)


class Score:
    def __init__(self):
        self.rng = np.random.default_rng(1938)
        self.mix = np.zeros((2, LENGTH * SR))
        self.send = np.zeros_like(self.mix)

    def noise(self, t, low, high):
        x = band(self.rng.standard_normal(t.size), low, high)
        return x / (np.std(x) + 1e-8)

    def drift(self, t, rate):
        """Smooth random variations in amplitude, vibrato or air pressure."""
        x = np.arange(int(t[-1] * rate) + 2)
        return np.interp(t * rate, x, self.rng.uniform(-1, 1, len(x)))

    def place(self, start, x, pan=0.0, wet=0.36):
        """Equal-power pan in [-1, 1]. Clip only at the time boundaries."""
        offset = round(start * SR)
        lo, hi = max(0, -offset), min(x.size, self.mix.shape[1] - offset)
        if lo >= hi:
            return
        dest = slice(offset + lo, offset + hi)
        angle = np.pi * 0.25 * (1 + pan)
        for side, gain in enumerate((np.cos(angle), np.sin(angle))):
            part = (gain * x)[lo:hi]
            self.mix[side, dest] += part
            self.send[side, dest] += wet * part

    def strings(self, start, duration, note, level, pan, bright):
        """A section of bowed strings with individual tuning and bow speed."""
        t = timeline(duration + 1.52)
        f = pitch(note)
        for player in (-1, 0, 1):
            bow = self.drift(t, 7)
            freq = f * (1 + 0.0023 * player + 0.0012 * self.drift(t, 2.3))
            vibrato = np.sin(TAU * self.rng.uniform(4.7, 5.3) * t + player)
            p = phase(freq * (1 + 0.0027 * vibrato * ease(t / 0.75)))
            x = np.zeros_like(t)
            # The body has broad resonances. High partials rise with pressure.
            for k, gain in enumerate((1, 0.50, 0.43, 0.22, 0.18, 0.12, 0.1, 0.065), 1):
                formant = 1 + 0.6 * np.exp(-((k * f - 760) / 260) ** 2)
                gain *= formant * np.exp(-((k * f) / (1250 + 1050 * bright)) ** 2)
                x += gain * np.sin(k * p + self.rng.uniform(-np.pi, np.pi))
            sw = ease(t / self.rng.uniform(0.63, 1.08)) * ease((t[-1] - t) / 1.21)
            x += 0.026 * self.noise(t, 820, 5000)
            x *= sw * (1 + 0.13 * bow + 0.21 * self.drift(t, 1.25))
            self.place(start - 0.58 + player * 0.045, x * level / 2.36,
                       pan + player * 0.34, 0.58)

    def bass(self, start, duration, note, level):
        t = timeline(duration + 0.66)
        f = pitch(note)
        p = phase(f * (1 + 0.027 * np.exp(-17 * t) + 0.0018 * self.drift(t, 2)))
        x = np.sin(p) + 0.61 * np.sin(2 * p - 0.1) + 0.23 * np.sin(3 * p + 0.4)
        x += 0.13 * np.sin(4 * p - 1.3) + 0.085 * np.sin(5 * p - 0.8)
        x *= ease(t / 0.34) * ease((t[-1] - t) / 0.77) * (1 + self.drift(t, 1) * 0.08)
        self.place(start - 0.19, x * level, wet=0.16)

    def harp(self, start, note, level, pan, length=1.0):
        """Damped, paired strings with slightly stretched upper partials."""
        f = pitch(note)
        t = timeline(length * 3.5)
        x = np.zeros_like(t)
        for k, gain in enumerate((1, 0.51, 0.15, 0.098, 0.040, 0.037, 0.015), 1):
            if k * f > 7200:
                break
            p = TAU * f * k * (1 + 0.00013 * k * k) * t
            p += 0.05 * k * (1 - np.exp(-50 * t))
            x += gain * (np.sin(p) + 0.65 * np.sin(1.0019 * p + 0.22)) * np.exp(
                -t * (1.33 + k * 0.53) / length
            )
        x += 0.16 * self.noise(t, 350, 1900) * np.exp(-85 * t)
        x *= ease(t / 0.009) * ease((t[-1] - t) / 0.14)
        self.place(start, 0.69 * level * x, pan, 0.76)

    def impact(self, start, level):
        t = timeline(2.2)
        p = phase(37 + 49 * np.exp(-12 * t))
        x = np.sin(p) + 0.32 * np.sin(2 * p) + self.noise(t, 56, 225) * 0.36
        x *= ease(t / 0.029) * ease((t[-1] - t) / 0.4) * np.exp(-2.35 * t)
        self.place(start, level * x, 0, 0.32)

    def gust(self, center, width, level, direction):
        """A travelling rush of air with the low band arriving last."""
        t = timeline(5 * width)
        for delay, low, high, gain in (
            (-0.22, 1200, 5500, 0.21),
            (-0.09, 310, 1380, 0.44),
            (0.14, 70, 345, 1.0),
        ):
            u = (t / width - 2.5 - delay)
            x = self.noise(t, low, high) * np.exp(-1.65 * u * u)
            self.place(center - width * 2.5, level * gain * x,
                       direction * 0.84 * np.tanh(1.45 * u), 0.33)

    def sea(self):
        t = timeline(LENGTH)
        for side in (-1, 1):
            for low, high, gain in ((78, 360, 0.022), (320, 1140, 0.010),
                                    (1350, 5200, 0.0048), (4500, 9100, 0.0028)):
                swell = 0.78 + 0.25 * np.cos(1.8 * t + side) + self.drift(t, 1.3) * 0.18
                swell *= 1.26 - ease((t - 3) / 3) * 0.69 + 0.34 * ease((t - 18) / 2)
                self.place(0, gain * swell * self.noise(t, low, high), side * 0.87, 0.13)
        # Small air bubbles at the waterline ring higher as they contract.
        t = timeline(0.12)
        for at, span, count in ((0.07, 4.4, 165), (10.8, 1.8, 45), (19.8, 3.7, 68)):
            for _ in range(count):
                f = 2 ** self.rng.uniform(8.4, 12)
                p = TAU * f * t * (1 + self.rng.uniform(2, 6) * t)
                x = np.sin(p) * np.exp(-(46 + 0.059 * f) * t) * ease(t / 0.003)
                x *= self.rng.uniform(0.005, 0.028)
                self.place(at + self.rng.random() * span, x, self.rng.uniform(-1, 1), 0.56)
        for gust in [(4.91, 1.21, 0.103, -1), (8.1, 0.86, 0.043, 1),
                     (11.88, 1.13, 0.135, 1), (14.95, 0.86, 0.088, -1),
                     (16.45, 0.49, 0.035, 1), (17.1, 0.34, 0.025, 1),
                     (19.92, 1.3, 0.079, -1)]:
            self.gust(*gust)
        # A resonant call passes across the listener under the near wing.
        t = timeline(4.6)
        u = t - 2.16
        p = phase(112 - 18 * np.tanh(2.1 * u) + 1.7 * np.sin(5 * t))
        x = np.sin(p) + 0.31 * np.sin(2 * p) + 0.18 * np.sin(5 * p + 0.6)
        x *= 0.101 * np.exp(-0.93 * u * u) * ease(t / 0.4) * ease((t[-1] - t) / 0.4)
        self.place(9.67, x, 0.71 * np.tanh(1.4 * u), 0.67)

    def shimmer(self):
        # Brush a layer of air over the high strings when the wings open.
        t = timeline(3.7)
        for at, weight in ((4.73, 1.0), (14.72, 0.81), (19.65, 0.64)):
            for side in (-1, 1):
                x = self.noise(t, 3800, 12000)
                x += 0.57 * self.noise(t, 2700, 3450)
                x *= (1 + 0.27 * self.drift(t, 18)) * ease(t / 0.37)
                x *= np.exp(-1.34 * np.maximum(0, t - 0.38))
                self.place(at, weight * 0.012 * x, 0.92 * side, 0.43)
        # Successive wing tips brush past the microphone in a loose cluster.
        t = timeline(0.61)
        for _ in range(23):
            age = self.rng.random()
            at = 15.31 + 3.59 * age
            tone = self.rng.uniform(730, 1870)
            x = self.noise(t, tone, tone * 2.6)
            x += 0.42 * self.noise(t, 2800, 8800)
            x *= np.exp(-((t - 0.28) / self.rng.uniform(0.05, 0.145)) ** 2)
            x *= ease(t / 0.08) * ease((t[-1] - t) / 0.08)
            pan = -0.72 + 1.44 * age + self.rng.uniform(-0.23, 0.23)
            self.place(at, self.rng.uniform(0.003, 0.016) * x, pan, 0.41)

    def music(self):
        # Each harmony spans four beats. The last chord hangs in the air.
        chords = [
            (35, (50, 54, 57, 61), 0.48),
            (37, (49, 52, 57, 66), 0.67),
            (26, (45, 54, 64, 69), 1.00),
            (30, (49, 52, 57, 69), 0.78),
            (31, (47, 54, 62, 69), 0.50),
            (35, (50, 54, 57, 62), 0.49),
            (28, (47, 55, 62, 66), 0.90),
            (33, (45, 52, 59, 62), 0.83),
            (26, (45, 54, 59, 64), 0.66),
        ]
        for i, (root, chord, power) in enumerate(chords):
            start = i * 4 * BEAT
            duration = 3.4 if i == len(chords) - 1 else 4 * BEAT
            self.bass(start, duration, root, 0.205 * power)
            for j, note in enumerate(chord):
                if i == 7 and j == 3:
                    self.strings(start, 0.86, note, 0.052, 0.35, power)
                    self.strings(start + 1, 1.48, 61, 0.052, 0.35, power)
                else:
                    self.strings(start, duration, note, power * (0.105 - j * 0.013),
                                 (-0.26, 0.18, -0.47, 0.43)[j], power)
        # A felt harp traces a falling third, repeated from a higher register.
        melody = [
            (0.68, 69, 0.78), (1.46, 66, 0.58), (2.92, 64, 0.51),
            (4.06, 61, 0.66), (5.51, 64, 0.52), (6.05, 69, 0.80),
            (7.39, 71, 0.53), (8.03, 74, 1.0), (10.5, 69, 0.54),
            (11.04, 66, 0.45), (12.12, 73, 0.74), (14.86, 69, 0.47),
            (16.0, 71, 0.82), (17.4, 66, 0.49), (20.06, 62, 0.61),
            (21.45, 66, 0.49), (22.51, 69, 0.5), (23.52, 71, 0.61),
            (24.02, 76, 0.82), (25.47, 74, 0.60), (26.05, 71, 0.57),
            (28.02, 69, 0.72), (29.47, 64, 0.51), (30.08, 73, 0.55),
            (32.01, 74, 0.72), (33.46, 69, 0.47), (34.49, 66, 0.36),
            (35.53, 64, 0.30),
        ]
        for beat, note, velocity in melody:
            self.harp(beat * BEAT, note, velocity * 0.213, -0.15 + 0.18 * np.sin(beat), 1.35)
        for at, level in ((5, 0.43), (15, 0.29), (20, 0.18)):
            self.impact(at, level)
        # Cascades of harmonics float outward above the arches.
        for at, notes in ((3.8, [57, 64, 69, 76, 81]),
                          (6.4, [66, 69, 74, 78, 81, 86]),
                          (14.35, [54, 59, 66, 71, 74, 78]),
                          (16.28, [64, 67, 71, 76, 78, 83, 86]),
                          (18.93, [57, 64, 69, 73, 76, 81]),
                          (20.76, [62, 66, 69, 76, 81])):
            for j, note in enumerate(notes):
                self.harp(at + 0.116 * j + 0.011 * np.sin(j), note,
                          0.061 * 0.86 ** j, 0.65 * np.cos(0.7 * j), 0.68)

    def chamber(self):
        """Early lateral reflections open into a long, dark diffuse tail."""
        t = timeline(4.5)
        for side in range(2):
            impulse = np.zeros_like(t)
            for low, high, decay, level in (
                (145, 480, 4.4, 1.0), (450, 1900, 4.0, 1.0),
                (1900, 5200, 2.8, 0.75), (5200, 10000, 1.95, 0.50),
            ):
                tail = band(self.rng.standard_normal(t.size), low, high)
                impulse += tail * level * np.exp(-6.91 * t / decay)
            impulse *= ease((t - 0.028) / 0.114)
            impulse /= np.sqrt(np.sum(impulse ** 2))
            for ms, gain in ((31, 0.25), (57, -0.18), (89, 0.125), (168, 0.085)):
                impulse[round((ms + side * 7) * 0.001 * SR)] += gain
            source = 0.63 * self.send[side] + 0.37 * self.send[1 - side]
            tail = signal.oaconvolve(source, impulse)[:source.size]
            self.mix[side] += 0.72 * band(tail, 135, 9000)

    def contacts(self, table):
        # Spray begins on impact. Droplets return at different times and pitches.
        for at, pan in np.loadtxt(table, delimiter=",", ndmin=2):
            t = timeline(.67)
            spray = .034 * self.noise(t, 1800, 8100) + .055 * self.noise(t, 180, 880)
            spray *= ease(t / .015) * np.exp(-7.3 * t) * ease((.67 - t) / .07)
            self.place(at, spray, pan, .23)
            for _ in range(21):
                t = timeline(.097)
                f = self.rng.uniform(720, 3640) * (1.2 - .32 * np.exp(-68 * t))
                x = np.sin(phase(f)) * ease(t / .001) * np.exp(-68 * t)
                self.place(at + self.rng.uniform(.02, .57), .017 * x,
                           pan + self.rng.uniform(-.1, .1), .31)

    def render(self, path, contacts):
        self.sea()
        self.music()
        self.shimmer()
        self.contacts(contacts)
        self.chamber()
        t = timeline(LENGTH)
        self.mix *= ease(t / 0.19) * ease((LENGTH - t) / 2.46)
        mix = signal.sosfilt(signal.butter(2, 27, "highpass", fs=SR, output="sos"),
                             self.mix)
        # Leave air between the first reveal and the second group of arches.
        ride = 0.67 + 0.33 * ease((t - 1.8) / 3.1)
        ride -= 0.27 * ease((t - 8.4) / 2.27) * ease((15 - t) / 1.85)
        ride -= 0.18 * ease((t - 20.12) / 1.75)
        mix = np.tanh(mix * ride * 0.94)
        mix *= 0.81 / np.max(np.abs(mix))
        pcm = np.rint(mix * 32767).astype(np.int16)
        wavfile.write(path, SR, pcm.T)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("contacts", type=Path)
    args = parser.parse_args()
    Score().render(args.output, args.contacts)
