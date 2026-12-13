"""Synthetic checks only. The fixtures never require production footage."""
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

from check_audio_copy import verify

try:
    import numpy as np
except ImportError:
    np = None
else:
    from exposure import aperture, dark_key, expose, outer_edge


@unittest.skipUnless(np is not None, "optional NumPy compositor")
class ExposureTests(unittest.TestCase):
    def test_linear_light_and_protection(self):
        base = np.zeros((1, 3, 3), dtype=np.uint8)
        insert = np.full_like(base, 255)
        matte = np.array([[1, 1, 0]], dtype=np.float32)
        out = expose(base, insert, matte, amount=0.5, protect=[[0, 1, 0]])
        self.assertEqual(out.tolist(), [[[188] * 3, [0] * 3, [0] * 3]])
        self.assertEqual(matte.tolist(), [[1, 1, 0]])

    def test_color_and_track_loss(self):
        base = np.arange(256, dtype=np.uint8).reshape(16, 16, 1).repeat(3, 2)
        insert = np.full_like(base, [255, 0, 0])
        matte = np.ones(base.shape[:2])
        np.testing.assert_array_equal(expose(base, insert, matte, amount=0), base)
        np.testing.assert_array_equal(expose(base, insert, matte), insert)
        mono = expose(base, insert, matte, color=0)
        self.assertEqual(mono[0, 0].tolist(), [127, 127, 127])

    def test_key_follows_moving_subject(self):
        for x in (0, 1, 2):
            base = np.full((1, 3, 3), 255, dtype=np.uint8)
            base[0, x] = 0
            matte = dark_key(base, 0.03, 0.3)
            self.assertEqual(matte[0].tolist(), [int(i == x) for i in range(3)])
            out = expose(base, np.zeros_like(base) + 100, matte)
            self.assertEqual(out[0, x, 0], 100)
            np.testing.assert_array_equal(out[matte == 0], base[matte == 0])

    def test_rotated_opening_and_occlusion(self):
        f = np.zeros((7, 11, 3), dtype=np.uint8)
        mask = aperture(f, (4, 3), (4, 1), angle=np.pi / 2, feather=0.5)
        self.assertAlmostEqual(float(mask[0, 4]), 0.5)
        self.assertEqual(mask[3, 6], 0)
        self.assertEqual(mask[3, 4], 1)
        lid = np.zeros_like(mask)
        lid[:4] = 1
        out = expose(f, f + 255, mask, protect=lid)
        self.assertEqual(out[3, 4, 0], 0)
        self.assertEqual(out[4, 4, 0], 255)
        with self.assertRaises(ValueError):
            aperture(f, (4, 3), (0, 1))

    def test_outer_edge_preserves_the_subject_and_does_not_wrap(self):
        matte = np.zeros((5, 7), dtype=np.float32)
        matte[0, 0] = 1
        matte[3, 3] = 0.5
        expected = np.zeros_like(matte)
        expected[:2, :2] = 1
        expected[0, 0] = 0
        expected[2:, 2:5] = 0.5
        expected[3, 3] = 0
        np.testing.assert_array_equal(outer_edge(matte), expected)
        self.assertEqual(outer_edge(matte, 2)[0, 2], 1)
        self.assertEqual(matte.sum(), 1.5)
        for invalid in (np.array([[np.nan]]), [[255]], [], [1, 0]):
            with self.assertRaises(ValueError):
                outer_edge(invalid)
        with self.assertRaises(ValueError):
            outer_edge(matte, 0)

    def test_bad_geometry_and_masks(self):
        f = np.zeros((1, 2, 3), dtype=np.uint8)
        for mask in ([[0]], [[1, 255]], [[0, np.nan]]):
            with self.assertRaises(ValueError):
                expose(f, f, mask)
        with self.assertRaises(ValueError):
            expose(f, f[:, :1], [[1, 1]])
        with self.assertRaises(ValueError):
            dark_key(f, 0.5, 0.5)


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg required")
class CopyTests(unittest.TestCase):
    def test_remux_and_failures(self):
        with tempfile.TemporaryDirectory() as directory:
            def render(name, *args):
                target = Path(directory, name)
                subprocess.run(["ffmpeg", "-v", "error", "-nostdin", *args,
                                "-movie_timescale", "44100", target], check=True)
                return target

            def tone(name, hz):
                return render(name, "-f", "lavfi", "-i",
                              f"sine=f={hz}:r=44100:d=0.283", "-c:a", "aac")

            first, second = tone("one.m4a", 320), tone("two.m4a", 640)
            video = render("edit.mp4", "-f", "lavfi", "-i", "color=s=32x32:d=0.32",
                           "-i", first, "-i", second, "-map", "0:v", "-map", "1:a",
                           "-map", "2:a", "-c:v", "mpeg4", "-c:a", "copy")
            self.assertGreater(verify(first, video), 1)
            self.assertGreater(verify(second, video, output_index=1), 1)
            self.assertGreater(verify(video, second, index=1), 1)
            with self.assertRaisesRegex(ValueError, "data_hash"):
                verify(second, video)
            with self.assertRaisesRegex(ValueError, "missing"):
                verify(first, video, output_index=2)
            shifted = render("shifted.m4a", "-itsoffset", "0.1", "-i", first, "-c", "copy")
            with self.assertRaisesRegex(ValueError, "pts"):
                verify(first, shifted)
            trimmed = render("short.m4a", "-i", first, "-t", "0.1", "-c", "copy")
            with self.assertRaisesRegex(ValueError, "count"):
                verify(first, trimmed)
