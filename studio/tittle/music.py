"""Original 8-bar cue for General MIDI. Pass the path to GeneralUser GS as argument one."""

import sys
import struct
import subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile

TPQ = 480
events = []


def event(t, *data):
    events.append((round(t * TPQ), bytes(data)))


def note(ch, t, length, key, vel):
    event(t, 144 + ch, key, vel)
    event(t + length, 128 + ch, key, 0)


def variable(n):
    result = [n & 127]
    n >>= 7
    while n:
        result.insert(0, 128 + (n & 127))
        n >>= 7
    return bytes(result)


def render(sf, name, seconds):
    prev = 0
    data = bytearray(b"\x00\xff\x51\x03" + (625000).to_bytes(3, "big"))
    for tick, lane in sorted(events):
        data.extend(variable(tick - prev))
        data.extend(lane)
        prev = tick
    data.extend(b"\x00\xff\x2f\x00")
    Path(name + ".mid").write_bytes(
        b"MThd"
        + struct.pack(">IHHH", 6, 0, 1, TPQ)
        + b"MTrk"
        + struct.pack(">I", len(data))
        + data
    )
    subprocess.run(
        [
            "fluidsynth",
            "-ni",
            "-q",
            "-r",
            "48000",
            "-g",
            "0.34",
            "-o",
            "synth.reverb.level=0.28",
            "-o",
            "synth.reverb.room-size=0.42",
            "-F",
            name + "-room.wav",
            sf,
            name + ".mid",
        ],
        check=True,
    )
    fs, x = wavfile.read(name + "-room.wav")
    x = x[: int(fs * seconds)].astype(float)
    # Preserve the snare transient, round off the loudest accents and clear room tails.
    x = np.tanh(x * (1.1 / np.percentile(abs(x), 99.985)))
    x[:100] *= np.linspace(0, 1, 100)[:, None]
    fade = int(fs * (0.47 if seconds > 5 else 0.16))
    x[-fade:] *= np.linspace(1, 0, fade)[:, None]
    wavfile.write(name + ".wav", fs, (x * 28900).astype("<i2"))


def setup(ch, patch, vol, pan, send):
    event(0, 192 + ch, patch)
    for ctrl, value in [(7, vol), (10, pan), (91, send)]:
        event(0, 176 + ch, ctrl, value)


def score():
    setup(0, 4, 93, 51, 25)  # Electric piano
    setup(1, 33, 104, 64, 5)  # Finger bass
    setup(2, 26, 95, 73, 19)  # Jazz line
    setup(3, 49, 75, 75, 33)  # Bowed counterline
    setup(4, 73, 72, 48, 33)  # Flute reply
    setup(9, 0, 93, 64, 10)
    chords = [
        [53, 60, 63, 68],
        [55, 60, 65, 70],
        [51, 58, 62, 67],
        [51, 56, 60, 67],
        [49, 56, 60, 65],
        [51, 58, 63, 67],
        [53, 60, 63, 68],
        [53, 56, 60, 62, 67],
    ]
    roots = [37, 39, 36, 29, 34, 36, 37, 29]
    for bar, (root, chord) in enumerate(zip(roots, chords)):
        b = bar * 4
        voicing = [(0, 1.46, 75), (1.79, 0.18, 60), (2.55, 0.67, 73), (3.29, 0.23, 49)]
        if bar in [1, 4, 6]:
            voicing = [(0, 0.82, 78), (1.53, 1.48, 67), (3.52, 0.23, 57)]
        if bar in [0, 5, 7]:
            voicing = [(0, 2.1, 79), (2.55, 0.79 if bar != 7 else 1.27, 62)]
        for pos, length, vel in voicing:
            for i, key in enumerate(chord):
                note(0, b + pos + 0.012 * i, length, key, vel + 2 * i)
        bass = [
            (0, 0.74, 0),
            (0.8, 0.16, 12),
            (1.53, 0.43, 7),
            (2.26, 0.62, 0),
            (3.28, 0.3, 7),
        ]
        if bar in [0, 5]:
            bass = [(0, 1.7, 0), (2.5, 0.34, 7), (3, 0.43, 12), (3.55, 0.23, 7)]
        if bar == 7:
            bass = [(0, 0.65, 0), (0.77, 0.19, 12), (1.52, 0.36, 7), (2.5, 1.25, 0)]
        for pos, length, offset in bass:
            note(1, b + pos, length, root + offset, 100 if offset == 0 else 79)
        if bar in [1, 4, 5, 6]:
            for i, key in enumerate(chord[-3:]):
                note(3, b + i * 0.04, 3.76, key + 12, 44 + 5 * i)
        if bar == 5:
            note(9, b, 0.48, 49, 66)
            continue
        for j in range(8):
            if (bar == 0 and j < 4) or (bar == 7 and j >= 4):
                continue
            note(
                9,
                b + j * 0.5 + (j % 2) * 0.038,
                0.11,
                46 if j == 7 and bar in [1, 3] else 42,
                [61, 32, 52, 45, 66, 36, 50, 46][j],
            )
        kicks = [0, 1.53, 2.26, 3.8] if bar % 2 == 0 else [0, 0.8, 2.53]
        if bar in [0, 7]:
            kicks = [0, 2.5]
        for pos in kicks:
            note(9, b + pos, 0.17, 36, 106 if not pos else 87)
        if bar != 7:
            for pos in [1.025, 3.022]:
                note(9, b + pos, 0.17, 37 if bar <= 1 else 38, 81 if pos < 2 else 94)
        if bar in [2, 3, 6]:
            note(9, b + 2.79, 0.1, 38, 39)
            note(9, b + 3.55, 0.1, 40, 52)
    # The head moves to the flute over the close-up. The answer resolves on the last bounce.
    lead = [
        (0, 0.36, 72),
        (0.53, 0.21, 75),
        (0.8, 0.56, 77),
        (1.54, 0.89, 80),
        (2.54, 1.25, 75),
        (4.28, 0.19, 72),
        (4.54, 0.79, 70),
        (5.55, 0.23, 67),
        (6, 1.31, 65),
        (7.8, 0.17, 67),
        (8, 0.42, 70),
        (8.55, 0.21, 72),
        (8.81, 0.46, 75),
        (9.54, 0.35, 77),
        (10.28, 0.47, 74),
        (10.83, 0.85, 70),
        (12, 0.25, 68),
        (12.54, 0.46, 72),
        (13.29, 1.8, 67),
        (15.55, 0.2, 68),
        (15.82, 0.17, 72),
        (16, 1.32, 77),
        (17.54, 0.43, 80),
        (18.24, 0.72, 84),
        (19.04, 0.67, 82),
        (20, 1.73, 79),
        (22, 0.4, 77),
        (22.52, 0.4, 75),
        (23, 0.84, 70),
        (24, 0.37, 72),
        (24.54, 0.22, 75),
        (24.8, 0.55, 77),
        (25.55, 0.88, 80),
        (26.5, 0.38, 75),
        (27, 0.68, 72),
        (28, 0.43, 68),
        (28.8, 0.39, 67),
        (29.55, 0.43, 63),
        (30.5, 1.14, 65),
    ]
    for pos, length, key in lead:
        note(
            4 if 15.5 < pos < 24 else 2,
            pos + 0.009,
            length,
            key,
            93 if pos == int(pos) else (79 if length > 0.25 else 67),
        )


if __name__ == "__main__":
    score()
    render(sys.argv[1], "score", 20)
