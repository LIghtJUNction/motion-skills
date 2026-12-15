#!/usr/bin/env python3
"""Cut a constant-tempo WAV loop with Python 3, numpy and soundfile.

Keep the first attack and crossfade the tail into audio just before the cut.
Counts are sample frames per channel. Seam deltas are the largest absolute
last-to-first step across channels in full-scale units. Audition repeated
playback for timing, phase and any change in level near the join.
"""

import argparse
import json
import math
from pathlib import Path

import numpy as np
import soundfile as sf


def cut(source, output, start, bpm, beats, blend_ms=10):
    if not all(map(math.isfinite, (start, bpm, beats, blend_ms))):
        raise ValueError("Timing values must be finite.")
    if start < 0 or blend_ms < 0 or bpm <= 0 or beats <= 0:
        raise ValueError("Use positive bpm and beats, nonnegative start and blend.")
    if Path(output).suffix.lower() != ".wav":
        raise ValueError("Choose a new .wav output path.")

    with sf.SoundFile(source) as wav:
        if wav.format not in ("WAV", "WAVEX", "RF64") or wav.channels not in (1, 2):
            raise ValueError("Expected a mono or stereo WAV.")
        rate = wav.samplerate
        first = round(start * rate)
        frames = round(60 * rate * beats / bpm)
        blend = round(blend_ms * rate / 1000)
        if frames < 2 or first + frames > len(wav):
            raise ValueError("Loop must fit in the source and contain at least two frames.")
        if blend_ms and not 2 <= blend < frames:
            raise ValueError("Use at least two blend frames and less than a loop, or 0 ms.")
        if first < blend:
            raise ValueError("Insufficient pre-roll. Reduce --blend-ms or use 0.")
        wav.seek(first - blend)
        data = wav.read(frames + blend, always_2d=True)
    if len(data) != frames + blend or not np.isfinite(data).all():
        raise ValueError("Truncated or non-finite audio.")

    audio = data[blend:]
    before = float(np.max(np.abs(audio[0] - audio[-1])))
    if blend:
        angle = np.linspace(0, np.pi / 2, blend)[:, None]
        audio[-blend:] = audio[-blend:] * np.cos(angle) + data[:blend] * np.sin(angle)

    # Quantize once, measuring the same samples sent to the PCM encoder.
    scale = 1 << 23
    pcm = np.rint(audio * scale)
    if pcm.max() >= scale or pcm.min() < -scale:
        raise ValueError("PCM24 overload. Lower source gain or adjust the blend.")
    with Path(output).open("xb") as handle:
        sf.write(handle, pcm.astype(np.int32) << 8, rate, format="WAV", subtype="PCM_24")
    return dict(rate=rate, start_frame=first, end_frame_exclusive=first + frames,
                frames=frames, blend_frames=blend, seam_before=before,
                seam_after=float(np.max(np.abs(pcm[0] - pcm[-1])) / scale),
                peak=float(np.max(np.abs(pcm)) / scale))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--start", type=float, required=True, help="first attack in seconds")
    parser.add_argument("--bpm", type=float, required=True, help="quarter notes per minute")
    parser.add_argument("--beats", type=float, required=True, help="number of quarter notes")
    parser.add_argument("--blend-ms", type=float, default=10, help="equal-power tail blend (default 10 ms, 0 disables)")
    try:
        print(json.dumps(cut(**vars(parser.parse_args()))))
    except (ValueError, OSError, OverflowError, RuntimeError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
