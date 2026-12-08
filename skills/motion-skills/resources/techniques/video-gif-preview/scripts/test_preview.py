"""Focused real-media checks for byte budgets, timing, palettes and transparent motion."""
import argparse
import hashlib
import importlib.util
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from gif_container import inspect_bytes, inspect_file

spec = importlib.util.spec_from_file_location("gif_preview", HERE / "video-gif-preview.py")
preview = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preview)


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg and ffprobe are required")
class ActualPreviews(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temporary = tempfile.TemporaryDirectory(prefix="video-gif-preview-test-")
        cls.root = Path(cls.temporary.name)
        cls.source = cls.root / "moving-alpha.mov"
        frames = []
        for index in range(4):
            pixels = bytearray(32 * 32 * 4)
            for y in range(8, 24):
                for x in range(index * 4, index * 4 + 8):
                    offset = (y * 32 + x) * 4
                    pixels[offset:offset + 4] = bytes((255, 80 + 20 * index, 40, 255))
            frames.append(bytes(pixels))
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pixel_format", "rgba",
                        "-video_size", "32x32", "-framerate", "4", "-i", "pipe:0", "-c:v", "qtrle", str(cls.source)],
                       input=b"".join(frames), check=True, capture_output=True, timeout=30)

    @classmethod
    def tearDownClass(cls):
        cls.temporary.cleanup()

    def options(self, name, **overrides):
        values = dict(input=self.source, output=self.root / name, start=0, duration=1, width=32, fps=4,
                      palette="global", colors=32, dither="none", bayer_scale=None, palette_stats="full",
                      background="transparent", alpha_threshold=128, crop=None, loop="infinite", hold_last=0,
                      max_bytes=100000)
        values.update(overrides)
        return argparse.Namespace(**values)

    def test_transparent_motion_survives_both_palette_policies(self):
        for mode in ("global", "per-frame"):
            with self.subTest(palette=mode):
                result = preview.convert(self.options(mode + ".gif", palette=mode))
                info = result["gif"]
                self.assertEqual(info["decoded_frames"], 4)
                self.assertEqual(info["distinct_decoded_frames"], 4)
                self.assertEqual(info["duration_seconds"], 1)
                self.assertEqual(info["loop_count"], 0)
                self.assertEqual(info["transparent_pixels_by_frame"], [896] * 4)
                self.assertEqual(info["disposal_counts"]["2"], 4)
                self.assertTrue(all(frame["active_palette_entries"] >= 2 for frame in info["frame_metadata"]))

    def test_opaque_crop_once_loop_and_quantized_final_hold(self):
        result = preview.convert(self.options("cropped.gif", crop="4,2,24,28", width=48, fps=3,
                                              background="ffffff", loop="once", hold_last=0.25,
                                              dither="bayer", bayer_scale=3))
        info = result["gif"]
        self.assertEqual((info["width"], info["height"], info["frames"]), (48, 56, 3))
        self.assertEqual(info["duration_seconds"], 1.25)
        self.assertIsNone(info["loop_count"])
        self.assertEqual(info["transparent_pixels_by_frame"], [0, 0, 0])
        self.assertEqual(sum(frame["delay_cs"] for frame in info["frame_metadata"]), 125)
        self.assertEqual(info["sha256"], hashlib.sha256(Path(result["output"]).read_bytes()).hexdigest())

    def test_budget_failure_preserves_source_and_writes_no_final_artifact(self):
        before = self.source.read_bytes()
        options = self.options("over-budget.gif", max_bytes=20)
        with self.assertRaises(preview.BudgetExceeded) as failure:
            preview.convert(options)
        self.assertGreater(failure.exception.result["bytes"], 20)
        self.assertFalse(failure.exception.result["output_written"])
        self.assertFalse(options.output.exists())
        self.assertFalse(options.output.with_suffix(".preview.json").exists())
        self.assertFalse(list(self.root.glob(".over-budget-*")))
        self.assertEqual(self.source.read_bytes(), before)
        with self.assertRaisesRegex(ValueError, "new path"):
            preview.convert(self.options("unused.gif", output=self.source))

    def test_raw_byte_inspection_rejects_corrupt_structure_and_budget(self):
        result = preview.convert(self.options("valid-for-parser.gif"))
        path = Path(result["output"])
        data = path.read_bytes()
        for broken in (b"<html>not a gif</html>", data[:-1], data + b"ignored tail"):
            with self.subTest(size=len(broken)), self.assertRaises(ValueError):
                inspect_bytes(broken)
        bad_disposal = bytearray(data)
        control = data.index(b"\x21\xf9\x04")
        bad_disposal[control + 3] = (bad_disposal[control + 3] & ~28) | 28
        with self.assertRaisesRegex(ValueError, "disposal"):
            inspect_bytes(bytes(bad_disposal))
        with self.assertRaisesRegex(ValueError, "budget"):
            inspect_file(path, len(data) - 1)


if __name__ == "__main__":
    unittest.main()
