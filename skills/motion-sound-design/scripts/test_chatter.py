"""Exercise the nonverbal dialogue clock with a switch and its shadow."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
import wave
from array import array
from pathlib import Path

import chatter


def exchange():
    return {
        "seconds": .75,
        "lines": [
            dict(id="click", actor="switch", voice="skip", intent="ask",
                 at=.05, span=.31, beats=3, hz=400, pan=-.38),
            dict(id="fade", actor="shadow", voice="round", intent="mutter",
                 at=.45, span=.30, beats=2, hz=220, pan=.28,
                 notes=[[0, .10, 245, .12], [.14, .16, 186, -.28]]),
        ],
    }


class ChatterTest(unittest.TestCase):
    def test_sample_clock(self):
        frames, notes = chatter.plan(exchange())
        self.assertEqual(frames, 36000)
        self.assertEqual([n["index"] for n in notes], [0, 1, 2, 0, 1])
        self.assertEqual((notes[0]["start"], notes[2]["stop"]), (2400, 17280))
        self.assertTrue(all(a["stop"] < b["start"] for a, b in zip(notes, notes[1:])))
        self.assertEqual([(n["start"], n["stop"], n["hz"]) for n in notes[3:]],
                         [(21600, 26400, 245), (28320, frames, 186)])

    def test_order_and_interruptions(self):
        data = exchange()
        first, reply = data["lines"]
        reply.update(at=.25)
        chatter.plan(data)  # Two actors can speak at once.
        reply.update(actor=first["actor"])
        with self.assertRaises(ValueError):
            chatter.plan(data)
        reply.update(at=.36)  # An exact handoff is legal.
        chatter.plan(data)
        data["lines"].reverse()
        with self.assertRaises(ValueError):
            chatter.plan(data)

    def test_bad_input(self):
        for patch in (dict(voice="unknown"), dict(intent=""), dict(hz=float("nan")),
                      dict(beats=True), dict(beats=0), dict(pan=1.1), dict(gain=-1),
                      dict(id="fade"), dict(actor=" "), dict(at=-.01), dict(at=.60),
                      dict(at=.6, beats=1, notes=[[0, .09, 380, .08]]),
                      dict(span=.07), dict(notes=[]), dict(notes=[[0]]*3),
                      dict(beats=1, notes=[[.25, .1, 230, 0]])):
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                data = exchange()
                data["lines"][0].update(patch)
                chatter.plan(data)

    def test_pcm_and_animation(self):
        with tempfile.TemporaryDirectory() as folder:
            wav, cues = Path(folder)/"take.wav", Path(folder)/"motion.json"
            chatter.render(exchange(), wav, cues)
            info = json.loads(cues.read_text(encoding="utf-8"))
            with wave.open(str(wav), "rb") as f:
                self.assertEqual(f.getparams()[:4], (2, 2, 48000, 36000))
                samples = array("h", f.readframes(f.getnframes()))
            if sys.byteorder != "little":
                samples.byteswap()
            self.assertEqual(len(samples), info["frames"]*2)
            self.assertEqual(info["rate"], 48000)
            self.assertLessEqual(max(map(abs, samples)), round(32767*.88))
            last = 0
            for n in info["notes"]:
                start, stop = n["start"], n["stop"]
                self.assertTrue(start <= n["anchor"] < stop)
                self.assertTrue(0 < n["attack"] < stop-start)
                self.assertFalse(any(samples[2*last:2*start+2]))
                self.assertFalse(any(samples[2*stop-2:2*stop]))
                left, right = [sum(map(abs, samples[2*start+i:2*stop:2])) for i in (0, 1)]
                self.assertGreater(min(left, right), 0)
                self.assertEqual(left > right, n["pan"] < 0)
                last = stop
            second = Path(folder)/"repeat.wav"
            chatter.render(exchange(), second, Path(folder)/"repeat.json")
            self.assertEqual(wav.read_bytes(), second.read_bytes())
            self.assertEqual(cues.read_bytes(), (Path(folder)/"repeat.json").read_bytes())

    def test_cli_protects_plan(self):
        self.check_alias(False)

    def test_cli_rejects_hard_link(self):
        self.check_alias(True)

    def check_alias(self, hard_link):
        with tempfile.TemporaryDirectory() as folder:
            src = Path(folder)/"script.json"
            src.write_text(json.dumps(exchange()), encoding="utf-8")
            original = src.read_bytes()
            dest = src
            if hard_link:
                dest = Path(folder)/"alias.wav"
                try:
                    os.link(src, dest)
                except OSError:
                    self.skipTest("Temporary volume does not support hard links")
            process = subprocess.run([sys.executable, "-B", chatter.__file__,
                                      str(src), str(dest), str(Path(folder)/"cues.json")],
                                     capture_output=True)
            self.assertNotEqual(process.returncode, 0)
            self.assertNotIn(b"Traceback", process.stderr)
            self.assertEqual(src.read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
