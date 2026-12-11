import contextlib
import io
import json
from pathlib import Path
import tempfile
from unittest.mock import patch
import unittest
import wave

from voicebox import main, measure


def take(samples):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setparams((1, 2, 24000, 0, "NONE", ""))
        wav.writeframes(samples)
    return buf.getvalue()


class VoiceboxTests(unittest.TestCase):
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
            with patch("sys.argv", argv), patch("sys.stdin", io.StringIO("外面下雨了吗？")), contextlib.redirect_stdout(io.StringIO()):
                main()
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
