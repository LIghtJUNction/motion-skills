import unittest
import numpy as np
from timbres.legato import phrase


class LegatoTest(unittest.TestCase):
    def test_connected(self):
        for voice in ('haze', 'throat', 'silk'):
            points = [[0, 57, .63], [.7, 64, .63], [1.4, 60, .7]]
            y = phrase(voice, points, 2, sr=24000)
            np.testing.assert_array_equal(y, phrase(voice, points, 2, sr=24000))
            self.assertEqual(len(y), 48000)
            self.assertEqual((y[0], y[-1]), (0, 0))
            self.assertLess(np.max(abs(y)), .9)
            self.assertGreater(np.std(y[16000:17600]), .01)
            self.assertLess(np.max(abs(np.diff(y))), .35)

    def test_bad_point(self):
        for point in ([0, 62, .5], [1, 0, .7], [3, 58, 1], [1, 65, -1]):
            with self.assertRaises(ValueError):
                phrase('silk', [[0, 60, .5], point], 2)
