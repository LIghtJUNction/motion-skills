"""Run python3 tools/test_rain.py for an offline wet-glass integration check."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / "skills/scientific-macro-cinema/scripts"
RENDER = SCRIPTS / "render-rain.py"


class RainTest(unittest.TestCase):
    def test_glass(self):
        with tempfile.TemporaryDirectory() as folder:
            plate = Path(folder) / "lamp.ppm"
            movie = plate.with_suffix(".mp4")
            # A dark and a bright band make the clearing measurable with no source assets.
            plate.write_bytes(b"P6\n640 360\n255\n" + (bytes([18]) * 320 * 3 + bytes([198]) * 320 * 3) * 360)
            base = [sys.executable, RENDER, plate, movie, "--seconds", "3", "--width", "640", "--fps", "12"]
            for flags in (["--rain", "nan"], ["--wipe", "3"], ["--bolt", ".2", ".4"]):
                result = subprocess.run(base + flags, capture_output=True)
                self.assertEqual(result.returncode, 2)
                self.assertFalse(movie.exists())
            subprocess.run(base + ["--wipe", ".5", "--flash", "2.25", "--distance", "80", "--waterline", ".84",
                                  "--waves", "--beacon", ".25", ".4", "--bolt", ".63", ".8", "--sound"],
                           check=True, env=dict(os.environ, OMP_NUM_THREADS="2"))
            streams = json.loads(subprocess.check_output([
                "ffprobe", "-v", "error", "-show_streams", "-of", "json", movie]))["streams"]
            self.assertEqual([(s["codec_type"], s["codec_name"]) for s in streams],
                             [("video", "h264"), ("audio", "aac")])
            self.assertEqual((int(streams[0]["nb_frames"]), int(streams[1]["sample_rate"])), (36, 48000))
            pixels = subprocess.check_output([
                "ffmpeg", "-v", "error", "-i", movie, "-vf", "scale=160:90:flags=area",
                "-f", "rawvideo", "-pix_fmt", "gray", "-"])
            frames = [pixels[i:i + 14400] for i in range(0, len(pixels), 14400)]
            self.assertEqual(len(frames), 36)
            self.assertNotEqual(frames[0], frames[4])
            self.assertGreater(sum(frames[27]), sum(frames[25]) + 14400 * 8)

            def edge(frame):
                return sum(frame[x + 4] - frame[x] for x in range(78, len(frame), 160))

            self.assertGreater(edge(frames[24]), 1.3 * edge(frames[0]))
            before = movie.read_bytes()
            self.assertEqual(subprocess.run(base, capture_output=True).returncode, 2)
            self.assertEqual(movie.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
