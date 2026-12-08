import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


SCRIPT = Path(__file__).with_name("narration-captions.py")
spec = importlib.util.spec_from_file_location("narration_captions", SCRIPT)
captions = importlib.util.module_from_spec(spec)
spec.loader.exec_module(captions)


def example():
    return {"schema_version": 1, "duration": 5,
            "units": [{"id": "cause", "start": 0.25, "end": 2.5,
                       "spoken_text": "三个样本一起计算。\nThe output is their mean.",
                       "display_text": "平均三个样本", "fully_readable_at": 0.7,
                       "stress": [{"text": "三个", "time": 0.8}]}]}


class NarrationCaptionsTests(unittest.TestCase):
    def test_spoken_text_and_manual_line_breaks_are_preserved(self):
        source = example()
        report = captions.compile_manifest(source)
        self.assertEqual(report["captions"][0]["text"], source["units"][0]["spoken_text"])
        self.assertNotIn("平均三个样本", captions.render_srt(report))
        self.assertIn("三个样本一起计算。\nThe output", captions.render_srt(report))
        self.assertEqual(report["listening_review"], "not-reviewed")

    def test_explicit_captions_keep_their_times_and_gaps(self):
        source = example()
        source["units"][0]["captions"] = [
            {"start": 0.25, "end": 1.2, "text": "三个样本一起计算。"},
            {"start": 1.45, "end": 2.5, "text": "The output is their mean."}]
        report = captions.compile_manifest(source)
        self.assertEqual([(c["start_ms"], c["end_ms"]) for c in report["captions"]], [(250, 1200), (1450, 2500)])

    def test_numeric_values_reject_booleans_nonfinite_and_negative(self):
        for bad in [True, False, float("inf"), float("nan"), -1, "0.25"]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                source = example()
                source["units"][0]["start"] = bad
                captions.compile_manifest(source)

    def test_duration_version_and_required_data(self):
        for field, bad in [("duration", 0), ("duration", float("inf")), ("schema_version", True),
                           ("schema_version", 2), ("units", []), ("units", [None])]:
            with self.subTest(field=field, bad=bad), self.assertRaises(ValueError):
                source = example()
                source[field] = bad
                captions.compile_manifest(source)

    def test_duplicate_reversed_and_overlapping_units(self):
        for extra in [{"id": "cause", "start": 3, "end": 4, "spoken_text": "Again."},
                      {"id": "next", "start": 1, "end": 3, "spoken_text": "Again."},
                      {"id": "next", "start": 4, "end": 3, "spoken_text": "Again."}]:
            with self.subTest(extra=extra), self.assertRaises(ValueError):
                source = example()
                source["units"].append(extra)
                captions.compile_manifest(source)

    def test_caption_bounds_overlap_and_missing_text(self):
        invalid = [[], [{"start": 0, "end": 1, "text": "Too early."}],
                   [{"start": 1, "end": 3, "text": "Too late."}],
                   [{"start": 1, "end": 1.7, "text": "A"}, {"start": 1.6, "end": 2, "text": "B"}],
                   [{"start": 1, "end": 2, "text": ""}],
                   [{"start": 1, "end": 2, "text": "A\n\nB"}]]
        for cues in invalid:
            with self.subTest(cues=cues), self.assertRaises(ValueError):
                source = example()
                source["units"][0]["captions"] = cues
                captions.compile_manifest(source)

    def test_millisecond_rounding_rejects_collapsed_cues(self):
        source = example()
        source["units"][0]["captions"] = [{"start": 1.0001, "end": 1.0004, "text": "Too short."}]
        with self.assertRaisesRegex(ValueError, "rounding"):
            captions.compile_manifest(source)
        source["units"][0]["captions"] = [
            {"start": 1.0005, "end": 1.1005, "text": "A"},
            {"start": 1.1005, "end": 1.2005, "text": "B"}]
        report = captions.compile_manifest(source)
        self.assertEqual(report["captions"][0]["end_ms"], report["captions"][1]["start_ms"])
        self.assertEqual(report["captions"][0]["start_ms"], 1001)

    def test_stress_anchors_stay_inside_spoken_unit(self):
        for bad in [0.1, 2.5, 4, True, float("nan")]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                source = example()
                source["units"][0]["stress"][0]["time"] = bad
                captions.compile_manifest(source)

    def test_display_hold_does_not_retime_speech(self):
        source = example()
        source["units"][0]["display_end"] = 4
        report = captions.compile_manifest(source)
        self.assertAlmostEqual(report["units"][0]["readable_seconds"], 3.3)
        self.assertEqual(report["captions"][0]["end"], 2.5)
        source["units"][0]["fully_readable_at"] = 4
        with self.assertRaises(ValueError):
            captions.compile_manifest(source)

    def test_project_reading_limits_are_warnings(self):
        source = example()
        self.assertFalse(captions.compile_manifest(source)["warnings"])
        source["review"] = {"caption_cps_limit": 1, "display_cps_limit": 1, "max_caption_lines": 1}
        report = captions.compile_manifest(source)
        self.assertEqual({w["kind"] for w in report["warnings"]},
                         {"caption-reading-rate", "display-reading-rate", "caption-lines"})
        for bad in [0, True, float("nan")]:
            source["review"]["caption_cps_limit"] = bad
            with self.assertRaises(ValueError):
                captions.compile_manifest(source)

    def test_webvtt_escaping_and_hour_boundary(self):
        source = {"schema_version": 1, "duration": 3601,
                  "units": [{"id": "literal", "start": 3599.9995, "end": 3600.5,
                             "spoken_text": "温度 < 5 & output > 2"}]}
        report = captions.compile_manifest(source)
        self.assertIn("01:00:00.000 --> 01:00:00.500", captions.render_vtt(report))
        self.assertIn("温度 &lt; 5 &amp; output &gt; 2", captions.render_vtt(report))
        self.assertIn("01:00:00,000 --> 01:00:00,500", captions.render_srt(report))

    def test_cli_writes_complete_utf8_outputs_and_rejects_invalid_input(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            manifest = root / "input.json"
            manifest.write_text(json.dumps(example(), ensure_ascii=False), encoding="utf-8")
            output = root / "captions"
            command = [sys.executable, str(SCRIPT), "compile", str(manifest), "--out-dir", str(output)]
            run = subprocess.run(command, capture_output=True, text=True)
            self.assertEqual(run.returncode, 0, run.stderr)
            self.assertEqual({p.name for p in output.iterdir()}, {"captions.srt", "captions.vtt", "narration-review.json"})
            self.assertIn("三个样本", (output / "captions.srt").read_text(encoding="utf-8"))
            self.assertNotEqual(subprocess.run(command, capture_output=True).returncode, 0)
            bad = example()
            bad["units"][0]["end"] = 9
            manifest.write_text(json.dumps(bad), encoding="utf-8")
            rejected = root / "invalid-output"
            command[-1] = str(rejected)
            self.assertNotEqual(subprocess.run(command, capture_output=True).returncode, 0)
            self.assertFalse(rejected.exists())


if __name__ == "__main__":
    unittest.main()
