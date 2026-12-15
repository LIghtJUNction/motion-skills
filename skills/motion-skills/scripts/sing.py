#!/usr/bin/env python3
"""Render one Mandarin topline with a local CHiAKi v1.8.1 DiffSinger bank.

Use Python 3.10+ with numpy, soundfile, pyyaml, pypinyin and onnxruntime.
Supply a single JSON track with syllables [start_s, end_s, MIDI, text].
Use one Han character or toneless pinyin per note, or "" to hold a vowel.
Optional lines [start_s, lyric] delimit pronunciation context. Override a
reading with pronunciation {"2": "hang"} using zero-based note indices.
A supplied duration sets the exact output length in seconds. Otherwise the
dry mono 44.1 kHz float WAV includes half a second after the last note.

Obtain the bank separately and follow its terms. Credit the generated vocal
as CHiAKi (DiffSinger). Listen for pronunciation, phrasing and note timing.
"""

import argparse
import json
import math
import re
from pathlib import Path

RATE = 44100
HOP = 512
FPS = RATE / HOP
CREDIT = "Vocal: CHiAKi (DiffSinger)"


def number(value):
    return type(value) in (int, float) and math.isfinite(value)


def validate(data):
    if not isinstance(data, dict) or not isinstance(data.get("syllables"), list):
        raise ValueError("Expected one JSON track with a syllables array.")
    rows = data["syllables"]
    if not rows:
        raise ValueError("Supply at least one sung note.")
    end = 0
    for index, row in enumerate(rows):
        label = f"syllables[{index}]"
        if not isinstance(row, list) or len(row) != 4:
            raise ValueError(f"{label} needs [start, end, MIDI, text].")
        start, stop, midi, text = row
        if not number(start) or not number(stop) or start < 0 or start < end - 1e-6:
            raise ValueError(f"{label} has invalid timing or overlaps its predecessor.")
        if stop - start < 1 / FPS or stop > 600:
            raise ValueError(f"{label} needs at least one model frame and must end by 600 s.")
        if type(midi) is not int or not 0 <= midi <= 127:
            raise ValueError(f"{label} needs an integer MIDI pitch from 0 to 127.")
        if not isinstance(text, str) or not re.fullmatch(r"[一-鿿]|[a-zA-ZüÜ]*", text):
            raise ValueError(f"{label} needs one Han character or toneless pinyin.")
        if not text and (not index or start - end > 0.14):
            raise ValueError(f"{label} cannot extend a vowel after a rest.")
        end = stop

    duration = data.get("duration", end + 0.5)
    if not number(duration) or duration < end or duration > 600.5:
        raise ValueError("Invalid duration or notes outside the take.")
    lines = data.get("lines", [])
    if not isinstance(lines, list):
        raise ValueError("lines must be an array.")
    last = -1
    for index, row in enumerate(lines):
        if (not isinstance(row, list) or len(row) != 2 or not number(row[0])
                or not 0 <= row[0] < duration or row[0] <= last
                or not isinstance(row[1], str) or not row[1].strip()):
            raise ValueError(f"lines[{index}] needs an increasing onset and lyric text.")
        last = row[0]

    overrides = data.get("pronunciation", {})
    if not isinstance(overrides, dict):
        raise ValueError("pronunciation must map note indices to toneless pinyin.")
    for key, value in overrides.items():
        if (not re.fullmatch(r"0|[1-9][0-9]*", key) or int(key) >= len(rows)
                or not rows[int(key)][3] or not isinstance(value, str)
                or not re.fullmatch(r"[a-zA-ZüÜ]+", value)):
            raise ValueError(f"Invalid pronunciation override at index {key!r}.")
    return duration


def resolve(data):
    """Read Han characters in context, preserving explicit phonetic direction."""
    from bisect import bisect_right
    from pypinyin import lazy_pinyin

    rows = [row.copy() for row in data["syllables"]]
    lines = [row[0] for row in data.get("lines", [])]
    groups = {}
    for i, (start, _, _, text) in enumerate(rows):
        if not text.isascii() and len(text) == 1 and text.lower() != "ü":
            groups.setdefault(bisect_right(lines, start), []).append(i)
    for group in groups.values():
        readings = lazy_pinyin("".join(rows[i][3] for i in group))
        for i, reading in zip(group, readings, strict=True):
            rows[i][3] = reading
    for i, row in enumerate(rows):
        row[3] = data.get("pronunciation", {}).get(str(i), row[3]).lower().replace("ü", "v")
    return rows


def phrases(rows):
    # Leave room for the initial consonant when the first vowel starts at zero.
    rows[0][0] = max(rows[0][0], min(0.08, rows[0][1] - 0.09))
    phrase = []
    for row in rows:
        if phrase and row[3]:
            gap = row[0] - phrase[-1][1]
            elapsed = row[0] - phrase[0][0]
            if gap > 0.49 or (elapsed > 9 and gap > 0.11) or elapsed > 18:
                yield phrase
                phrase = []
        phrase.append(row)
    yield phrase


def timeline(phrase):
    # Round endpoints, never accumulated durations. Padding lets the first
    # consonant precede its vowel and leaves space for the last release.
    origin = phrase[0][0] - 0.28
    times = [(round((a - origin) * FPS), round((b - origin) * FPS), p, text)
             for a, b, p, text in phrase]
    notes = [(times[0][0], times[0][2], "SP")]
    for i, (start, end, pitch, text) in enumerate(times):
        gap = times[i + 1][0] - end if i + 1 < len(times) else 0
        if 0 < gap < 12 or (gap and not times[i + 1][3]):
            end += gap
            gap = 0
        notes.append((end - start, pitch, text))
        if gap > 0:
            notes.append((gap, pitch, "AP" if gap >= 25 else "SP"))
    notes.append((31, times[-1][2], "SP"))
    if any(n <= 0 for n, _, _ in notes):
        raise ValueError(f"Note too short near {phrase[0][0]:.3f} s.")
    return origin, notes


def integers(values):
    return np.asarray([values], dtype=np.int64)


def phoneme_lengths(predicted, anchors, frames):
    """Fit onset consonants before the beat and preserve exact vowel timing."""
    result = []
    for length, a, b in zip(frames, anchors, anchors[1:]):
        weights = np.maximum(predicted[a:b], 0.1)
        extra = length - len(weights)
        if extra < 0:
            raise ValueError("Too few frames for consonants. Lengthen the short note.")
        cumulative = np.cumsum(weights)
        boundaries = np.rint(np.r_[0, cumulative / cumulative[-1]] * extra)
        result.extend(np.diff(boundaries).astype(int) + 1)
    if sum(result) != sum(frames):
        raise ValueError("Syllable and phoneme timelines diverged.")
    return integers(result)


class Voice:
    def __init__(self, bank, threads, steps):
        import onnxruntime as ort
        import yaml

        self.bank = bank
        self.steps = steps
        self.sessions = {}
        self.options = ort.SessionOptions()
        self.options.intra_op_num_threads = threads
        self.options.add_session_config_entry("session.intra_op.allow_spinning", "0")
        self.options.log_severity_level = 3
        self.ort = ort
        dictionary = bank / "dsdur/dsdict-zh.yaml"
        cfg = yaml.load(dictionary.read_text(encoding="utf-8"), Loader=yaml.BaseLoader)
        self.phones = {r["grapheme"]: r["phonemes"] for r in cfg["entries"]}
        self.vowels = {r["symbol"] for r in cfg["symbols"] if r["type"] == "vowel"}
        self.vowels.update(("AP", "SP"))
        self.ids = json.loads((bank / "files/phonemes.json").read_text(encoding="utf-8"))
        self.lang = json.loads((bank / "files/languages.json").read_text(encoding="utf-8"))["zh"]
        self.speakers = {}
        for model in ("dur", "pitch", "variance", "acoustic"):
            folder = bank if model == "acoustic" else bank / f"ds{model}"
            self.speakers[model] = np.fromfile(folder / "embeds/chiaki.emb", np.float32)
        vocoders = list((bank / "dsvocoder").glob("*.onnx"))
        if len(vocoders) != 1:
            raise ValueError("Expected one CHiAKi ONNX model in the bank's dsvocoder directory.")
        self.vocoder = vocoders[0]

    def run(self, model, **inputs):
        if model not in self.sessions:
            path = self.vocoder if model == "voc" else self.bank / "files" / f"{model}.onnx"
            self.sessions[model] = self.ort.InferenceSession(
                str(path), sess_options=self.options, providers=["CPUExecutionProvider"])
        if model in self.speakers:
            clock = {"dur": "ph_midi", "acoustic": "f0"}.get(model, "pitch")
            inputs["spk_embed"] = np.tile(self.speakers[model], (1, inputs[clock].size, 1))
        if "steps" in inputs:
            inputs["steps"] = np.asarray(inputs["steps"], np.int64)
        return self.sessions[model].run(None, inputs)

    def align(self, notes):
        phones, counts, frames, pitches, anchors = [], [], [], [], []
        for length, midi, text in notes:
            if not text:
                frames[-1] += length
                continue
            group = self.phones[text]
            vowel = next((i for i, ph in enumerate(group) if ph in self.vowels), 0)
            anchors.append(len(phones) + vowel)
            phones.extend(group)
            counts.append(len(group))
            frames.append(length)
            pitches.extend([midi] * len(group))
        anchors.append(len(phones))
        tokens = dict(tokens=integers([self.ids[ph] for ph in phones]),
                      languages=integers([self.lang if ph.startswith("zh/") else 0 for ph in phones]))
        encoded, mask = self.run("linguistic-dur", **tokens,
                                 word_div=integers(counts), word_dur=integers(frames))
        prediction = self.run("dur", encoder_out=encoded, x_masks=mask, ph_midi=integers(pitches))
        return tokens, phoneme_lengths(prediction[0][0], anchors, frames)

    def sing(self, phrase):
        origin, notes = timeline(phrase)
        tokens, durations = self.align(notes)
        count = int(durations.sum())
        zeros = np.zeros((1, count), np.float32)
        ones = np.ones_like(zeros)
        encoded = self.run("linguistic-pitch", **tokens, ph_dur=durations)[0]
        pitch = self.run(
            "pitch", encoder_out=encoded, ph_dur=durations,
            note_midi=np.asarray([[p for _, p, _ in notes]], np.float32),
            note_dur=integers([n for n, _, _ in notes]), pitch=60 * ones,
            expr=0.92 * ones, retake=ones.astype(bool), steps=10)[0]
        encoded = self.run("linguistic-variance", **tokens, ph_dur=durations)[0]
        breath, tension = self.run(
            "variance", encoder_out=encoded, ph_dur=durations, pitch=pitch,
            breathiness=zeros, tension=zeros, retake=np.ones((1, count, 2), bool), steps=34)
        f0 = 440 * np.exp2((pitch - 69) / 12)
        mel = self.run(
            "acoustic", **tokens, durations=durations, f0=f0, tension=tension,
            breathiness=breath, gender=zeros, velocity=ones, steps=self.steps,
            depth=np.asarray(0.3, np.float32))[0]
        return origin, self.run("voc", mel=mel, f0=f0)[0][0]


def render(voice, rows, duration):
    for index, row in enumerate(rows):
        if row[3] and row[3] not in voice.phones:
            raise ValueError(f"Unknown pinyin at syllables[{index}]. Set a pronunciation override.")
    out = np.zeros(round(duration * RATE), np.float32)
    for phrase in phrases(rows):
        start, audio = voice.sing(phrase)
        i = round(start * RATE)
        audio[:1000] *= np.linspace(0, 1, 1000)
        audio[-3000:] *= np.linspace(1, 0, 3000)
        left, right = max(0, i), min(len(out), i + len(audio))
        out[left:right] += audio[left - i:right - i]
    if not np.all(np.isfinite(out)) or np.max(np.abs(out)) < 0.005:
        raise ValueError("Invalid or silent vocal. Check the voicebank and score.")
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("track", type=Path)
    parser.add_argument("output", type=Path, help="New WAV path")
    parser.add_argument("--bank", type=Path, required=True, help="Extracted CHiAKi directory")
    parser.add_argument("--steps", type=int, default=18, help="Acoustic steps (default 18)")
    parser.add_argument("--threads", type=int, default=2, help="CPU threads (default 2)")
    args = parser.parse_args()
    if args.steps < 1 or args.threads < 1:
        parser.error("--steps and --threads must be positive integers.")
    if args.output.suffix.lower() != ".wav" or args.output.exists() or args.output.is_symlink():
        parser.error("Choose a new .wav file.")
    if not args.output.parent.is_dir():
        parser.error("The output directory does not exist.")
    try:
        data = json.loads(args.track.read_text(encoding="utf-8"))
        duration = validate(data)
        if not (args.bank / "dsdur/dsdict-zh.yaml").is_file():
            parser.error("Point --bank at the extracted CHiAKi directory containing dsdur.")
        global np
        import numpy as np
        import soundfile as sf

        rows = resolve(data)
        voice = Voice(args.bank, args.threads, args.steps)
        audio = render(voice, rows, duration)
        with args.output.open("xb+") as stream:
            sf.write(stream, audio, RATE, format="WAV", subtype="FLOAT")
        print(f"{CREDIT} | {len(audio)} samples | {RATE} Hz mono")
    except ImportError as exc:
        parser.error(f"{exc}. Install numpy, soundfile, pyyaml, pypinyin and onnxruntime.")
    except Exception as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
