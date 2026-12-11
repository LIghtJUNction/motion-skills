"""Set STRUDEL_BUNDLE and CHROMIUM to include offline integration tests."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import wave

SCRIPT = Path(__file__).with_name("strudel_render.py")


class StrudelCLI(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.score = Path(tmp.name) / "test.strudel"
        self.wav = self.score.with_suffix(".wav")
        self.events = self.score.with_suffix(".json")

    def invoke(self, *args, score=None):
        cmd = [sys.executable]
        if score is None:
            cmd.append("-S")  # CLI validation works without site packages.
        else:
            self.score.write_text("setcps(0.5)\n" + score, encoding="utf8")
        return subprocess.run([*cmd, SCRIPT, self.score, self.wav, "--seconds", *args],
                              capture_output=True, text=True, timeout=45)

    def test_invalid_duration(self):
        for value in ["0", "-1", "inf", "nan"]:
            with self.subTest(seconds=value):
                result = self.invoke(value)
                self.assertEqual(result.returncode, 2)
                self.assertIn("finite and positive", result.stderr)

    def test_distinct_paths(self):
        for path in [self.wav, self.score]:
            with self.subTest(path=path):
                result = self.invoke("2", "--events", path)
                self.assertEqual(result.returncode, 2)
                self.assertIn("distinct paths", result.stderr)

    @unittest.skipUnless(os.getenv("STRUDEL_BUNDLE") and os.getenv("CHROMIUM"),
                         "set STRUDEL_BUNDLE and CHROMIUM to render")
    def test_offline_audio(self):
        for pattern, reason in [('note("c4").gain(0)', "Silent render"),
                                ('note("c4").cps("1 2")', "Use one setcps")]:
            with self.subTest(pattern=pattern):
                result = self.invoke("2", score=pattern)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(reason, result.stderr)
                self.assertFalse(self.wav.exists() or self.events.exists())
        result = self.invoke("2", score='note("c4 d4 e4 f4").s("sine").gain(.25)')
        self.assertEqual(result.returncode, 0, result.stderr)
        events = json.loads(self.events.read_text(encoding="utf8"))
        self.assertEqual([e["time"] for e in events], [0, .5, 1, 1.5])
        self.assertEqual([e["duration"] for e in events], [.5] * 4)
        with wave.open(str(self.wav)) as f:
            self.assertEqual((f.getnchannels(), f.getsampwidth()), (2, 2))
            self.assertEqual((f.getframerate(), f.getnframes()), (48000, 96000))
            self.assertTrue(any(f.readframes(96000)))
