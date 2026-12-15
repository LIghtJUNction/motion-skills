"""Continuous pitch and pressure. Each phrase has one attack and one release."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.signal import butter, sosfilt

from . import SR


def phrase(voice, points, duration, seed=17, sr=SR):
    """Points are [absolute seconds, MIDI, pressure]. Glide into each new pitch."""
    if voice not in ('silk', 'haze', 'throat'):
        raise ValueError('Choose silk, haze or throat')
    a = np.asarray(points, dtype=float)
    if a.ndim != 2 or a.shape[1] != 3 or len(a) < 2 or not np.isfinite(a).all():
        raise ValueError('Supply at least two [seconds, MIDI, pressure] points')
    at, key, force = a.T
    if (type(duration) not in (int, float) or not .4 <= duration <= 60 or
            at[0] != 0 or at[-1] > duration or np.any(np.diff(at) < .05) or
            min(key) < 28 or max(key) > 88 or min(force) < 0 or max(force) > 1):
        raise ValueError('Start at zero, space points by 50 ms, use MIDI 28–88 and pressure 0–1')
    rng = np.random.default_rng(seed)
    t = np.arange(round(sr * duration)) / sr
    p = PchipInterpolator(at, force)(np.minimum(t, at[-1]))
    keyline = np.full_like(t, key[0])
    for i in range(1, len(at)):
        glide = min(.18 if voice != 'haze' else .32, .68 * (at[i] - at[i-1]))
        start = round((at[i] - glide) * sr)
        end = round(at[i] * sr)
        u = np.linspace(0, 1, end-start)
        keyline[start:end] = key[i-1] + (key[i]-key[i-1]) * u*u*(3-2*u)
        keyline[end:round(at[i+1]*sr) if i+1 < len(at) else None] = key[i]
    grid = np.arange(0, duration + .21, .2)
    drift = PchipInterpolator(grid, rng.normal(size=len(grid)))(t)
    tau = 2 * np.pi
    vibrato = np.sin(tau * (4.83*t + .036*drift)) * p**2
    hz = 440 * np.exp2((keyline + .028*drift + .18*vibrato - 69)/12)
    phase = tau / sr * np.cumsum(hz)
    hiss = sosfilt(butter(2, [680, 5300], fs=sr, btype='bandpass', output='sos'),
                    rng.standard_normal(len(t)))
    y = np.zeros_like(t)
    for k in range(1, min(27, int(.43 * sr / hz.max()) + 1)):
        f = k * hz
        if voice == 'silk':
            # Bow pressure changes the balance of upper harmonics without re-bowing.
            gain = np.exp(-f/3600) * k**(-1.28) * (.42 + .85 * np.exp(-((f-510)/240)**2)
                                  + p * np.exp(-((f-1760)/570)**2))
            y += gain * np.sin(k * phase + .21*k + .09*drift)
        elif voice == 'haze':
            if k > 4:
                break
            for offset in (-.81, .23, .67):
                y += .29 * np.sin(k * (phase + offset * (2.7*t + .17*drift))
                                   + rng.uniform(0, tau)) / k**1.85
        else:
            gain = (.48/k**1.6 + .57*np.exp(-((f-310-450*p)/195)**2) / k**.55
                    + .16*np.exp(-((f-2010+690*p)/305)**2) / k**.4)
            y += gain * np.sin(k*phase + .35*k)
    y += hiss * dict(silk=.047, haze=.078, throat=.013)[voice]
    edge = np.clip(np.minimum(t/.32, (t[-1]-t)/.65), 0, 1)
    return .84 * np.tanh(y * p * 1.28) * (.5 - .5*np.cos(np.pi * edge))
