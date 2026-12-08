#!/usr/bin/env python3
"""Original APERTURE score. Python + NumPy; no downloads or sample assets.

python3 soundtrack.py --output dist/aperture/aperture-score.wav
Writes the 48 kHz stereo mix, editable music/foley stems and a measured report.
The sibling sound-plan.json authors the music and references plan.mjs for the
single visual event clock. That visual plan must remain beside the audio plan.
"""

import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import subprocess
import wave

import numpy as np


def db(value):
    return round(20 * math.log10(max(float(value), 1e-12)), 3)


def load_plan(path):
    plan = json.loads(path.read_text())
    visual_path = path.parent / plan["visualPlan"]
    source = visual_path.read_text()
    # This intentionally supports the small declarative scene-plan syntax,
    # without executing JavaScript or retaining a second handwritten clock.
    event_block = re.search(r"export const EVENTS\s*=\s*\[(.*?)\];", source, re.S)
    if not event_block:
        raise ValueError("Visual plan has no declarative EVENTS array")
    events = re.findall(r"\{\s*time:\s*([0-9.]+),\s*id:\s*['\"]([^'\"]+)['\"]", event_block[1])
    if len(events) != len(re.findall(r"\btime\s*:", event_block[1])):
        raise ValueError("Unsupported visual event syntax; cannot infer event times")
    plan["events"] = [{"id": event_id, "at": float(at)} for at, event_id in events]
    for name, key in (("DURATION", "duration"), ("FPS", "fps")):
        value = re.search(r"export const " + name + r"\s*=\s*([0-9.]+)\s*;", source)
        if not value or float(value[1]) != plan[key]:
            raise ValueError(f"Audio and visual {name} differ; re-author the score explicitly")
    plan["visualPlanEvidence"] = {"path": str(visual_path),
                                  "sha256": hashlib.sha256(source.encode()).hexdigest()}
    return plan


class Score:
    def __init__(self, plan):
        self.plan = plan
        self.sr = int(plan["sampleRate"])
        self.n = round(plan["duration"] * self.sr)
        self.events = {event["id"]: float(event["at"]) for event in plan["events"]}
        self.rng = np.random.default_rng(plan["seed"])
        self.dry = {stem: np.zeros((self.n, 2), dtype=np.float32)
                    for stem in ("music", "foley")}
        self.send = {stem: np.zeros((self.n, 2), dtype=np.float32)
                     for stem in self.dry}
        self.cues = []
        if len(self.events) != len(plan["events"]):
            raise ValueError("Duplicate semantic event ID")
        if self.sr != 48000 or plan["duration"] != 40 or self.events["end"] != plan["duration"]:
            raise ValueError("APERTURE requires its exact 48 kHz, 40-second clock")

    def clock(self, seconds):
        return np.arange(round(seconds * self.sr), dtype=np.float64) / self.sr

    def envelope(self, t, attack=0.008, release=0.06):
        attack = max(attack, 1 / self.sr)
        release = max(release, 1 / self.sr)
        rise = np.sin(np.minimum(t / attack, 1) * np.pi / 2) ** 2
        fall = np.sin(np.clip((len(t) / self.sr - t) / release, 0, 1)
                      * np.pi / 2) ** 2
        return rise * fall

    def noise(self, n, low=300, high=5000):
        # Smooth spectral slopes avoid the brittle edge of raw white noise.
        x = self.rng.normal(0, 1, n)
        hz = np.fft.rfftfreq(n, 1 / self.sr)
        shape = (1 / np.sqrt(1 + (hz / high) ** 8))
        if low:
            shape *= (hz / np.maximum(hz, low)) ** 2
        x = np.fft.irfft(np.fft.rfft(x) * shape, n=n)
        return x / max(np.std(x), 1e-9)

    def voice(self, name, note=62, duration=1, decay=0.4, attack=0.006,
              release=0.07):
        t = self.clock(duration)
        f = 440 * 2 ** ((note - 69) / 12)
        env = self.envelope(t, attack, release)
        if name in ("pluck", "glass"):
            # A mallet-like fundamental with quickly damping upper partials.
            weights = [1, 0.30, 0.105, 0.035] if name == "pluck" else [1, 0.18, 0.065]
            x = np.zeros_like(t)
            for h, weight in enumerate(weights, 1):
                x += weight * np.sin(2 * np.pi * f * h * t) * np.exp(
                    -t / (decay / (1 + 0.34 * (h - 1))))
            if name == "pluck":
                x += 0.016 * self.noise(len(t), 700, 3600) * np.exp(-t / 0.017)
            return x * env / 1.22
        if name == "bass":
            x = (np.sin(2 * np.pi * f * t)
                 + 0.35 * np.sin(4 * np.pi * f * t)
                 + 0.16 * np.sin(6 * np.pi * f * t)) / 1.25
            return x * self.envelope(t, 0.022, min(0.14, duration * 0.35)) * np.exp(-t / 1.1)
        if name == "kick":
            # 61 Hz body plus a restrained upper harmonic, not sub-only bass.
            tau = 0.022
            phase = 2 * np.pi * (61 * t + 48 * tau * (1 - np.exp(-t / tau)))
            x = np.sin(phase) * np.exp(-t / 0.105)
            x += 0.10 * np.sin(2 * phase) * np.exp(-t / 0.045)
            x += 0.016 * self.noise(len(t), 800, 2300) * np.exp(-t / 0.012)
            return x * self.envelope(t, 0.0045, 0.04)
        if name in ("lock", "grain", "tap"):
            base = {"lock": 680, "grain": 1480, "tap": 420}[name]
            texture = self.noise(len(t), 650, 4200)
            x = 0.12 * texture * np.exp(-t / (0.018 if name != "grain" else 0.011))
            for ratio, weight, tail in ((1, 0.42, 0.055), (1.43, 0.22, 0.031),
                                        (2.17, 0.10, 0.018)):
                x += weight * np.sin(2 * np.pi * base * ratio * t) * np.exp(-t / tail)
            if name == "lock":
                x += 0.30 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.085)
            return x * self.envelope(t, 0.0025, 0.025)
        if name == "resonate":
            x = np.zeros_like(t)
            for ratio, weight, tail in ((1, 0.70, 0.34), (2, 0.25, 0.26),
                                        (3, 0.12, 0.17), (4, 0.035, 0.10)):
                x += weight * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / tail)
            x += 0.035 * self.noise(len(t), 500, 3300) * np.exp(-t / 0.045)
            return x * self.envelope(t, 0.012, 0.18)
        if name == "brush":
            x = self.noise(len(t), 900, 4800)
            return x * self.envelope(t, duration * 0.68, duration * 0.30) * 0.30
        raise ValueError(f"Unknown voice: {name}")

    @staticmethod
    def stereo(x, pan):
        if x.ndim == 2:
            return x
        angle = (pan + 1) * np.pi / 4
        return np.column_stack((x * np.cos(angle), x * np.sin(angle)))

    def add(self, cue_id, x, event, offset=0, gain=0.1, pan=0,
            stem="music", room=0.3, contact=False, role="response"):
        x = self.stereo(x, pan)
        target = self.events[event] + offset
        anchor = 0
        if contact:
            # A 2.5 ms energy landmark in the first 120 ms: align the audible
            # body of the synthesized contact, rather than the file boundary.
            energy = np.mean(x[:round(0.12 * self.sr)] ** 2, axis=1)
            window = max(1, round(0.0025 * self.sr))
            smoothed = np.convolve(energy, np.ones(window) / window, mode="same")
            anchor = int(np.argmax(smoothed)) / self.sr
        start = round((target - anchor) * self.sr)
        stop = start + len(x)
        if start < 0 or stop > self.n:
            raise ValueError(f"Cue outside delivery: {cue_id}, {start / self.sr}, {stop / self.sr}")
        x = (x * gain).astype(np.float32)
        self.dry[stem][start:stop] += x
        self.send[stem][start:stop] += x * room
        self.cues.append({"id": cue_id, "event": event, "offset": offset,
                          "role": "contact" if contact else role, "stem": stem,
                          "start": round(start / self.sr, 6),
                          "duration": round(len(x) / self.sr, 6),
                          "gainDb": db(gain), "pan": pan,
                          "assetAnchor": round(anchor, 6) if contact else None,
                          "anchorTime": round((start / self.sr) + anchor, 6) if contact else None,
                          "anchorMethod": "2.5 ms energy maximum in first 120 ms" if contact else None})

    def hit(self, cue_id, event, offset, voice="lock", note=62, gain=0.1,
            duration=0.23, pan=0, stem="foley", room=0.2, contact=False):
        self.add(cue_id, self.voice(voice, note, duration), event, offset, gain,
                 pan, stem, room, contact)

    def pad(self, chord, index):
        t = self.clock(chord["duration"])
        output = np.zeros((len(t), 2))
        notes = chord["notes"]
        for i, note in enumerate(notes):
            f = 440 * 2 ** ((note - 69) / 12)
            # No detuned oscillators: stable harmonics and slow, shallow breath.
            x = (np.sin(2 * np.pi * f * t + 0.27 * i)
                 + 0.19 * np.sin(4 * np.pi * f * t + 0.43 * i)
                 + 0.055 * np.sin(6 * np.pi * f * t + 0.19 * i))
            x *= 0.97 + 0.03 * np.sin(2 * np.pi * 0.16 * t + i)
            pan = (i / max(len(notes) - 1, 1) - 0.5) * 0.68
            output += self.stereo(x, pan)
        output /= math.sqrt(len(notes)) * 1.28
        output *= self.envelope(t, chord["attack"], chord["release"])[:, None]
        self.add(f"harmony-{index:02d}", output, chord["event"],
                 chord["offset"], chord["gain"], room=0.42)

    def compose(self):
        # All section anchors come from sound-plan.json, shared with picture.
        for contact in self.plan["contacts"]:
            self.hit(contact["id"], contact["event"], 0, contact["voice"],
                     contact["note"], contact["gain"], contact["duration"],
                     contact["pan"], contact=True, room=0.32)
        for phrase in self.plan["notePhrases"]:
            for i, (offset, note, velocity) in enumerate(phrase["notes"]):
                pan = phrase["panWidth"] * (-0.68, 0.38, 0.75, -0.18)[i % 4]
                x = self.voice(phrase["voice"], note, phrase["duration"], phrase["decay"])
                self.add(f"{phrase['id']}-{i:02d}", x, phrase["event"], offset,
                         phrase["gain"] * velocity, pan, room=0.46)
        for i, chord in enumerate(self.plan["chords"]):
            self.pad(chord, i)

        # Grain traces the drawing; irregular spaces are intentional.
        for i, at in enumerate((0.29, 0.93, 1.54, 2.20, 3.14)):
            self.hit(f"line-point-{i}", "first-line", at, "grain",
                     gain=(0.07, 0.08, 0.065, 0.075, 0.06)[i],
                     duration=0.12, pan=(-0.4, 0.1, 0.35, -0.18, 0.24)[i])
        # A 3+2+2 pulse becomes more coherent as the ribs and core connect.
        for event, offsets, scale in (
                ("structure-begins", (0.75, 1.5, 2.5, 3.5, 4.25, 5.0, 6.0), 0.105),
                ("optical-core", (0.5, 2.0, 3.5, 6.25), 0.12)):
            for i, at in enumerate(offsets):
                self.hit(f"{event}-mechanism-{i}", event, at,
                         "tap" if i % 3 else "lock", gain=scale * (0.65 if i % 2 else 1),
                         note=57 if i % 2 else 62, pan=(-0.22, 0.19, 0.08)[i % 3])
        # The first low musical register arrives with material, at 18 seconds.
        for i, (at, note, strength) in enumerate(((0, 38, 1), (2.5, 45, 0.7),
                                                (3.0, 43, 0.9), (4.5, 50, 0.6))):
            x = self.voice("bass", note, 0.70)
            self.add(f"material-bass-{i}", x, "surface-handoff", at,
                     gain=0.19 * strength, room=0.035)
        for i, at in enumerate((0.5, 1.25, 2.5, 3.5, 4.25)):
            self.hit(f"material-touch-{i}", "surface-handoff", at, "tap",
                     gain=0.085, pan=(-0.2, 0.2)[i % 2])
        self.hit("surface-air", "surface-handoff", -0.48, "brush", gain=0.09,
                 duration=0.92, pan=0.12, room=0.55)
        self.hit("reveal-inhale", "finished-passage", -0.63, "brush", gain=0.075,
                 duration=0.65, pan=-0.05, room=0.35)

        # Five authored harmony changes share a related, syncopated pocket.
        # The soft contact layer replaces a harsh clap or rattling hi-hat loop.
        roots = (38, 35, 43, 42, 45)
        for bar, root in enumerate(roots):
            for i, at in enumerate((0, 0.75, 1.375)):
                offset = bar * 2 + at
                self.hit(f"drive-kick-{bar}-{i}", "finished-passage", offset, "kick",
                         gain=0.34 * (1, 0.74, 0.86)[i], duration=0.34,
                         stem="music", room=0.018)
                bass_note = root if i != 2 else root + 7
                self.add(f"drive-bass-{bar}-{i}", self.voice("bass", bass_note, 0.45),
                         "finished-passage", offset + 0.07, gain=0.24 * (1, 0.72, 0.77)[i],
                         room=0.025)
            for i, at in enumerate((0.5, 1.5)):
                self.hit(f"drive-contact-{bar}-{i}", "finished-passage", bar * 2 + at,
                         "tap", gain=0.195 * (0.87, 1)[i], duration=0.22,
                         pan=(-0.12, 0.12)[i], stem="music", room=0.30)
            for i, at in enumerate((0.25, 0.875, 1.25, 1.75)):
                self.hit(f"drive-grain-{bar}-{i}", "finished-passage", bar * 2 + at,
                         "grain", gain=0.06 * (0.62, 1, 0.70, 0.82)[i],
                         duration=0.10, pan=(-0.34, 0.27, -0.18, 0.35)[i],
                         stem="music", room=0.2)
        self.add("dominant-turn", self.voice("bass", 45, 0.68), "finished-passage", 10,
                 gain=0.18, room=0.025)
        self.add("tonic-foundation", self.voice("bass", 38, 2.2), "hero-landing", 0,
                 gain=0.23, room=0.055)

    def room(self, source):
        # Finite, damped reflections; source tails are inside the delivery.
        taps = ((0.043, 0.18), (0.071, 0.15), (0.127, 0.13), (0.173, 0.11),
                (0.229, 0.09), (0.307, 0.075), (0.389, 0.062), (0.491, 0.052),
                (0.617, 0.040), (0.761, 0.030), (1.013, 0.020), (1.273, 0.012),
                (1.487, 0.007))
        index = np.arange(61) - 30
        kernel = np.sinc(2 * 3200 / self.sr * index) * np.hanning(61)
        kernel /= kernel.sum()
        filtered = np.column_stack([np.convolve(source[:, c], kernel, "same")
                                    for c in range(2)]).astype(np.float32)
        wet = np.zeros_like(source)
        for i, (delay, gain) in enumerate(taps):
            samples = round(delay * self.sr)
            shifted = filtered[:-samples]
            if i % 2:
                shifted = shifted[:, ::-1]
            wet[samples:] += shifted * gain
        return wet

    def finish(self):
        # The longest finite reflection plus filter support must fit, even for
        # tails far below audibility. Do not silently trim a too-long source.
        room_tail = 1.487 + 30 / self.sr
        if max(cue["start"] + cue["duration"] for cue in self.cues) + room_tail > self.n / self.sr:
            raise ValueError("An authored source plus its complete room tail exceeds the delivery")
        stems = {key: self.dry[key] + self.room(self.send[key]) * self.plan["mix"][key + "Room"]
                 for key in self.dry}
        t = self.clock(self.plan["duration"])
        fade = self.plan["mix"]
        end = np.cos(np.clip((t - fade["finalFadeStart"]) /
                            (fade["finalFadeEnd"] - fade["finalFadeStart"]), 0, 1) * np.pi / 2) ** 2
        end[t >= fade["finalFadeEnd"]] = 0
        for key in stems:
            stems[key] *= end[:, None]
        mix = stems["music"] + stems["foley"]
        peak = max(float(np.max(np.abs(value))) for value in [mix, *stems.values()])
        ceiling = 10 ** (self.plan["mix"]["samplePeakCeilingDb"] / 20)
        gain = min(1.0, ceiling / max(peak, 1e-12))
        for key in stems:
            stems[key] *= gain
        mix *= gain
        return mix, stems, gain


def pcm16(x):
    return np.rint(np.clip(x, -1, 1) * 32767).astype("<i2")


def write_wave(path, data, sample_rate):
    with wave.open(str(path), "wb") as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(sample_rate)
        output.writeframes(pcm16(data).tobytes())


def measure(data, sample_rate):
    # Quantize first: these describe the delivered PCM, not an in-memory proxy.
    signal = pcm16(data).astype(np.float64) / 32768
    amplitude = np.max(np.abs(signal), axis=1)
    active = np.flatnonzero(amplitude > 10 ** (-65 / 20))
    rms = np.sqrt(np.mean(signal ** 2))
    mono = np.mean(signal, axis=1)
    return {"samplePeakDbfs": db(np.max(amplitude)), "rmsDbfs": db(rms),
            "channelRmsDbfs": [db(x) for x in np.sqrt(np.mean(signal ** 2, axis=0))],
            "dc": [round(float(x), 9) for x in np.mean(signal, axis=0)],
            "stereoCorrelation": round(float(np.corrcoef(signal.T)[0, 1]), 6),
            "monoRmsRelativeDb": db(np.sqrt(np.mean(mono ** 2)) / max(rms, 1e-12)),
            "nonSilentThresholdDbfs": -65,
            "firstAboveThreshold": round(float(active[0]) / sample_rate, 6) if len(active) else None,
            "lastAboveThreshold": round(float(active[-1]) / sample_rate, 6) if len(active) else None,
            "clippedSamples": int(np.count_nonzero(np.abs(signal) >= 32767 / 32768)),
            "firstSample": signal[0].tolist(), "lastSample": signal[-1].tolist()}


def loudness(path):
    if not shutil.which("ffmpeg"):
        return {"status": "not measured", "reason": "FFmpeg is unavailable"}
    result = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path),
                             "-af", "ebur128=peak=true", "-f", "null", "-"],
                            capture_output=True, text=True, timeout=90)
    summary = result.stderr.rsplit("Summary:", 1)[-1]
    values = {}
    for key, pattern in (("integratedLufs", r"I:\s*([+-]?[\d.]+) LUFS"),
                         ("loudnessRangeLu", r"LRA:\s*([+-]?[\d.]+) LU"),
                         ("truePeakDbtp", r"Peak:\s*([+-]?[\d.]+) dBFS")):
        found = re.search(pattern, summary)
        if found:
            values[key] = float(found.group(1))
    return {"status": "measured" if len(values) == 3 and result.returncode == 0 else "failed",
            "method": "FFmpeg ebur128=peak=true, rendered PCM mix", **values}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--plan", type=Path, default=Path(__file__).with_name("sound-plan.json"))
    parser.add_argument("--no-stems", action="store_true")
    args = parser.parse_args()
    plan = load_plan(args.plan)
    score = Score(plan)
    score.compose()
    mix, stems, gain = score.finish()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    write_wave(args.output, mix, score.sr)
    stem_paths = {}
    if not args.no_stems:
        for key, data in stems.items():
            path = args.output.with_name(args.output.stem + "." + key + ".wav")
            write_wave(path, data, score.sr)
            stem_paths[key] = str(path)
    section_levels = []
    for section in plan["sections"]:
        start = score.events[section["event"]]
        stop = score.events[section["endEvent"]]
        excerpt = mix[round(start * score.sr):round(stop * score.sr)]
        section_levels.append({"event": section["event"], "start": start, "end": stop,
                               "rmsDbfs": db(np.sqrt(np.mean(excerpt ** 2))),
                               "peakDbfs": db(np.max(np.abs(excerpt)))})
    report = {"title": plan["title"], "output": str(args.output), "stems": stem_paths,
              "duration": len(mix) / score.sr, "sampleRate": score.sr, "channels": 2,
              "pictureFps": plan["fps"], "completeFiniteRoomTailWithinDelivery": True,
              "visualPlan": plan["visualPlanEvidence"],
              "encoding": "PCM16", "seed": plan["seed"], "cueCount": len(score.cues),
              "masterAttenuationDb": db(gain), "pcm": measure(mix, score.sr),
              "loudness": loudness(args.output), "sections": section_levels,
              "sha256": hashlib.sha256(args.output.read_bytes()).hexdigest(),
              "sourceRights": plan["brief"]["source"],
              "musicFoleyRecombination": "Stems share the same attenuation; their float sum is the mix before independent PCM rounding.",
              "technicalReview": "Measured render; encoded-delivery inspection remains a separate check.",
              "listeningReview": {"status": "pending", "evidence": "No audio audition claimed.",
                                  "remaining": plan["review"]["remaining"]},
              "events": plan["events"], "cues": score.cues}
    report_path = args.output.with_suffix(".report.json")
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"output": str(args.output), "report": str(report_path),
                      "stems": stem_paths, "duration": report["duration"],
                      "cueCount": report["cueCount"], "pcm": report["pcm"],
                      "loudness": report["loudness"], "sections": section_levels,
                      "listeningReview": "pending"}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
