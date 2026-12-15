"""Dry, mono acoustic models. Pitch is in Hz, gate in seconds, velocity in [0, 1]."""

import numpy as np
from scipy.signal import butter, sosfilt

_TAU = 2 * np.pi


def _air(t, rng, low, high):
    """Band-limited excitation with comparable energy at different sample rates."""
    sr = 1 / t[1]
    filt = butter(2, (low, high), btype="bandpass", fs=sr, output="sos")
    noise = sosfilt(filt, rng.standard_normal(t.size))
    return noise / np.sqrt(np.mean(noise * noise) + 1e-15)


def _body(f, peaks):
    return 0.56 + sum(gain / (1 + ((f - fc) / width) ** 2)
                      for fc, width, gain in peaks)


def _strings(f, t, v, rng, piano):
    # A hammer excites stiff, slightly detuned strings. A pluck has a moving
    # spectral null at multiples of the inverse fractional contact position.
    if piano:
        pos = rng.uniform(.111, .132)
        stiffness = .00019 * ((f / 290) ** 1.65 + (88 / f) ** 2)
        rate, roll, attack = .34, .83 - .42 * v, .0038 - .002 * v
        body = [(185, 43, .49), (460, 180, .36), (1020, 260, .25)]
        strings = 1 + int(f >= 70) + int(f >= 150)
        spread = min(f, 540) * rng.uniform(.00065, .00112)
    else:
        pos = rng.uniform(.204, .273)
        stiffness = .000032
        rate, roll, attack = 1.32, .45 - .49 * v, .0018 - .0012 * v
        body = [(102, 18, .68), (204, 34, .91), (413, 71, .54), (1150, 280, .45)]
        strings = 1
    rate *= (f / 260) ** .45
    bend = (.002 if piano else .009) * v
    phase = _TAU * f * (t + bend * .038 * (1 - np.exp(-t / .038)))
    x = np.zeros_like(t)
    for h in range(1, 33):
        ratio = h * np.sqrt(1 + stiffness * (h * h - 1))
        freq = ratio * f
        if freq > min(11000, .44 / t[1]):
            break
        amp = np.sin(np.pi * pos * h) / (np.sin(np.pi * pos) * h ** (1 + roll))
        amp *= _body(freq, body) * np.exp(-(freq - f) / (1250 + 3650 * v))
        decay = rate + (.097 if piano else .27) * (h - 1) ** 1.24
        end = min(t.size, int(10 / (decay * t[1])) + 1)
        time = t[:end]
        p = phase[:end] * ratio + rng.normal(0, .09 if piano else .26)
        wave = np.sin(p) if piano else np.cos(p)
        if strings > 1:
            beat = _TAU * h * spread * time
            wave += .46 * np.sin(p + beat + .11)
            if strings == 3:
                wave += .31 * np.sin(p - .86 * beat - .09)
            wave /= 1.46 if strings == 2 else 1.77
        x[:end] += amp * wave * np.exp(-decay * time)
    if piano:
        x *= .73 + .27 * np.exp(-t / .23)
        x += .069 * _air(t, rng, 72, 440) * np.exp(-t / .027)
        x += (.012 + .026 * v) * _air(t, rng, 680, 2850) * np.exp(-t / .011)
    else:
        for mode in (102, 204, 413):
            x += .068 * np.sin(_TAU * mode * t) * np.exp(-t / .034)
        x += (.048 + .068 * v) * _air(t, rng, 1120, 6250) * np.exp(-t / .013)
    return x * (1 - np.exp(-t / attack))


def _bar(f, t, v, rng):
    # Bar flexion and a sympathetic air column. Upper modes die away first.
    life = .46 * (220 / f) ** .61
    x = np.sin(_TAU * f * t) * np.exp(-t / life)
    x += .29 * np.sin(_TAU * f * 1.003 * t - .86) * np.exp(-t / (1.4 * life))
    for ratio, gain, decay in ((3.994, .46, .145), (9.98, .31, .046),
                               (16.7, .16, .02), (23.3, .10, .013)):
        mode = f * ratio * rng.uniform(.997, 1.003)
        if mode < .44 / t[1]:
            amp = gain * (.19 + v ** 1.7) * np.exp(-mode / 8400)
            x += amp * np.sin(_TAU * mode * t) * np.exp(-t / min(decay, life * .56))
    x += (.052 + .081 * v) * _air(t, rng, 430, 3530) * np.exp(-t / .006)
    return x * (1 - np.exp(-t / (.003 - .0023 * v)))


def _sustain(name, f, t, v, rng):
    attack, scoop, depth, count = {
        "bamboo": (.025, -28, 12, 8),
        "reed": (.015, 12, 3.3, 25),
        "cello": (.041, -15, 21, 44),
    }[name]
    attack *= (1.27 - .61 * v) * rng.uniform(.93, 1.08)
    onset = 1 - np.exp(-t / attack)
    grid = np.arange(0, t[-1] + .073, .073)
    drift = np.interp(t, grid, rng.normal(size=grid.size))
    vib = np.sin(_TAU * (t * rng.uniform(4.88, 5.91) + .037 * drift) + rng.uniform(0, _TAU))
    bloom = 1 - np.exp(-np.maximum(t - .075, 0) / .19)
    cents = scoop * np.exp(-t / .042) + depth * bloom * vib + 2.1 * drift
    phase = _TAU * f * t[1] * np.cumsum(np.exp2(cents / 1200))
    x = np.zeros_like(t)
    for h in range(1, count + 1):
        freq = f * h
        if freq > min(.43 / t[1], 10800):
            break
        if name == "bamboo":
            gain = (1, .1 + .37 * v, .18 * v, .085, .048, .032, .019, .01)[h - 1]
        elif name == "reed":
            # A closed bore favours odd harmonics, especially at low pitches.
            gain = (1 if h % 2 else .076 + .23 * v + min(.21, f / 2450)) / h ** .78
            gain *= _body(freq, [(580, 240, .54), (1540, 380, .55)])
        else:
            gain = _body(freq, [(110, 33, .68), (274, 65, .83), (514, 91, .67),
                                (832, 160, .58), (2350, 540, .92)]) / h ** .71
            gain *= .79 + .21 * np.cos(h * .55)
        gain *= np.exp(-(freq - f) / (1160 + 3900 * v)) * rng.uniform(.93, 1.07)
        wave = np.sin(h * phase + rng.normal(0, .44))
        if h > 1:
            wave *= onset * (1 + .089 * np.sin(15 * t + h) + .1 * vib * bloom)
        x += gain * wave
    if name == "bamboo":
        hiss = _air(t, rng, 1160, 5750)
        x += (.033 + .081 * np.exp(-t / .062)) * (1 + .18 * vib) * hiss
        x += .046 * _air(t, rng, .83 * f, 1.21 * f)
        x *= 1 + .061 * vib * bloom
    elif name == "reed":
        x += .017 * _air(t, rng, 970, 3600)
        x += .087 * _air(t, rng, 140, 720) * np.exp(-t / .019)
    else:
        rasp = _air(t, rng, 790, 6300) * (.88 + .27 * np.cos(phase))
        x += (.034 + .14 * np.exp(-t / .041)) * rasp
        x += .036 * _air(t, rng, 128, 890)
    return x * onset * (1 + .032 * drift)


def render(name, hz, gate, velocity, sr, rng):
    """Render one note using the caller's numpy.random.Generator."""
    release = {"felt": .109, "cedar": .069, "rosewood": .19,
               "cello": .084, "bamboo": .047, "reed": .033}[name]
    t = np.arange(round(sr * (gate + 6 * release))) / sr
    if name in ("felt", "cedar"):
        x = _strings(hz, t, velocity, rng, name == "felt")
    elif name == "rosewood":
        x = _bar(hz, t, velocity, rng)
    else:
        x = _sustain(name, hz, t, velocity, rng)
    x *= np.exp(-(np.maximum(t - gate, 0) / release) ** 1.26)
    x *= np.minimum((t[-1] - t) / .01, 1)
    return x * (.78 * velocity ** .9 / max(np.max(np.abs(x)), 1e-12))
