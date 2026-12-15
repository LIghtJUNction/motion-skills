"""Offline contract tests. No model files required."""
import unittest

import sing


def track():
    return {"duration": 4, "syllables": [[0, .4, 60, "来"], [.4, .8, 62, ""],
                                        [1.5, 1.8, 66, "吧"]]}


class SingingTest(unittest.TestCase):
    def test_rests_separate_phrases_and_keep_the_hold(self):
        data = track()
        self.assertEqual(sing.validate(data), 4)
        first, second = list(sing.phrases(data["syllables"]))
        self.assertAlmostEqual(first[0][0], .08)
        self.assertEqual(first[1][3], "")
        self.assertEqual(second[0][0], 1.5)

    def test_integer_frame_clock(self):
        notes = [[i * .27, i * .27 + .24, 60, "la"] for i in range(36)]
        origin, timeline = sing.timeline(notes)
        self.assertEqual(sum(n[0] for n in timeline), 31 + round((notes[-1][1] - origin) * sing.FPS))

    def test_invalid_score(self):
        for change in ({"duration": 1}, {"pronunciation": {"1": "lai"}},
                       {"pronunciation": {"3": "la"}}, {"lines": [[5, "晚"]]},
                       {"syllables": [[0, .3, 60, "a"], [.2, .4, 61, "ba"]]},
                       {"syllables": [[0, .4, 60, ""]]},
                       {"syllables": [[0, .5, 128, "a"]]}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                sing.validate({**track(), **change})


if __name__ == "__main__":
    unittest.main()
