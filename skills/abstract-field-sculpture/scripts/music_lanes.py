"""Extract seekable controls from a production mix. Requires NumPy and FFmpeg."""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np

RATE, HZ, WINDOW = 24000, 100, 1200
HOP = RATE // HZ


def _follow(values, attack, release):
    up, down = 1 - np.exp(-1 / (HZ * np.array([attack, release])))
    state = 0.0
    result = []
    for value in values:
        state += (value - state) * (up if value > state else down)
        result.append(round(float(state), 5))
    return result


def _scale(values, span, exponent=2):
    # Use a whole-track reference and keep tails quiet through long rests.
    db = 20 * np.log10(np.maximum(1e-9, values))
    active = db[db > -66]
    top = max(-22, np.percentile(active, 97)) if active.size else -22
    return np.clip(1 + (db - top) / span, 0, 1) ** exponent


def analyze(pcm):
    """Input float PCM [samples, channels] at RATE. Time zero is sample zero."""
    pcm = np.asarray(pcm, dtype=np.float32)
    if pcm.ndim != 2 or min(pcm.shape) < 1 or not np.isfinite(pcm).all():
        raise ValueError("Expected nonempty finite samples × channels")
    # Center the windows on the clock. Supply a final interpolation knot at
    # or beyond the last sample. Batch transforms so long tracks fit in RAM.
    padded = np.pad(pcm, ((WINDOW // 2, WINDOW // 2 + HOP - 1), (0, 0)))
    frames = np.lib.stride_tricks.sliding_window_view(padded, WINDOW, axis=0)[::HOP]
    win = np.hanning(WINDOW).astype(np.float32)
    edges = np.searchsorted(np.fft.rfftfreq(WINDOW, 1 / RATE), [40, 180, 2400, 10000])
    lanes = np.empty((len(frames), 4))
    previous = np.zeros(edges[-1] - edges[0])
    for first in range(0, len(frames), 256):
        batch = frames[first:first + 256] * win
        # Average power across channels so opposite stereo phases survive.
        power = np.mean(abs(np.fft.rfft(batch)) ** 2, axis=1) / (win.sum() / 2) ** 2
        out = lanes[first:first + len(batch)]
        for i, (lo, hi) in enumerate(zip(edges, edges[1:])):
            out[:, i] = np.sqrt(power[:, lo:hi].sum(axis=1))
        bins = np.sqrt(power[:, edges[0]:edges[-1]])
        rise = np.maximum(0, np.diff(bins, axis=0, prepend=previous[None, :]))
        out[:, 3] = np.linalg.norm(rise, axis=1)
        previous = bins[-1]

    low, body, air, flux = lanes.T
    # Local positive spectral changes are suggestions, never inferred downbeats.
    padded_flux = np.pad(flux, 15, mode="edge")
    baseline = np.median(np.lib.stride_tricks.sliding_window_view(padded_flux, 31), axis=1)
    attack = _scale(np.maximum(0, flux - 1.6 * baseline), 24, 1)
    return dict(hz=HZ, duration=len(pcm) / RATE,
                low=_follow(_scale(low, 38), .055, .36),
                body=_follow(_scale(body, 38), .11, .55),
                air=_follow(_scale(air, 44), .025, .16),
                onset=_follow(attack, .009, .095))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mix", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-nostdin", "-i", str(args.mix.resolve()),
        "-map", "0:a:0", "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"])
    controls = analyze(np.frombuffer(raw, dtype="<f4").reshape(-1, 2))
    with args.output.open("x", encoding="utf8") as file:
        json.dump(controls, file, separators=(",", ":"), allow_nan=False)
        file.write("\n")


if __name__ == "__main__":
    main()
