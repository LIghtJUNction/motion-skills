import array
import importlib.util
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import wave

SCRIPT = Path(__file__).with_name("reference-audio.py")
SPEC = importlib.util.spec_from_file_location("reference_audio", SCRIPT)
reference = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(reference)
RATE = 48000
AVAILABLE = shutil.which("ffmpeg") and shutil.which("ffprobe")


def make_wav(path, duration, signal, channels=2):
    values = array.array("h")
    for index in range(round(duration * RATE)):
        frame = signal(index / RATE)
        values.extend(round(max(-1, min(1, value)) * 32767) for value in frame[:channels])
    if sys.byteorder != "little":
        values.byteswap()
    with wave.open(str(path), "wb") as output:
        output.setparams((channels, 2, RATE, 0, "NONE", "not compressed"))
        output.writeframes(values.tobytes())


@unittest.skipUnless(AVAILABLE, "FFmpeg and FFprobe are required")
class ReferenceAudioTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="reference audio ")
        self.root = Path(self.temporary.name)

    def tearDown(self):
        self.temporary.cleanup()

    def test_level_brightness_and_stereo_changes_remain_distinguishable(self):
        def signal(t):
            if t >= 4:
                return (0, 0)
            amplitude = 0.15 if t < 1 else 0.3
            frequency = 500 if t < 2 else 3000
            phase = 2 * math.pi * frequency * t
            return (amplitude * math.sin(phase), amplitude * (math.cos(phase) if t >= 3 else math.sin(phase)))
        path = self.root / "controlled changes.wav"
        make_wav(path, 4.25, signal)
        report = reference.analyze(path)
        quiet, louder, brighter, wider, tail = report["sections"]
        self.assertAlmostEqual(louder["rms_dbfs"] - quiet["rms_dbfs"], 6.0206, places=2)
        self.assertAlmostEqual(louder["spectrum"]["centroid_hz_mean"], quiet["spectrum"]["centroid_hz_mean"], delta=5)
        self.assertAlmostEqual(brighter["rms_dbfs"], louder["rms_dbfs"], places=2)
        self.assertGreater(brighter["spectrum"]["centroid_hz_mean"], louder["spectrum"]["centroid_hz_mean"] * 5)
        self.assertGreater(brighter["spectrum"]["rolloff_hz_mean"], louder["spectrum"]["rolloff_hz_mean"] * 5)
        self.assertAlmostEqual(wider["rms_dbfs"], brighter["rms_dbfs"], places=2)
        self.assertAlmostEqual(wider["spectrum"]["centroid_hz_mean"], brighter["spectrum"]["centroid_hz_mean"], delta=5)
        self.assertAlmostEqual(brighter["stereo"]["correlation"], 1, places=6)
        self.assertAlmostEqual(brighter["stereo"]["side_energy_fraction"], 0, places=6)
        self.assertAlmostEqual(wider["stereo"]["correlation"], 0, places=4)
        self.assertAlmostEqual(wider["stereo"]["side_energy_fraction"], 0.5, places=4)
        self.assertEqual(tail["sample_count"], 12000)
        self.assertEqual(tail["start_sample"], 192000)
        self.assertEqual(tail["end_sample"], 204000)
        self.assertIsNone(tail["rms_dbfs"])
        self.assertIsNone(tail["spectrum"]["centroid_hz_mean"])
        self.assertTrue(tail["digital_silence"])
        self.assertEqual(report["decoded_sample_count"], 204000)
        self.assertEqual(report["listening_review"], "not-reviewed")
        json.dumps(report, allow_nan=False)

    def test_short_mono_section_reports_no_stereo_or_spectral_claim(self):
        path = self.root / "short mono.wav"
        make_wav(path, 0.03, lambda t: (0.2 * math.sin(2 * math.pi * 1000 * t),), channels=1)
        result = reference.analyze(path, 0.2)
        self.assertEqual(result["channels"], 1)
        self.assertEqual(result["decoded_sample_count"], 1440)
        self.assertIsNone(result["sections"][0]["stereo"])
        self.assertGreater(result["sections"][0]["rms"], 0.1)
        self.assertEqual(result["sections"][0]["spectrum"]["nonzero_channel_windows"], 0)
        self.assertIsNone(result["sections"][0]["spectrum"]["centroid_hz_mean"])

    def test_silence_cli_is_finite_json(self):
        path = self.root / "silence.wav"
        make_wav(path, 1.1, lambda t: (0, 0))
        process = subprocess.run([sys.executable, str(SCRIPT), "--media", str(path), "--section-seconds", "0.5"], text=True, capture_output=True, check=True)
        result = json.loads(process.stdout, parse_constant=lambda value: self.fail("Nonfinite JSON: " + value))
        self.assertEqual([item["sample_count"] for item in result["sections"]], [24000, 24000, 4800])
        for item in result["sections"]:
            self.assertIsNone(item["rms_dbfs"])
            self.assertIsNone(item["sample_peak_dbfs"])
            self.assertIsNone(item["stereo"]["correlation"])
            self.assertIsNone(item["spectrum"]["rolloff_hz_mean"])

    def test_presentation_start_does_not_move_decoded_sample_zero(self):
        source = self.root / "source.wav"
        output = self.root / "shifted.mka"
        make_wav(source, 1, lambda t: (0.2 * math.sin(2 * math.pi * 1000 * t),), channels=1)
        subprocess.run(["ffmpeg", "-v", "error", "-itsoffset", "1.25", "-i", str(source), "-c:a", "pcm_s16le", str(output)], check=True, capture_output=True)
        result = reference.analyze(output)
        self.assertAlmostEqual(float(result["audio_stream"]["start_time"]), 1.25, places=2)
        self.assertEqual(result["sections"][0]["start_seconds"], 0)
        self.assertEqual(result["decoded_sample_count"], RATE)
        self.assertAlmostEqual(result["sections"][0]["spectrum"]["centroid_hz_mean"], 1000, delta=25)

    def test_missing_audio_and_invalid_section_are_errors(self):
        output = self.root / "picture-only.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=32x32:r=10:d=0.2", "-an", "-c:v", "libx264", str(output)], check=True, capture_output=True)
        with self.assertRaisesRegex(ValueError, "no audio stream"):
            reference.analyze(output)
        for invalid in (0, -1, float("inf"), float("nan"), True):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                reference.analyze(output, invalid)


if __name__ == "__main__":
    unittest.main()
