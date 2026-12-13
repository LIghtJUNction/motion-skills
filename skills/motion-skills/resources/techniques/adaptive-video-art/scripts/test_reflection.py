"""Synthetic rim, visibility and alignment checks. No external footage."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

try:
    import numpy as np
except ImportError:
    np = None
else:
    from reflection import Oval, guide_at, reflect, track_rim


def dial(oval, size=(112, 156)):
    y, x = np.indices(size)
    dx, dy = x - oval.x, y - oval.y
    c, s = np.cos(oval.angle), np.sin(oval.angle)
    r = np.hypot((c * dx + s * dy) / oval.rx, (c * dy - s * dx) / oval.ry)
    shade = 34 + 170 * np.clip(0.5 + (r - 1) * oval.ry, 0, 1)
    return np.repeat(shade[..., None].astype(np.uint8), 3, axis=2)


@unittest.skipUnless(np is not None, "optional NumPy compositor")
class Registration(unittest.TestCase):
    def test_partial_occlusion_and_subpixel_correction(self):
        keys = {0: Oval(52, 57, 25, 18, -0.4), 12: Oval(101, 56, 31, 21, 0.6)}
        for i in range(13):
            guess = guide_at(keys, i)
            true = guess._replace(x=guess.x + 2.3, y=guess.y - 1.2, rx=guess.rx + 1)
            plate = dial(true)
            visible = np.ones(plate.shape[:2])
            visible[:42] = 0
            plate[:42] = 12
            fit, q = track_rim(plate, guess, search=5, contrast=0.18, visible=visible)
            self.assertGreater(q, 0.0)
            np.testing.assert_allclose(fit, true, atol=0.5)

    def test_gaps_loss_and_reacquisition(self):
        pos = Oval(80, 52, 32, 22)
        keys = {1: pos, 4: None, 6: pos}
        for i in (0, 2, 4, 5, 7):
            self.assertIsNone(guide_at(keys, i))
        frame = dial(pos)
        noise = np.random.default_rng(71).integers(256, size=frame.shape, dtype=np.uint8)
        for invalid in (np.full_like(frame, 130), noise, 255 - frame, dial(pos._replace(x=115))):
            self.assertEqual(track_rim(invalid, pos, search=6, contrast=0.1), (None, 0))
        mask = np.ones(frame.shape[:2])
        mask[:60] = 0
        self.assertEqual(track_rim(frame, pos, search=6, contrast=0.1, visible=mask), (None, 0))
        self.assertEqual(track_rim(frame, guide_at(keys, 6), search=6, contrast=0.1)[1], 1)

    def test_rotation_highlight_and_foreground(self):
        plate = np.zeros((31, 61, 3), dtype=np.uint8)
        plate[14, 30] = 240
        visible = np.ones(plate.shape[:2])
        visible[15, 30] = 0
        texture = np.zeros((21, 21, 3), dtype=np.uint8)
        texture[:, :10, 0] = 255
        texture[:, 10:, 1] = 255
        params = dict(amount=1, highlights=(0.2, 0.6), visible=visible)
        out = reflect(plate, texture, Oval(30, 15, 10, 6, np.pi / 2), **params)
        self.assertEqual(out[10, 30].tolist(), [255, 0, 0])
        self.assertEqual(out[20, 30].tolist(), [0, 255, 0])
        for y, x in ((14, 30), (15, 30), (15, 38)):
            np.testing.assert_array_equal(out[y, x], plate[y, x])
        for pose in (None, Oval(-24, 15, 10, 6)):
            np.testing.assert_array_equal(reflect(plate, texture, pose, **params), plate)
        cropped = reflect(plate, texture, Oval(0, 15, 10, 6), **params)
        self.assertEqual(cropped[15, 0, 1], 255)
        self.assertEqual(plate[15, 0, 1], 0)

    def test_curvature_and_linear_interpolation(self):
        plate = np.zeros((23, 31, 3), dtype=np.uint8)
        stripe = np.zeros((21, 21, 3), dtype=np.uint8)
        stripe[:, 15:] = 255
        params = dict(amount=1, highlights=(0.4, 0.9))
        flat = reflect(plate, stripe, Oval(15.5, 11, 10, 10), **params)
        self.assertEqual(flat[11, 20, 0], 188)
        bowed = reflect(plate, stripe, Oval(15.5, 11, 10, 10), curvature=0.8, **params)
        self.assertEqual(bowed[11, 20, 0], 0)
        self.assertEqual(bowed[11, 24, 0], 255)

    def test_invalid_tracking_inputs(self):
        plate = np.zeros((31, 61, 3), dtype=np.uint8)
        for pose in (Oval(10, 15, 5, 12), Oval(10, 15, -14, 12), Oval(10, np.nan, 10, 12)):
            with self.assertRaises(ValueError):
                track_rim(plate, pose, search=4, contrast=0.1)
        with self.assertRaises(ValueError):
            track_rim(plate, Oval(10, 15, 10, 12), search=4, contrast=0.1, visible=[[1]])


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg required")
class AlignedInputs(unittest.TestCase):
    def test_nonzero_start_cut_and_short_layer(self):
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            for name, offset, count in (("plate", 0, 8), ("insert", 50, 8),
                                        ("visibility", 100, 8), ("short", 0, 4)):
                data = b"".join(bytes([offset + i * 10]) * (64 * 48) for i in range(count))
                subprocess.run(["ffmpeg", "-v", "error", "-f", "rawvideo", "-s", "64x48",
                                "-pix_fmt", "gray", "-r", "8", "-i", "pipe:0", "-c:v", "ffv1",
                                root / (name + ".mkv")], input=data, check=True, timeout=20)
            (root / "recipe.py").write_text("""
def process_frame(frame, index, time, context):
    assert context["shot_index"] == index // 2
    for name, offset, size in (("insert", 50, 3), ("visibility", 100, 1)):
        layer = context[name]
        assert len(layer) == 64 * 48 * size
        assert abs(layer[0] - (offset + (index + 2) * 10)) <= 1
    return context["insert"]
""")
            cmd = [sys.executable, str(Path(__file__).with_name("render-video.py").resolve()),
                   "plate.mkv", "--recipe", "recipe.py", "--width", "64", "--height", "48",
                   "--fps", "8", "--start", "0.25", "--duration", "0.5", "--cuts", "[0.25]",
                   "--visibility", "visibility.mkv", "--insert"]
            result = subprocess.run(cmd + ["insert.mkv", "--output", "ok.mp4"], cwd=root,
                                    capture_output=True, timeout=30)
            self.assertEqual(result.returncode, 0, result.stderr)
            report = json.loads(result.stdout)
            self.assertEqual(report["frames"], 4)
            self.assertEqual(report["processed_rgb_sha256"], report["layers"]["insert"]["decoded_sha256"])
            self.assertEqual(report["layers"]["visibility"]["pixel_format"], "gray")
            self.assertGreater((root / "ok.mp4").stat().st_size, 0)
            failed = subprocess.run(cmd + ["short.mkv", "--output", "bad.mp4"], cwd=root,
                                    capture_output=True, timeout=30)
            self.assertNotEqual(failed.returncode, 0)
            self.assertIn(b"insert duration", failed.stderr)
            self.assertFalse((root / "bad.mp4").exists())
            self.assertFalse((root / "bad.render.json").exists())
            (root / "recipe.py").write_text("def process_frame(*args):\n    return b'wrong'\n")
            broken = subprocess.run(cmd + ["insert.mkv", "--output", "broken.mp4"], cwd=root,
                                    capture_output=True, timeout=30)
            self.assertNotEqual(broken.returncode, 0)
            self.assertIn(b"expected 9216", broken.stderr)
            self.assertFalse(list(root.glob("*broken*")))
