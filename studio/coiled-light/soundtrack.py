#!/usr/bin/env python3
"""Compose and render the original Coiled Light score in Csound.

Requires Csound 6.18+, FFmpeg, NumPy and SciPy. Set CSOUND_BIN to an
installed executable, or pass --csound. No sample downloads are needed.
The orchestra renders four stereo stems; mastering retains their balances.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import warnings

import numpy as np
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
SAMPLE_RATE = 48000
STEMS = ("air", "harmony", "pulse", "microcrystal")
# These values preserve the authored musical offsets. The executable picture
# clock is read from plan.json; cues below resolve against its semantic events.
REFERENCE_EVENTS = {
    "surface-emerges": 0.0,
    "first-unfold": 5.0,
    "crystal-arrival": 10.0,
    "cool-layers": 16.0,
    "organic-opening": 22.0,
    "assembly-accelerates": 27.0,
    "hero-resolves": 31.0,
    "brand-readable": 33.0,
}


def load_timing(path=HERE / "plan.json"):
    plan = json.loads(Path(path).read_text())
    duration = float(plan["video"]["duration"])
    if not math.isfinite(duration) or not math.isclose(duration, 36.0, abs_tol=1e-9):
        raise ValueError("This orchestration is authored for 36 seconds; recompose its envelopes when changing duration")
    events = {}
    for event in plan["events"]:
        identity, at = event["id"], float(event["at"])
        if identity in events or not math.isfinite(at) or not 0 <= at < duration:
            raise ValueError(f"Invalid or duplicated production event: {identity}")
        events[identity] = at
    missing = REFERENCE_EVENTS.keys() - events.keys()
    if missing:
        raise ValueError(f"Production plan is missing soundtrack events: {sorted(missing)}")
    ordered = [events[name] for name in REFERENCE_EVENTS]
    if ordered != sorted(ordered) or len(set(ordered)) != len(ordered):
        raise ValueError("Soundtrack events must retain their authored order")
    events["tail-end"] = duration
    return {"duration": duration, "events": events}


def run(args, *, env=None):
    result = subprocess.run([str(v) for v in args], capture_output=True, text=True, env=env)
    if result.returncode:
        raise RuntimeError(result.stderr[-10000:] or result.stdout[-10000:])
    return result


def compose(timing=None):
    timing = load_timing() if timing is None else timing
    duration = timing["duration"]
    events = timing["events"]
    notes = []

    def section_event(at):
        return next(name for name, origin in reversed(REFERENCE_EVENTS.items()) if at >= origin)

    def resolve(at, anchor):
        # Adding a zero delta preserves the already rendered score exactly.
        return at + (events[anchor] - REFERENCE_EVENTS[anchor])

    def add(instrument, at, length, *parameters, purpose, anchor=None):
        if anchor is not None:
            at = resolve(at, anchor)
        if at < 0 or length <= 0 or at + length > duration + 1e-9:
            raise ValueError(f"Cue outside timeline: {instrument}, {at}, {length}")
        notes.append({"instrument": instrument, "at": at, "duration": length,
                      "parameters": list(parameters), "purpose": purpose})

    add(1, 0, duration, purpose="A continuous spatial air bed follows the surface evolution")
    # Each voicing overlaps the next. Held intervals open progressively; this
    # is composed harmonic movement rather than one loop under every material.
    chords = [
        (0.0, 10.0, [50, 57, 64], .080, 800, "surface-emerges"),
        (8.8, 9.0, [46, 53, 57, 64], .074, 1100, "crystal-arrival"),
        (15.1, 8.5, [48, 55, 60, 64], .077, 1450, "cool-layers"),
        (21.1, 8.3, [43, 50, 57, 58], .078, 1800, "organic-opening"),
        (26.0, 7.0, [45, 52, 55, 59], .070, 2100, "assembly-accelerates"),
        (30.6, 4.5, [50, 57, 62, 64], .072, 1200, "hero-resolves"),
    ]
    for at, dur, pitches, amp, colour, anchor in chords:
        for j, pitch in enumerate(pitches):
            pan = .2 + .6 * j / max(1, len(pitches) - 1)
            add(2, at + j * .045, dur, pitch, amp, pan, colour,
                purpose="Overlapping restrained harmonic voicing", anchor=anchor)

    pulses = [
        (.72, 26, .18), (3.2, 26, .16), (5.0, 26, .25), (7.8, 26, .18),
        (10.0, 34, .27), (12.65, 34, .20), (14.45, 34, .18),
        (16.0, 36, .26), (18.55, 36, .20), (20.3, 36, .18),
        (22.0, 31, .27), (24.45, 31, .20), (26.35, 31, .17),
        (27.0, 33, .23), (27.76, 33, .18), (28.48, 33, .21),
        (29.14, 33, .18), (29.80, 33, .21), (30.40, 33, .17),
        (31.0, 26, .29), (33.0, 38, .12),
    ]
    for at, note, amp in pulses:
        add(3, at, 1.9 if at < 27 or at >= 31 else 1.15, note, amp,
            purpose="Tension pulse follows a surface event or its preparation", anchor=section_event(at))

    # The five-note contour is revoiced across the material sections. Varying
    # accents and gaps leave room for the physical texture and visual holds.
    glass = [
        (2.8, 74, .16, .35), (4.35, 81, .12, .70), (5.0, 76, .24, .48),
        (6.18, 77, .15, .22), (8.35, 84, .10, .77),
        (10.0, 81, .26, .60), (10.31, 86, .11, .30), (11.28, 76, .17, .75),
        (13.55, 69, .18, .35), (15.35, 74, .11, .62),
        (16.0, 77, .25, .40), (16.41, 81, .14, .68), (17.35, 88, .11, .28),
        (18.7, 74, .20, .60), (20.62, 72, .16, .38),
        (22.0, 79, .26, .60), (23.31, 86, .16, .24),
        (24.6, 81, .19, .72), (25.78, 82, .15, .35),
        (27.13, 86, .19, .25), (27.65, 81, .16, .75),
        (28.17, 88, .19, .35), (28.7, 89, .16, .65),
        (29.22, 84, .19, .22), (29.72, 81, .15, .72),
        (30.24, 86, .18, .44),
        (31.02, 74, .27, .50), (31.15, 81, .13, .23),
        (31.29, 88, .11, .77), (33.0, 86, .10, .50),
    ]
    for at, note, amp, pan in glass:
        anchor = section_event(at)
        dur = min(4.0, duration - .6 - resolve(at, anchor))
        add(4, at, dur, note, amp, pan, 2.6 if at >= 31 else 1.9,
            purpose="Inharmonic modal crystal detail with a shared musical contour", anchor=anchor)

    for at, dur, freq, amp, pan, ratio, anchor in [
        (3.75, 3.5, 310, .055, .2, 2.2, "first-unfold"),
        (8.75, 3.7, 490, .058, .75, 1.65, "crystal-arrival"),
        (14.6, 3.6, 620, .055, .25, 2.15, "cool-layers"),
        (20.7, 3.8, 430, .063, .75, 2.7, "organic-opening"),
        (26.1, 4.8, 680, .068, .25, 2.8, "assembly-accelerates"),
        (30.1, 3.8, 510, .048, .7, .6, "hero-resolves"),
    ]:
        add(5, at, dur, freq, amp, pan, ratio,
            purpose="A continuous material-friction response bridges the visual change", anchor=anchor)
    for at, dur, freq, amp, density, anchor in [
        (1.5, 5, 2300, .18, 14, "surface-emerges"),
        (8.3, 4, 2900, .22, 26, "crystal-arrival"),
        (14.8, 4, 2500, .20, 32, "cool-layers"),
        (21.0, 4.5, 3400, .21, 38, "organic-opening"),
        (26.0, 5, 2800, .26, 65, "assembly-accelerates"),
    ]:
        add(6, at, dur, freq, amp, density,
            purpose="Fine impulse density follows visible microstructure complexity", anchor=anchor)
    add(900, 0, duration, purpose="Independent stereo spaces and complete tail")
    return sorted(notes, key=lambda n: (n["at"], n["instrument"]))


def measure(path):
    p = run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af",
             "loudnorm=I=-16:TP=-1.5:LRA=10:print_format=json", "-f", "null", "-"])
    matches = re.findall(r'\{\s*"input_i".*?\}', p.stderr, flags=re.S)
    if not matches:
        raise RuntimeError("FFmpeg did not return a loudness measurement")
    return json.loads(matches[-1])


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--output", type=Path, required=True)
    ap.add_argument("--plan", type=Path, default=HERE / "plan.json")
    ap.add_argument("--csound", default=os.environ.get("CSOUND_BIN") or shutil.which("csound"))
    args = ap.parse_args()
    if not args.csound:
        ap.error("Csound is required; pass --csound or set CSOUND_BIN")
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=True)
    timing = load_timing(args.plan)
    duration, events = timing["duration"], timing["events"]
    notes = compose(timing)
    score = ["; Coiled Light — authored timing in seconds"]
    for n in notes:
        values = [n["instrument"], n["at"], n["duration"], *n["parameters"]]
        score.append("i " + " ".join(f"{v:.6f}" for v in values))
    score += [f"f 0 {duration}", "e"]
    (out / "score.sco").write_text("\n".join(score) + "\n")
    (out / "score.json").write_text(json.dumps({"duration": duration, "events": events,
        "notes": notes, "license": "Original composition; see the repository LICENSE and applicable prior grants"}, indent=2) + "\n")
    csd = "\n".join(["<CsoundSynthesizer>", "<CsOptions>", "-d -m0 -W -f", "</CsOptions>",
        "<CsInstruments>", (HERE / "soundtrack.orc").read_text(), "</CsInstruments>",
        "<CsScore>", "\n".join(score), "</CsScore>", "</CsoundSynthesizer>"])
    (out / "score.csd").write_text(csd)
    result = run([args.csound, "-o", out / "stems-8ch.wav", out / "score.csd"])
    (out / "csound.log").write_text(result.stdout + result.stderr)
    with warnings.catch_warnings():
        # Csound includes an optional PEAK metadata chunk in float WAV files.
        # SciPy ignores that chunk while reading all PCM samples correctly.
        warnings.filterwarnings("ignore", category=wavfile.WavFileWarning,
                                message="Chunk \\(non-data\\) not understood, skipping it.")
        rate, raw = wavfile.read(out / "stems-8ch.wav")
    if rate != SAMPLE_RATE or raw.ndim != 2 or raw.shape[1] != 8:
        raise RuntimeError(f"Unexpected Csound output: {rate}, {raw.shape}")
    raw = raw[:round(duration * SAMPLE_RATE)].astype(np.float64)
    if len(raw) != round(duration * SAMPLE_RATE) or not np.isfinite(raw).all():
        raise RuntimeError("Incomplete or invalid Csound render")
    mix = sum(raw[:, 2*j:2*j+2] for j in range(len(STEMS)))
    wavfile.write(out / "premaster.wav", rate, mix.astype(np.float32))
    measured = measure(out / "premaster.wav")
    target_gain = -16.0 - float(measured["input_i"])
    gain_db = target_gain
    gain = 10 ** (gain_db / 20)
    # The same gain on all stems preserves the composed balance exactly.
    for j, name in enumerate(STEMS):
        wavfile.write(out / f"{name}.wav", rate, (raw[:, 2*j:2*j+2] * gain).astype(np.float32))
    wavfile.write(out / "pre-limiter.wav", rate, (mix * gain).astype(np.float32))
    # Limit only the summed delivery, with lookahead and without auto makeup.
    # Editable stems are intentionally retained before this final bus stage.
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", out / "pre-limiter.wav",
         "-af", "alimiter=limit=0.80:attack=5:release=65:level=false:latency=true",
         "-c:a", "pcm_f32le", "-ar", str(SAMPLE_RATE), out / "coiled-light-score.wav"])
    report = {
        "duration": len(raw) / rate, "sample_rate": rate, "channels": 2,
        "engine": "Csound 6.18, offline double precision synthesis",
        "orchestra": "soundtrack.orc", "master_gain_db": gain_db,
        "master_bus": "FFmpeg lookahead limiter; -1.94 dBFS sample ceiling; 5 ms attack, 65 ms release; no makeup gain",
        "stem_stage": "Four stereo stems before the final summed lookahead limiter",
        "source": "Original composition and synthesis; no reference audio or sampled recording",
        "events": events, "production_plan": str(args.plan.resolve()), "premaster_measurement": measured,
        "master_measurement": measure(out / "coiled-light-score.wav"),
        "stems": {}, "review": {
            "render": "performed", "signal_measurements": "performed",
            "full_mix_listening": "not performed: this environment has no auditory input",
            "picture_sound_playback": "pending final picture assembly",
        },
        "documentation": [
            "https://csound.com/docs/manual/mode.html",
            "https://csound.com/docs/manual/vco2.html",
            "https://csound.com/docs/manual/moogladder.html",
            "https://csound.com/docs/manual/reverbsc.html",
        ],
    }
    for j, name in enumerate(STEMS):
        x = raw[:, 2*j:2*j+2] * gain
        report["stems"][name] = {
            "file": name + ".wav", "peak_dbfs": float(20 * np.log10(max(1e-12, np.max(np.abs(x))))),
            "rms_dbfs": float(20 * np.log10(max(1e-12, np.sqrt(np.mean(x*x))))),
        }
    report["sha256"] = hashlib.sha256((out / "coiled-light-score.wav").read_bytes()).hexdigest()
    (out / "soundtrack-report.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({"output": str(out / "coiled-light-score.wav"),
                      "duration": report["duration"], "measurements": report["master_measurement"]}, indent=2))


if __name__ == "__main__":
    main()
