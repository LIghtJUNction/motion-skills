import math
import unittest

from tether_curves import tether_points


class TetherGeometryTests(unittest.TestCase):
    def test_moving_surface_endpoints_remain_exact(self):
        for t in (0, 0.17, 1.9, 7.2):
            a = (math.sin(t), t, 0.1)
            b = (0.4, 0.3, 0.2 + t)
            points = tether_points(a, b, bow=(0.2, 0, 0),
                                   ripple=(0, 0.1, 0), seconds=t, segments=12)
            self.assertEqual(points[0], a)
            self.assertEqual(points[-1], b)
            self.assertEqual(len(points), 13)

    def test_sampling_order_does_not_change_geometry(self):
        def sample(t):
            return tether_points((0, 0, 0), (0, 0, 0.2),
                                 bow=(0.03, 0, 0), ripple=(0, 0.01, 0),
                                 seconds=t, phase=0.5)
        expected = sample(1.25)
        for t in (9.0, 0.0, 2.0, -0.5):
            sample(t)
        self.assertEqual(sample(1.25), expected)
        self.assertNotEqual(sample(1.0), expected)

    def test_closed_gap_and_zero_offsets_collapse_to_anchor(self):
        self.assertTrue(all(
            point == (1.0, 2.0, 3.0)
            for point in tether_points((1, 2, 3), (1, 2, 3))
        ))

    def test_bad_geometry_cannot_enter_renderer(self):
        with self.assertRaises(ValueError):
            tether_points((0, 0), (0, 0, 1))
        with self.assertRaises(ValueError):
            tether_points((0, 0, float("nan")), (0, 0, 1))
        for segments in (0, 1, 2.5, True):
            with self.assertRaises(ValueError):
                tether_points((0, 0, 0), (0, 0, 1), segments=segments)
        with self.assertRaises(ValueError):
            tether_points((0, 0, 0), (0, 0, 1), frequency_hz=-1)


if __name__ == "__main__":
    unittest.main()
