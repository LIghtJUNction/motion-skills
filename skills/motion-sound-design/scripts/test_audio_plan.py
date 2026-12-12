import array
import copy
import importlib.util
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import wave

SCRIPT = Path(__file__).with_name("audio-plan.py")
SPEC = importlib.util.spec_from_file_location("audio_plan", SCRIPT)
audio = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(audio)
HAS_FFMPEG = bool(shutil.which("ffmpeg") and shutil.which("ffprobe"))
RATE = 48000


def fixture():
    plan = {"schema_version": 1, "video": {"duration": 2, "fps": "30000/1001", "audio": "required"},
            "events": [{"id": "contact", "at": 1.2, "kind": "contact"}],
            "sound_cues": [{"id": "touch", "event": "contact", "duration": 0.3, "asset_anchor": 0.1}]}
    mix = {"schema_version": 1, "sample_rate": RATE, "sources": [{"cue": "touch", "path": "source with spaces.wav", "trim_start": 0.2}]}
    return plan, mix


def wav(path, count=RATE, impulse_at=None, tone=False, silence=False):
    pcm = array.array("h")
    for index in range(count):
        value = 0
        if tone:
            value = int(24000 * math.sin(2 * math.pi * 600 * index / RATE))
        if impulse_at == index:
            value = 24000
        if silence:
            value = 0
        pcm.extend([value, value])
    if sys.byteorder != "little":
        pcm.byteswap()
    with wave.open(str(path), "wb") as stream:
        stream.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        stream.writeframes(pcm.tobytes())


def decoded(path):
    result = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"], capture_output=True, check=True)
    pcm = array.array("f")
    pcm.frombytes(result.stdout)
    if sys.byteorder != "little":
        pcm.byteswap()
    return pcm[::2]


class CompileTests(unittest.TestCase):
    def test_asset_attack_and_intentional_lead_share_one_clock(self):
        plan, mix = fixture()
        plan["sound_cues"][0]["offset"] = -0.02
        cue = audio.compile_plan(plan, mix, "/tmp")["cues"][0]
        self.assertAlmostEqual(cue["at"], 1.08)
        self.assertAlmostEqual(cue["anchor_at"], 1.18)
        self.assertEqual(cue["start_sample"], 51840)
        self.assertEqual(cue["source_start_sample"], 9600)
        self.assertLess(abs(cue["anchor_error_ms"]), 1 / RATE * 1000)

    def test_bad_contracts_fail_before_rendering(self):
        mutations = [
            lambda p, m: p["events"].append(copy.deepcopy(p["events"][0])),
            lambda p, m: p["sound_cues"].append(copy.deepcopy(p["sound_cues"][0])),
            lambda p, m: p["sound_cues"][0].update(event="missing"),
            lambda p, m: p["sound_cues"][0].update(asset_anchor=0.3),
            lambda p, m: p["sound_cues"][0].update(offset=-1.2),
            lambda p, m: p["sound_cues"][0].update(duration=2),
            lambda p, m: p["sound_cues"][0].update(offset=float("nan")),
            lambda p, m: p["sound_cues"][0].update(duration=True),
            lambda p, m: p["video"].update(fps=False),
            lambda p, m: p["video"].update(fps="30/0"),
            lambda p, m: m.update(sample_rate=True),
            lambda p, m: m["sources"][0].update(fade_in=0.2, fade_out=0.2),
            lambda p, m: m["sources"].append({"cue": "unknown", "path": "absent.wav"}),
            lambda p, m: m["sources"][0].update(path="https://example.invalid/source.wav"),
            lambda p, m: m["sources"].clear(),
            lambda p, m: p["video"].update(audio="forbidden"),
        ]
        for index, mutate in enumerate(mutations):
            with self.subTest(index=index):
                plan, mix = fixture()
                mutate(plan, mix)
                with self.assertRaises(ValueError):
                    audio.compile_plan(plan, mix, "/tmp")

    def test_zero_duration_marker_is_not_an_audio_asset(self):
        plan, mix = fixture()
        plan["sound_cues"][0].update(duration=0, asset_anchor=0)
        mix["sources"] = []
        schedule = audio.compile_plan(plan, mix, "/tmp")
        self.assertEqual(schedule["cues"], [])
        self.assertEqual(schedule["markers"][0]["at"], 1.2)
        with self.assertRaisesRegex(ValueError, "No audible cues"):
            audio.render(schedule, "/tmp/no-audible-test.wav")


@unittest.skipUnless(HAS_FFMPEG, "FFmpeg and FFprobe are required for encoded audio checks")
class EncodedAudioTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="audio plan tests ")
        self.root = Path(self.temporary.name)
        self.plan, self.mix = fixture()

    def tearDown(self):
        self.temporary.cleanup()

    def render(self, name="render.wav"):
        schedule = audio.compile_plan(self.plan, self.mix, self.root)
        path = self.root / name
        audio.render(schedule, path)
        return path

    def test_retained_attack_lands_on_visual_event_sample(self):
        # Source begins with 300 ms silence; retain from 200 ms, so the attack is
        # 100 ms inside the retained clip. It must land at the visual event 1.2 s.
        wav(self.root / "source with spaces.wav", impulse_at=14400)
        output = self.render()
        pcm = decoded(output)
        self.assertEqual(len(pcm), 96000)
        self.assertEqual(max(range(len(pcm)), key=lambda n: abs(pcm[n])), 57600)
        self.assertAlmostEqual(pcm[57600], 24000 / 32768, places=5)
        self.assertEqual(sum(value != 0 for value in pcm), 1)
        self.assertEqual(audio.probe(output)[1]["codec_name"], "pcm_f32le")

    def test_two_cue_arrangement_preserves_gap_and_release(self):
        wav(self.root / "source with spaces.wav", tone=True)
        self.plan["events"] = [{"id": "first", "at": 0.1, "kind": "motion"}, {"id": "second", "at": 1.1, "kind": "settle"}]
        self.plan["sound_cues"] = [{"id": "start", "event": "first", "duration": 0.3}, {"id": "release", "event": "second", "duration": 0.7}]
        self.mix["sources"] = [{"cue": "start", "path": "source with spaces.wav", "fade_in": 0.01, "fade_out": 0.02},
                               {"cue": "release", "path": "source with spaces.wav", "gain_db": -6, "fade_out": 0.2}]
        pcm = decoded(self.render())
        self.assertEqual(len(pcm), 96000)
        self.assertTrue(all(value == 0 for value in pcm[24000:48000]))
        self.assertTrue(any(abs(value) > 0.1 for value in pcm[57600:67200]))
        early = max(abs(value) for value in pcm[77000:78000])
        tail = max(abs(value) for value in pcm[85000:86000])
        self.assertGreater(early, tail * 3)
        self.assertTrue(all(value == 0 for value in pcm[86400:]))

    def test_sum_retains_headroom_without_hidden_normalization(self):
        wav(self.root / "source with spaces.wav", tone=True)
        self.plan["sound_cues"] = [{"id": "one", "event": "contact", "duration": 0.6}, {"id": "two", "event": "contact", "duration": 0.6}]
        self.mix["sources"] = [{"cue": name, "path": "source with spaces.wav"} for name in ("one", "two")]
        output = self.render()
        self.assertGreater(max(decoded(output)), 1.4)
        measurement = audio.inspect(output)
        self.assertTrue(measurement["true_peak_over_zero"])
        self.assertGreater(measurement["true_peak_dbfs"], 0)

    def test_short_source_and_existing_output_are_rejected(self):
        wav(self.root / "source with spaces.wav", count=10000)
        with self.assertRaisesRegex(ValueError, "shorter"):
            self.render()
        wav(self.root / "source with spaces.wav")
        existing = self.root / "render.wav"
        existing.write_bytes(b"preserve this file")
        with self.assertRaisesRegex(ValueError, "overwrite"):
            self.render()
        self.assertEqual(existing.read_bytes(), b"preserve this file")
        self.assertFalse(list(self.root.glob(".audio-plan-*")))

    def test_cli_inspects_real_aac_and_preserves_listening_status(self):
        wav(self.root / "source with spaces.wav", count=RATE * 2, tone=True)
        output = self.root / "encoded film.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-f", "lavfi", "-i", "color=c=black:s=64x64:r=30:d=2",
                        "-i", str(self.root / "source with spaces.wav"), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264",
                        "-c:a", "aac", "-ar", str(RATE), "-t", "2", str(output)], check=True, capture_output=True)
        result = subprocess.run([sys.executable, str(SCRIPT), "inspect", "--media", str(output)], text=True, capture_output=True, check=True)
        report = json.loads(result.stdout)
        self.assertEqual(report["codec"], "aac")
        self.assertEqual(report["sample_rate"], RATE)
        self.assertIsInstance(report["integrated_lufs"], float)
        self.assertTrue(all(value == "not-reviewed" for value in report["listening_review"].values()))
        self.assertFalse(report["digital_silence"])
        self.assertAlmostEqual(report["mono_fold_down"]["windows"][0]["loss_db"], 0, delta=0.1)
        self.assertNotIn("output_i", report)

    def test_mono_comparison_locates_cancellation_and_preserves_partial_tail(self):
        path = self.root / "polarity change.wav"
        # Identical channels, opposite channels, then a left-only tail.
        with wave.open(str(path), "wb") as output:
            output.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
            for right, count in ((8000, RATE), (-8000, RATE), (0, RATE // 4)):
                pcm = array.array("h", [8000, right, -8000, -right]) * (count // 2)
                if sys.byteorder != "little":
                    pcm.byteswap()
                output.writeframes(pcm.tobytes())
        report = audio.inspect(path)
        self.assertFalse(report["digital_silence"])
        intact, lost, tail = report["mono_fold_down"]["windows"]
        self.assertAlmostEqual(intact["loss_db"], 0, places=5)
        self.assertEqual(intact["stereo_rms_dbfs"], lost["stereo_rms_dbfs"])
        self.assertTrue(lost["cancelled"])
        self.assertIsNone(lost["loss_db"])
        self.assertIsNone(lost["mono_rms_dbfs"])
        self.assertEqual((lost["start_seconds"], lost["end_seconds"]), (1, 2))
        self.assertEqual(tail["end_seconds"], 2.25)
        self.assertAlmostEqual(tail["loss_db"], 3.0103, places=4)
        self.assertEqual(report["listening_review"]["mono_mobile"], "not-reviewed")
        json.dumps(report, allow_nan=False)

    def test_mono_source_skips_stereo_comparison(self):
        path = self.root / "single channel.wav"
        with wave.open(str(path), "wb") as output:
            output.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            output.writeframes(bytes(2 * RATE))
        self.assertIsNone(audio.inspect(path)["mono_fold_down"])

    def test_silence_is_json_safe_without_fabricated_loudness(self):
        path = self.root / "silence.wav"
        wav(path, count=RATE * 2, silence=True)
        report = audio.inspect(path)
        self.assertIsNone(report["integrated_lufs"])
        self.assertIsNone(report["true_peak_dbfs"])
        self.assertTrue(report["digital_silence"])
        for window in report["mono_fold_down"]["windows"]:
            self.assertFalse(window["cancelled"])
            self.assertIsNone(window["loss_db"])
        json.dumps(report, allow_nan=False)

    def test_missing_audio_stream_is_not_an_empty_pass(self):
        output = self.root / "silent-picture.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=64x64:r=30:d=0.2", "-an", "-c:v", "libx264", str(output)], check=True, capture_output=True)
        with self.assertRaisesRegex(ValueError, "no audio stream"):
            audio.inspect(output)


if __name__ == "__main__":
    unittest.main()
