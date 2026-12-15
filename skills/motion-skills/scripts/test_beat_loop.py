"""Offline loop checks with temporary synthetic audio."""
import tempfile
import unittest
from pathlib import Path

import numpy as np
import soundfile as sf

from beat_loop import cut


class BeatLoopTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.source = Path(folder.name) / "input.wav"
        self.output = Path(folder.name) / "output.wav"

    def test_attack_and_stereo_seam(self):
        x = np.zeros((8080, 2))
        x[:81] = [.25, -.5]
        x[81] = [.75, 0]
        sf.write(self.source, x, 8000)
        info = cut(self.source, self.output, .01, 120, 2)
        y, rate = sf.read(self.output)
        self.assertEqual((rate, y.shape, sf.info(self.output).subtype), (8000, (8000, 2), "PCM_24"))
        np.testing.assert_array_equal(y[:-80], x[80:-80])
        np.testing.assert_array_equal(y[-1], x[79])
        self.assertEqual((info["seam_before"], info["seam_after"], info["peak"]), (.5, 0, .75))

    def test_zero_blend_rounds_once_and_never_overwrites(self):
        sf.write(self.source, np.full(20000, .25), 8000)
        count = cut(self.source, self.output, 0, 137, 5, 0)["frames"]
        self.assertEqual(count, round(5 * 60 * 8000 / 137))
        np.testing.assert_array_equal(sf.read(self.output)[0], np.full(count, .25))
        with self.assertRaises(FileExistsError):
            cut(self.source, self.output, 0, 120, 1, 0)

    def test_rejections_leave_no_output(self):
        sf.write(self.source, np.full(8080, .9), 8000)
        for args in [(0, 120, 1, 10), (.01, 120, 1, 10), (0, 120, 3, 0),
                     (0, 0, 1, 0), (0, 120, float("nan"), 0), (0, 120, 1, -1)]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                cut(self.source, self.output, *args)
            self.assertFalse(self.output.exists())


if __name__ == "__main__":
    unittest.main()
