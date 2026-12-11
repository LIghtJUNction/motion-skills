import contextlib
import io
import json
from pathlib import Path
import tempfile
from unittest.mock import patch
import unittest
import wave

from voicebox import main, measure


def take(samples, channels=1):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setparams((channels, 2, 24000, 0, "NONE", ""))
        wav.writeframes(samples)
    return buf.getvalue()


class VoiceboxTests(unittest.TestCase):
    def test_quiet_edges_and_internal_gaps_use_distinct_clocks(self):
        loud = b"\x00\x10" * 480  # 20 ms
        quiet = b"\x02\x00" * 480
        pcm = quiet * 20 + loud * 5 + quiet * 15 + loud * 10 + quiet * 20 + loud * 5 + quiet * 25
        result = measure(take(pcm), "风，停了！ 3s")["pacing"]
        self.assertEqual((result["leading_quiet_s"], result["trailing_quiet_s"]), (0.4, 0.5))
        self.assertEqual(result["internal_quiet"], [
            {"start_s": 0.5, "end_s": 0.8, "duration_s": 0.3},
            {"start_s": 1.0, "end_s": 1.4, "duration_s": 0.4}])
        self.assertEqual(result["longest_internal_quiet_s"], 0.4)
        self.assertEqual((result["han_count"], result["han_per_second"]), (3, 2.73))

    def test_opposite_phase_stereo_and_partial_last_window(self):
        loud = b"\x00\x10\x00\xf0"
        pcm = loud * 480 + bytes(4 * 480 * 14) + loud * 240
        result = measure(take(pcm, 2), "Go!")["pacing"]
        self.assertEqual((result["leading_quiet_s"], result["trailing_quiet_s"]), (0, 0))
        self.assertEqual(result["internal_quiet"], [])  # 280 ms
        self.assertIsNone(result["han_per_second"])

    def test_duration_uses_frames(self):
        self.assertEqual(measure(take(b"\x00\x01" * 6000)),
                         {"frames": 6000, "sample_rate": 24000, "duration_s": 0.25})

    def test_reject_unusable_responses(self):
        for data in [b'{"error":"missing engine"}', take(b""), take(bytes(400)),
                     take(b"\x00\x01" * 200)[:-4]]:
            with self.subTest(size=len(data)), self.assertRaises((ValueError, wave.Error, EOFError)):
                measure(data)

    def test_direction_is_separate_from_dialogue(self):
        with tempfile.TemporaryDirectory() as tmp, patch("voicebox.build_opener") as opener:
            output = Path(tmp) / "take.wav"
            argv = ["voicebox", "--model", "qwen-custom-voice-1.7B", "--voice",
                    "qwen_custom_voice:Serena", "--instructions", "随口问", str(output)]
            client = opener.return_value
            client.open.return_value = io.BytesIO(take(b"\x00\x01" * 6000))
            stdout = io.StringIO()
            with patch("sys.argv", argv), patch("sys.stdin", io.StringIO("外面下雨了吗？")), contextlib.redirect_stdout(stdout):
                main()
            self.assertEqual(json.loads(stdout.getvalue())["pacing"]["han_count"], 6)
            body = json.loads(client.open.call_args.args[0].data)
            self.assertEqual(body["instructions"], "随口问")
            self.assertEqual(body["input"], "外面下雨了吗？")
            self.assertEqual(body["speed"], 1.0)
            self.assertTrue(output.exists())

    def test_unsupported_direction_stops_before_synthesis(self):
        for engine, voice in [("kokoro", "kokoro:zm_yunxi"), ("tts-1", "kokoro:zf_xiaobei"),
                              ("qwen-custom-voice-0.6B", "qwen_custom_voice:Dylan")]:
            argv = ["voicebox", "--model", engine, "--voice", voice, "--instructions", "随口问", "unused.wav"]
            with self.subTest(engine=engine), patch("sys.argv", argv), patch("sys.stdin", io.StringIO("下雨了？")), patch("voicebox.build_opener") as opener:
                with contextlib.redirect_stderr(io.StringIO()) as err, self.assertRaises(SystemExit):
                    main()
                self.assertIn("ignores acting instructions", err.getvalue())
                opener.assert_not_called()
