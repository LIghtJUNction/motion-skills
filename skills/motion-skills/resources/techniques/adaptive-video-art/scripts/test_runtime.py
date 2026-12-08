"""Behavioral checks for streaming, identity boundaries, and real encoded output."""
import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from video_runtime import read_frame


def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, HERE / filename)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


render_module = module("art_render", "render-video.py")
inspect_module = module("art_inspect", "inspect-video.py")


class StreamingContract(unittest.TestCase):
    def test_recipe_can_use_standard_module_introspection(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "recipe.py"
            path.write_text("from __future__ import annotations\nfrom dataclasses import dataclass\n@dataclass\nclass Mark:\n    count: int\ndef process_frame(frame, index, time, context):\n    return frame\n", encoding="utf-8")
            _, recipe = render_module.load_recipe(path)
            self.assertEqual(recipe.Mark(3).count, 3)

    def test_short_reads_and_truncated_eof_are_distinct(self):
        class SmallReads(io.BytesIO):
            def read(self, size=-1):
                return super().read(min(size, 2))
        stream = SmallReads(b"abcdef")
        self.assertEqual(read_frame(stream, 6), b"abcdef")
        self.assertIsNone(read_frame(stream, 6))
        with self.assertRaisesRegex(ValueError, "Truncated decoder frame"):
            read_frame(SmallReads(b"abcde"), 6)

    def test_invalid_recipe_bytes_and_cut_boundaries(self):
        with self.assertRaisesRegex(ValueError, "expected 12"):
            render_module.checked_output(b"abc", 12)
        with self.assertRaisesRegex(ValueError, "must be bytes"):
            render_module.checked_output([1] * 12, 12)
        self.assertEqual(render_module.parse_cuts("[0.21]", 10, 10), {3: 0.21})
        for value in ("[0]", "[0.5, 0.3]", "[true]", "[1]", "[0.21,0.22]"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                render_module.parse_cuts(value, 10, 10)


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg/ffprobe unavailable")
class ActualMedia(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.directory = tempfile.TemporaryDirectory(prefix="adaptive-video-art-test-")
        cls.root = Path(cls.directory.name)
        cls.source = cls.root / "source.mp4"
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-threads", "1", "-f", "lavfi", "-i",
                        "testsrc2=size=64x48:rate=12:duration=1", "-f", "lavfi", "-i",
                        "sine=frequency=440:sample_rate=48000:duration=1", "-c:v", "libx264", "-pix_fmt", "yuv420p",
                        "-threads", "1", "-c:a", "aac", "-shortest", str(cls.source)], check=True, capture_output=True, timeout=30)

    @classmethod
    def tearDownClass(cls):
        cls.directory.cleanup()

    def args(self, recipe, name, **options):
        fields = dict(input=self.source, recipe=recipe, output=self.root / name, fps=12.0, width=64, height=48,
                      start=0.0, duration=1.0, seed=19, cuts="[0.5]", fit="contain", audio="omit", crf=18)
        fields.update(options)
        return argparse.Namespace(**fields)

    def test_real_render_reproducibility_cut_reset_and_audio(self):
        recipe = self.root / "stateful.py"
        recipe.write_text("""import json
from pathlib import Path
API_VERSION = 1
def prepare(context):
    context['shared']['events'] = []
def process_frame(frame, index, time, context):
    count = context['state'].get('count', 0)
    context['state']['count'] = count + 1
    context['shared']['events'].append([index, time, context['source_time'], context['shot_index'], context['shot_time'], count, context['cut']])
    value = bytearray(frame)
    value[0] = context['rng'].randrange(256)
    return value
def finish(context):
    Path(context['recipe_root'], 'events.json').write_text(json.dumps(context['shared']['events']))
""", encoding="utf-8")
        first = render_module.render(self.args(recipe, "one.mp4", audio="source"))
        events = json.loads((self.root / "events.json").read_text())
        second = render_module.render(self.args(recipe, "two.mp4"))
        self.assertEqual(first["processed_rgb_sha256"], second["processed_rgb_sha256"])
        self.assertEqual(first["decoded_rgb_sha256"], second["decoded_rgb_sha256"])
        self.assertEqual(first["frames"], 12)
        self.assertEqual(events[5][3:7], [0, 5 / 12, 5, False])
        self.assertEqual(events[6][3:7], [1, 0.0, 0, True])
        probe = json.loads(subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-show_streams", "-of", "json", str(self.root / "one.mp4")],
                                          check=True, capture_output=True, text=True, timeout=30).stdout)
        video = next(stream for stream in probe["streams"] if stream["codec_type"] == "video")
        self.assertEqual(int(video["nb_read_frames"]), 12)
        self.assertTrue(any(stream["codec_type"] == "audio" for stream in probe["streams"]))

    def test_wrong_recipe_fails_without_output_and_input_is_unchanged(self):
        recipe = self.root / "bad.py"
        recipe.write_text("def process_frame(frame, index, time, context):\n    return b'bad'\n", encoding="utf-8")
        before = hashlib.sha256(self.source.read_bytes()).hexdigest()
        args = self.args(recipe, "invalid.mp4")
        with self.assertRaisesRegex(ValueError, "expected"):
            render_module.render(args)
        self.assertFalse(args.output.exists())
        with self.assertRaisesRegex(ValueError, "never overwritten"):
            render_module.render(self.args(recipe, "unused.mp4", output=self.source))
        dangling = self.root / "existing-link.mp4"
        dangling.symlink_to(self.root / "absent-target.mp4")
        with self.assertRaisesRegex(ValueError, "never overwritten"):
            render_module.render(self.args(recipe, "unused.mp4", output=dangling))
        self.assertTrue(dangling.is_symlink())
        self.assertFalse(dangling.resolve().exists())
        self.assertEqual(hashlib.sha256(self.source.read_bytes()).hexdigest(), before)

    def test_inspection_reports_actual_sampling_limits(self):
        args = argparse.Namespace(input=self.source, output=self.root / "inspection", samples=4, width=64,
                                  edge_threshold=20, keep_samples=False)
        report = inspect_module.inspect(args)
        self.assertEqual(len(report["samples"]), 4)
        self.assertAlmostEqual(report["samples"][-1]["requested_source_time"], 11 / 12)
        self.assertFalse(report["sampling"]["continuous_frame_scan"])
        self.assertFalse(report["sampling"]["actual_pts_available"])
        self.assertTrue(Path(report["contact_sheet"]).is_file())
        self.assertFalse((args.output / "sample-frames").exists())
        self.assertIn("not optical flow", report["signal_definitions"]["sample_frame_difference"])


if __name__ == "__main__":
    unittest.main()
