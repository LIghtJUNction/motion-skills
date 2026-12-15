"""Dry electric keys, picked strings and a handpan. All times in seconds."""

import numpy as np
from scipy.signal import butter, sosfilt


def render(name, hz, gate, velocity, sr, rng):
    """Return mono samples, including damping after key-up. Use a seeded Generator."""
    v, pick = float(velocity), rng.uniform(-1., 1.)
    release = {"tine": .052, "mute": .014, "velvet": .032, "bronze": .24}[name]
    t = np.arange(round((gate + 6 * release) * sr)) / sr
    if not v:
        return np.zeros_like(t)

    # Short, band-limited bursts of contact noise, independent of pitch.
    def contact(lo, hi, decay, level, start=0.):
        i = round(start * sr)
        u = t[:min(len(t) - i, round(8 * sr * decay))]
        bp = butter(2, [lo, hi], btype="bandpass", fs=sr, output="sos")
        z = sosfilt(bp, rng.standard_normal(len(u))) * np.sqrt(.5 * sr / (hi - lo))
        y[i:i + len(u)] += level * z * (1 - np.exp(-u / .0007)) * np.exp(-u / decay)

    # Integrate the initial tuning transient so the phase settles smoothly.
    def bend(amount, time):
        return hz * (t - amount * time * np.expm1(-t / time))

    def partial(ratio, gain, decay, phase=0., attack=.001):
        if ratio * hz < .46 * sr:
            env = np.exp(-t / decay) * (-np.expm1(-t / attack))
            y[:] += gain * env * np.sin((2 * np.pi * ratio) * cycles + phase)

    y = np.zeros_like(t)
    if name == "tine":
        # Magnet offset accentuates the octave. Flexural modes give a harder
        # strike its short, glassy edge before the long almost-sine tail.
        cycles = bend(.003 * v, .019)
        life = 2.05 * (261.63 / hz) ** .28
        partial(1., .59, life, attack=.003)
        partial(1 + .55 / hz, .071, life * .56, .35, .012)
        partial(2., .065 + .17 * v, life * .43, .55)
        partial(3., -.13 * v ** 2, life * .22, .32)
        partial(4., -.057 * v ** 3, .105, .91)
        partial(6.26 + .04 * pick, .022 + .105 * v ** 2, .09, .18)
        partial(16.8, .039 * v, .026)
        contact(640, 3450, .009, .031 * v)
        contact(125, 720, .014, .014, gate)
        y *= .79
    elif name in ("mute", "velvet"):
        bass = name == "velvet"
        if bass:
            # The finger settles into pitch, then rolls against the board.
            cycles = bend(-.012 - .007 * pick, .032)
            cycles += .000115 * hz * (1 - np.exp(-t / .28)) ** 3 * np.sin(
                2 * np.pi * (4.8 + .3 * pick) * t)
            pluck, pickup, life = .238 + .031 * pick, .295, 1.65
        else:
            cycles = bend(.009 + .01 * v, .015)
            pluck, pickup, life = .19 + .034 * pick, .127, .092 + .036 * v

        # Nodes of the pluck and pickup cut different partials. Higher modes
        # damp faster and stretch slightly with string stiffness.
        life *= ((98 if bass else 330) / hz) ** .21
        for k in range(1, 23):
            if k * hz >= .46 * sr:
                break
            nodes = np.sin(np.pi * pluck * k) * np.sin(np.pi * pickup * k)
            gain = nodes * (1.08 if bass else 1.48) / k ** (1.64 if bass else 1.40)
            gain *= np.exp(-(k - 1) * (.12 * (1 - v) + hz / (4200 if bass else 8500)))
            ratio = k * np.sqrt(1 + (.000035 if bass else .00007) * (k*k - 1))
            partial(ratio, gain, life / (1 + .32 * (k - 1)), .11 * k * pick,
                    .006 if bass else .00085)
            if bass and 3 <= k <= 10:
                # A slow, nasal growl builds after the initial finger stroke.
                bloom = np.exp(-.5 * ((hz * k - 730) / 460) ** 2)
                partial(k, .085 * v * bloom, .33, .45 * k, .055)
        if bass:
            contact(460, 2150, .017, .029 * v)
            contact(170, 950, .012, .012, gate)
            y *= .85
        else:
            contact(1720, 7800, .006, .103 * v)
            contact(480, 1550, .014, .055)
            contact(980, 4200, .005, .021 * np.exp(-gate / .32), gate)
            y *= .82
    else:
        # Opposite sides of the steel tone field ring a little apart.
        cycles = bend(.004 * v, .026)
        life = .79 * (220 / hz) ** .32
        for ratio, gain, decay, split in [(1., .52, 1., .77), (2., .24, .72, 1.45),
                                          (2.998, .22, .58, 2.58)]:
            amp = gain if ratio == 1 else gain * (.5 + .5 * v + pick * .19)
            partial(ratio, .77 * amp, life * decay, .25 * ratio, .003)
            partial(ratio + split / hz, .23 * amp, life * decay, -.35, .006)
        partial(4.31, .097 * v, .081)
        partial(5.86, .06 * v, .036)
        partial(87. / hz, .069, .102, .2, .005)
        contact(260, 1350, .012, .07)
        contact(1410, 6800, .006, .034 * v)
        y *= .94

    y *= np.exp(-np.maximum(t - gate, 0.) / release)
    y *= np.clip((t[-1] - t) / .018, 0., 1.)
    return v ** 1.26 * y
