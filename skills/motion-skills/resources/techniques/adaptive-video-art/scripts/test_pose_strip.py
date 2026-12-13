import unittest

from pose_strip import PoseStrip


class PoseStripTests(unittest.TestCase):
    def test_uneven_spacing_lands_on_the_exit(self):
        for start, span, poses in [(3, 13, 4), (12, 43, 1), (0, 7, 7), (91, 7111, 1000)]:
            strip = PoseStrip(start, start + span, poses)
            edges = (*strip.starts, strip.stop)
            lengths = [b - a for a, b in zip(edges, edges[1:])]
            self.assertEqual(len(lengths), poses)
            self.assertGreater(min(lengths), 0)
            self.assertLessEqual(max(lengths) - min(lengths), 1)
            for i, edge in enumerate(edges):
                self.assertLessEqual(abs(edge - start - i * span / poses), 0.5)

    def test_cut_refreshes_both_layers_without_restarting_the_phrase(self):
        strip = PoseStrip(2, 13, 3)
        self.assertEqual(strip.starts, (2, 6, 9))
        context = {"frame_count": 15, "state": {}}
        for i, source in enumerate([0, 1, 2, 2, 4, 4, 6, 6, 6, 9, 9, 9, 9, 13, 14]):
            if i == 4:
                context["state"] = {}
            context.update(visibility=bytes([i]), insert=bytes([255 - i]))
            plate, mask = strip.sample(bytes([i] * 3), i, context)
            self.assertEqual(plate, bytes([source] * 3))
            self.assertEqual(mask, bytes([source]))
            self.assertEqual(context["insert"], bytes([255 - i]))
        self.assertEqual(context["state"], {})

    def test_no_matte_and_no_cross_render_history(self):
        strip = PoseStrip(0, 2, 1)
        for plate in (b"abc", b"def"):
            context = {"frame_count": 2, "state": {}}
            self.assertEqual(strip.sample(plate, 0, context), (plate, None))
            self.assertEqual(strip.sample(b"xyz", 1, context), (plate, None))

    def test_bad_grid(self):
        for args in [(-1, 5, 2), (2, 2, 1), (3, 2, 1), (2, 4, 0),
                     (2, 4, 3), (2.5, 6, 1), (0, 6, True)]:
            with self.assertRaises(ValueError):
                PoseStrip(*args)
        with self.assertRaisesRegex(ValueError, "past"):
            PoseStrip(0, 4, 2).sample(b"abc", 0, {"frame_count": 3, "state": {}})
