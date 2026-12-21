#!/usr/bin/env python3
"""Render a type and signal study. Run with --help. No media downloads or uploads."""

import argparse
import functools
import math
from pathlib import Path
import subprocess
import tempfile
import wave

import numpy as np
import skia

# Work in a 1920 x 1080 reference plane. Time is local seconds, stops are exclusive.
PAPER, MUTED, ACCENT = 0xFFF9F0, 0xBCB6AF, 0xFF553C
FPS = 60
CUTS = (0, 150, 390, 570, 720)
STUDIES = {
    "pulse": (
        "Pulse",
        "把回声换算成距离",
        "发射",
        "回声",
        "Δt = 20 ms",
        "d = c × Δt / 2",
        "3.43 m",
        "声速取每秒 343 米",
    ),
    "meter": (
        "Meter",
        "听出每分钟的拍数",
        "第一拍",
        "第二拍",
        "Δt = 0.5 s",
        "BPM = 60 / Δt",
        "120 BPM",
        "两次相邻的拍点",
    ),
}


def ease(t):
    t = min(1.0, max(0.0, t))
    return t**3 * (10 + t * (-15 + 6 * t))


def ink(color, opacity, stroke=0):
    paint = skia.Paint(AntiAlias=True, Color=color | 0xFF000000)
    paint.setAlphaf(min(1, max(0, opacity)))
    if stroke:
        paint.setStyle(skia.Paint.kStroke_Style)
        paint.setStrokeWidth(stroke)
        paint.setStrokeCap(skia.Paint.kRound_Cap)
    return paint


@functools.lru_cache(None)
def face(pattern):
    match = subprocess.check_output(["fc-match", "-f", "%{file}\n%{index}", pattern], text=True)
    path, index = match.splitlines()
    obj = skia.Typeface.MakeFromFile(path, int(index))
    if not obj:
        raise ValueError(f"Missing font for {pattern}")
    return obj


def covering_font(pattern, text):
    """Check the actual glyph set, including when fontconfig substitutes a family."""
    candidates = [pattern, "monospace:charset=0394 00d7", "DejaVu Sans", "sans:charset=0394 00d7"]
    for name in candidates:
        font = face(name)
        if 0 not in skia.Font(font, 48).textToGlyphs(text):
            return font
    raise ValueError("Install a font covering the formula, including Δ and ×")


def family(choice, fallback):
    if not choice:
        return face(fallback)
    obj = skia.Typeface.MakeFromFile(str(choice))
    if not obj:
        raise ValueError(f"Cannot open {choice}")
    return obj


class Picture:
    def __init__(self, args):
        self.width = args.width
        self.height = self.width * 9 // 16
        self.low = args.reduced_motion
        self.surface = skia.Surface(self.width, self.height)
        self.c = self.surface.getCanvas()
        self.c.scale(self.width / 1920, self.width / 1920)
        self.title, *self.words = STUDIES[args.study]
        self.title = args.title or self.title
        self.alias = args.alias
        self.fonts = {
            "title": family(args.serif, "Bodoni Moda,serif:style=Bold"),
            "ink": family(args.brush, "Noto Serif CJK SC:style=Bold"),
            "code": covering_font(
                "DejaVu Sans Mono", "".join(self.words[3:5]) + (self.alias or "")
            ),
        }
        self.meter = args.study == "meter"

    def label(self, text, x, y, size, role, alpha, color=PAPER, enter=None, maximum=1580):
        """Measure first. Keep the final baseline and letter positions fixed."""
        if alpha <= 0:
            return
        f = skia.Font(self.fonts[role], size)
        f.setSubpixel(True)
        f.setLinearMetrics(True)
        f.setHinting(skia.FontHinting.kNone)
        if 0 in f.textToGlyphs(text):
            raise ValueError(f"Missing glyph in {role} font for {text!r}")
        width = f.measureText(text)
        if width > maximum:
            size *= maximum / width
            if size < 52:
                raise ValueError("Shorten the line or split it into two shots")
            f.setSize(size)
            width = f.measureText(text)
        start = x - width / 2
        if enter is None or self.low:
            opacity = 1 if enter is None else ease(enter)
            self.c.drawString(text, start, y, f, ink(color, alpha * opacity))
            return
        for i, letter in enumerate(text):
            phase = ease((enter - 0.48 * i / max(1, len(text) - 1)) / 0.52)
            if phase and letter != " ":
                outline = f.getPath(f.unicharToGlyph(ord(letter)))
                if not outline:
                    raise ValueError("Use a vector outline font")
                self.c.save()
                self.c.translate(start, y + 0.14 * size * (1 - phase))
                if phase < 1:
                    self.c.clipRect(
                        skia.Rect.MakeXYWH(
                            -size * 0.2, -size * 1.15, size * 1.65, size * 1.6 * phase
                        )
                    )
                    self.c.drawPath(outline, ink(color, (1 - phase) * alpha, 1.5))
                self.c.drawPath(outline, ink(color, phase * alpha))
                self.c.restore()
            start += f.measureText(letter)

    def signal(self, curve, q, a):
        """A distance fraction follows the actual path, including nonuniform curves."""
        m = skia.PathMeasure(curve, False, 1.3)
        length = m.getLength()
        if not length:
            return
        self.c.drawPath(curve, ink(MUTED, a * 0.34, 2))
        if self.low:
            self.c.drawPath(curve, ink(ACCENT, a * ease(q), 5))
            return
        head = length * ease(q)
        if 0 <= q <= 1:
            trail = skia.Path()
            m.getSegment(max(0, head - 155), head, trail, True)
            self.c.drawPath(trail, ink(ACCENT, a, 5))
            pt, _ = m.getPosTan(head)
            self.c.drawCircle(pt.x(), pt.y(), 11, ink(PAPER, a))

    def draw(self, frame):
        c = self.c
        c.clear(skia.ColorBLACK)
        t = frame / FPS
        purpose, left, right, value, formula, result, note = self.words
        if t < 2.5:
            a = 1 - ease((t - 2.22) / 0.35)
            for i in range(0 if self.low else 13):
                v = i / 12
                path = skia.Path().moveTo(165, 570 + 65 * v)
                path.cubicTo(780, 950 - 470 * v, 1000, 185 + 430 * v, 1755, 530)
                c.drawPath(path, ink(ACCENT, a * 0.38 * (1 - ease((t - i * 0.024) / 1.12)), 1.8))
            self.label(self.title, 960, 535, 275, "title", a)
            self.label(purpose, 960, 772, 91, "ink", a, enter=(t - 0.17) / 0.76)
        elif t < 6.5:
            s = t - 2.5
            a = 0.3 + 0.7 * ease(s / 0.24)
            for x, word in [(390, left), (1530, right)]:
                self.label(word, x, 476, 110, "ink", a, maximum=565)
            path = skia.Path().moveTo(655, 438)
            if self.meter:
                path.lineTo(1265, 438)
                self.signal(path, (s - 0.6) / 0.5, a)
                for x, hit in ((655, 0.6), (1265, 1.1)):
                    h = 55 if self.low else 55 + 88 * math.exp(-(((s - hit) / 0.12) ** 2))
                    c.drawLine(x, 438 - h, x, 438 + h, ink(PAPER, a, 5))
            else:
                path.cubicTo(780, 235, 1140, 235, 1265, 438)
                back = skia.Path().moveTo(1265, 438).cubicTo(1140, 640, 780, 640, 655, 438)
                self.signal(path, (s - 0.28) / 0.84, a)
                self.signal(back, (s - 1.12) / 0.84, a)
            self.label(value, 960, 789, 91, "code", a, ACCENT, (s - 2.02) / 0.55)
        elif t < 9.5:
            s = t - 6.5
            u = 1 if self.low else ease(s / 0.59)
            self.label(value, 960, 789 - 433 * u, 91 - 19 * u, "code", 1, ACCENT)
            self.label(formula, 960, 622, 128, "code", 1, enter=(s - 0.37) / 0.72)
            self.label(note, 960, 819, 66, "ink", 1, MUTED, (s - 1.03) / 0.54)
        else:
            s = t - 9.5
            self.label(result, 960, 558, 263, "title", 1, enter=(s + 0.20) / 0.60)
            self.label(self.title, 960, 749, 88, "title", 1, MUTED, (s - 0.2) / 0.54)
            if self.alias:
                self.label(self.alias, 960, 899, 62, "code", 1, ACCENT, (s - 0.57) / 0.5)
        return (
            self.surface.makeImageSnapshot()
            .toarray(colorType=skia.ColorType.kRGBA_8888_ColorType)[:, :, :3]
            .tobytes()
        )


def study_sound(path, meter):
    """Synthesize short timing marks. They are illustrative, not measurements."""
    rate = 48000
    track = np.zeros((rate * CUTS[-1] // FPS, 2), dtype=np.float64)
    hits = [(0.08, 293.66, 0), (2.5, 220, 0), (6.5, 330, 0), (9.55, 440, 0)]
    if meter:
        hits += [(3.1, 880, -0.3), (3.6, 880, 0.3)]
    else:
        hits += [(2.78, 659, -0.35), (3.62, 494, 0.35), (4.46, 659, -0.35)]
    for at, hz, pan in hits:
        start = round(rate * at)
        dt = np.arange(round(rate * 0.72)) / rate
        tone = np.sin(2 * math.pi * hz * dt) + 0.25 * np.sin(2 * math.pi * 2.01 * hz * dt)
        tone *= (
            0.26 * np.minimum(1, dt / 0.006) * np.exp(-10 * dt) * np.minimum(1, (0.72 - dt) / 0.02)
        )
        track[start : start + len(dt)] += tone[:, None] * np.array([1 - pan, 1 + pan])
    with wave.open(str(path), "wb") as w:
        w.setparams((2, 2, rate, 0, "NONE", "not compressed"))
        w.writeframes((track * 32767).round().astype("<i2").tobytes())


def assemble(args):
    from video_shell import Session

    if args.output.exists():
        raise FileExistsError(args.output)
    if args.output.suffix.lower() != ".mp4":
        raise ValueError("Choose an .mp4 output")
    if args.mix:
        with wave.open(str(args.mix), "rb") as f:
            if f.getframerate() * CUTS[-1] != f.getnframes() * FPS:
                raise ValueError("Provide a PCM WAV mix matching the exact timeline")
    pic = Picture(args)
    with tempfile.TemporaryDirectory(prefix="type-study-") as folder:
        mix = args.mix or Path(folder) / "cues.wav"
        if not args.mix:
            study_sound(mix, args.study == "meter")
        with Session(
            size=(pic.width, pic.height),
            fps=FPS,
            ram_mib=512,
            history=0,
            temp_dir=folder,
            crf=15,
            timeout=300,
        ) as edit:
            names = []
            for number, (a, b) in enumerate(zip(CUTS, CUTS[1:])):
                # Two handles on each side. FFV1 is only a lossless rendering pipe.
                roll = Path(folder) / "shot.mkv"
                cmd = [
                    "ffmpeg",
                    "-loglevel",
                    "error",
                    "-nostdin",
                    "-f",
                    "rawvideo",
                    "-pixel_format",
                    "rgb24",
                    "-video_size",
                    f"{pic.width}x{pic.height}",
                    "-framerate",
                    str(FPS),
                    "-i",
                    "-",
                    "-an",
                    "-c:v",
                    "ffv1",
                    "-pix_fmt",
                    "bgr0",
                    "-threads",
                    "2",
                    str(roll),
                ]
                with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
                    for frame in range(a - 2, b + 2):
                        encoder.stdin.write(pic.draw(max(0, min(frame, CUTS[-1] - 1))))
                if encoder.returncode:
                    raise RuntimeError("Render failed")
                names.append(f"take{number}")
                edit.run(["read", "raw", str(roll)])
                edit.run(["cut", names[-1], "raw", "2", str(b - a + 2)])
                edit.run(["drop", "raw"])
                roll.unlink()
            status = edit.run(["join", "study", *names])
            if status["clips"]["study"] != CUTS[-1]:
                raise RuntimeError("Timeline length changed")
            edit.run(["audio", "study", str(mix)])
            edit.run(["write", "study", str(args.output)])


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--study", choices=sorted(STUDIES), default="pulse")
    p.add_argument("--output", type=Path, required=True)
    p.add_argument("--width", choices=(320, 640, 960, 1280, 1920), type=int, default=960)
    p.add_argument("--title", help="Short Latin wordmark")
    p.add_argument("--brush", type=Path, help="CJK outline font file")
    p.add_argument("--serif", type=Path, help="Latin display font file")
    p.add_argument("--mix", type=Path, help="Full 12-second PCM WAV, including any voice")
    p.add_argument("--alias", help="Opt-in public handle, no automatic signature")
    p.add_argument("--reduced-motion", action="store_true")
    args = p.parse_args()
    if args.alias and not (
        args.alias.isascii()
        and args.alias.isalnum()
        and args.alias[0].isalpha()
        and args.alias == args.alias.lower()
        and len(args.alias) <= 24
    ):
        p.error(
            "--alias accepts a lowercase letter followed by up to 23 lowercase ASCII letters or digits"
        )
    if args.title is not None and (not args.title.strip() or not args.title.isprintable()):
        p.error("Use a nonempty single-line title")
    assemble(args)


if __name__ == "__main__":
    main()
