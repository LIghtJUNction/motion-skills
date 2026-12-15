"""Six imaginary mechanisms. Keep pitch anchored while their shapes move."""

import numpy as np
from scipy.signal import butter, sosfilt

TAU = 2 * np.pi


def render(name, hz, gate, velocity, sr, rng):
    """Synthesize one pressure gesture plus its release, in mono."""
    v = velocity
    tail = dict(undertow=1.02, vesper=.44, moth=.5, orbit=.84, cloud=1.23, fold=.31)
    t = np.arange(round((gate + tail[name]) * sr)) / sr
    if not v:
        return np.zeros_like(t)
    off = np.maximum(0, t - gate)
    x = TAU * hz * t
    y = np.zeros_like(t)

    def rise(time):
        return -np.expm1(-t / time)

    def breath(low, high):
        sos = butter(2, (low, high), btype='bandpass', fs=sr, output='sos')
        return sosfilt(sos, rng.standard_normal(t.size)) * np.sqrt(.5 * sr / (high - low))

    if name == 'undertow':
        # Each string starts out split. Bow pressure peaks at key-up,
        # where the strands lock onto the same period and stop together.
        sweep = np.exp(-np.abs(t - gate) / min(.43, gate * .68))
        wave = np.sin(TAU * (.88 * t + rng.random()))
        y += .4 * np.sin(x) + .11 * np.sin(x * 2 + .7 * wave)
        for k in range(1, 10):
            if k * hz >= sr * .435:
                break
            drift = (1. - sweep) * (3.3 * k ** .63 + .62 * wave)
            y += (.39 / k ** 1.28 * np.cos(drift) * np.sin(k * x + .33 * k)
                  * (.16 + sweep * (.5 + .65 * v)))
        y += .026 * breath(920, 3800) * sweep
        y *= .78 * rise(min(.075, gate * .33)) * (.38 + .62 * sweep) * np.exp(-off / .19)
    elif name == 'vesper':
        # The two mouths open in opposite directions. The lower mouth
        # articulates a rounded vowel, the upper one narrows on release.
        jaw = rise(.084) * np.exp(-off / .05) * (.78 + .18 * np.sin(TAU * 1.19 * t))
        formant = 325 + (400 + 225 * v) * jaw
        pressure = .66 + .34 * jaw
        p = x - TAU * hz * .0038 * rise(.055) + .13 * np.sin(TAU * 4.7 * t)
        for k in range(1, min(31, int(.45 * sr / hz) + 1)):
            lower = np.exp(-.5 * ((k * hz - formant) / 146) ** 2)
            upper = np.exp(-.5 * ((k * hz - 2140 + 920 * jaw) / 205) ** 2)
            gain = (.47 / k ** 1.7 + (.43 * lower + .23 * upper) / np.sqrt(k))
            y += gain * np.sin(k * p + .75 * np.sin(.5 * p) * v)
        y += .035 * breath(340, 1450) * (1 - .65 * jaw)
        y = .74 * np.tanh(1.38 * y) * pressure * rise(.023) * np.exp(-off / .077)
    elif name == 'moth':
        # Two serrated wings scrape the same hollow bridge. Individual
        # teeth slow down, widen and become a continuous pitched rustle.
        y += .41 * np.sin(x) * rise(.004) * np.exp(-t / .67)
        dust = breath(1300, 6300)
        pos = 0.
        while pos < gate + .19:
            speed = 1 + 2.5 * np.exp(-pos / .21)
            width = .135 / speed
            a = round(pos * sr)
            b = min(t.size, a + round(width * sr))
            u = t[:b - a] / width
            phase = x[a:b] + rng.uniform(-.24, .24)
            comb = .21 * np.sin(phase) + .29 * np.sin(phase * 2 - .6 * u)
            if hz * 5 < .44 * sr:
                comb += .16 * v * np.sin(phase * 5 + 2.2 * u)
            window = np.sin(np.pi * u) ** 2
            y[a:b] += window * (comb + .107 * v * dust[a:b]) * rng.uniform(.55, .96)
            pos += width * rng.uniform(.49, .84)
        y *= .84 * np.exp(-off / .073)
    elif name == 'orbit':
        # Impact stretches one skin down, the back skin up. Both settle
        # on a single note. The cavity keeps singing an octave below it.
        front = x + TAU * hz * (.009 + .013 * v) * rise(.028)
        back = x - TAU * hz * .029 * rise(.119)
        y += .57 * np.sin(front) * np.exp(-t / .42)
        y += .22 * np.sin(2 * front + .42 * np.sin(front)) * np.exp(-t / .135)
        y += .36 * np.sin(back) * rise(.071) * np.exp(-t / .88)
        y += .33 * np.sin(.5 * back) * rise(.023) * np.exp(-t / .77)
        y += .17 * breath(90, 1150) * np.exp(-t / .012)
        y = .83 * np.tanh(1.22 * y) * rise(.0011) * np.exp(-off / .144)
    elif name == 'cloud':
        # A lung disperses into small pipes. Each grain has its own
        # starting phase and pressure. Particles drift wider after key-up.
        y += (.34 * np.sin(x) + .14 * np.sin(2 * x)) * np.exp(-off / .11)
        y += .044 * breath(630, 3600) * np.exp(-off / .18)
        for i in range(round((gate + .86) * 88)):
            start = i / 88 + rng.uniform(-.07, .07)
            length = rng.uniform(.094, .32)
            a, b = max(0, round(start * sr)), min(t.size, round((start + length) * sr))
            u = (t[a:b] - start) / length
            k = rng.choice((1, 2, 3, 4, 6), p=(.33, .24, .25, .12, .06))
            if k * hz > .42 * sr:
                continue
            spread = .004 + .032 * max(0., start - gate)
            phase = k * hz * length * u * (1 + spread * rng.normal())
            grain = np.sin(TAU * (phase + rng.random())) * np.sin(np.pi * u) ** 2
            y[a:b] += grain * (.14 + .06 * v) / np.sqrt(k)
        y = .87 * np.tanh(1.17 * y) * rise(min(.11, gate * .5)) * np.exp(-off / .32)
    elif name == 'fold':
        # A faceted wheel folds a saw-like spectrum around a moving notch.
        # The wheel coasts into reverse as the player relaxes the key.
        turn = TAU * (1.06 * t + .47 * rise(.14) - 2.9 * off)
        y += .36 * np.sin(x)
        for k in range(2, min(23, int(.44 * sr / hz) + 1)):
            ridge = np.sin(.42 * k + turn + np.log(k) * 1.75)
            y += (.56 + .28 * v) / k ** 1.02 * ridge * np.sin(k * x + .67 * k)
        y *= .76 * rise(.009) * (.68 + .32 * np.exp(-t / .24)) * np.exp(-off / .049)

    y *= np.clip((t[-1] - t) / .051, 0., 1.)
    return v ** 1.18 * y
