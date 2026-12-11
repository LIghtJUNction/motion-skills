import io
import unittest
import wave

from voicebox import measure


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
