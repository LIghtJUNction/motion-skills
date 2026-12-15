import io
import tempfile
import unittest
import wave
from pathlib import Path
from unittest.mock import patch

import numpy as np

from instruments import BANK, PHRASE, export_sfz, note, pcm, score, write


class InstrumentTest(unittest.TestCase):
    def test_bank(self):
        self.assertEqual(len(BANK), 16)
        fingerprints = set()
        for voice in BANK:
            with self.subTest(voice=voice):
                def take(v):
                    return note(voice, 57, .5, v, sr=24000, seed=13)
                y = take(.9)
                np.testing.assert_array_equal(y, take(.9))
                self.assertTrue(np.isfinite(y).all())
                self.assertGreater(y.size, 12000)
                self.assertEqual((y[0], y[-1]), (0, 0))
                self.assertLess(np.max(np.abs(y)), 1)
                self.assertGreater(np.linalg.norm(y), np.linalg.norm(take(.35)))
                self.assertFalse(take(0).any())
                fingerprints.add(y[:2048].tobytes())
        self.assertEqual(len(fingerprints), len(BANK))

    def test_songbook(self):
        cue = dict(id="lead-1", stem="music", voice="bowed", at=.25, duration=.45,
                   notes=[60], gainDb=-12, syllable="风")
        data = dict(duration=1, cues=[cue])
        y = score(data, 'cloud')
        self.assertFalse(y[:12000].any())
        self.assertTrue(y[12000:].any())
        self.assertEqual(y[-1], 0)
        with wave.open(io.BytesIO(pcm(y))) as w:
            self.assertEqual(w.getparams()[:4], (1, 2, 48000, 48000))
        with self.assertRaises(ValueError):
            score(data)
        cue.update(voice='cedar', notes=[60, 64, 67])
        self.assertTrue(score(data).any())
        data['cues'] = [dict(cue, at=t) for t in (0, .14, .31)]
        with self.assertRaisesRegex(ValueError, 'Repeated bright'):
            score(data)

    def test_audition_phrase(self):
        data = dict(duration=8, cues=[dict(at=t, duration=d, notes=[m], velocity=v)
                                      for t, d, m, v in PHRASE])
        for voice in BANK:
            y = score(data, voice, sr=24000)
            self.assertEqual(y.size, 8 * 24000)
            self.assertLess(np.max(np.abs(y[-240:])), .001)

    def test_sampler_maps(self):
        with tempfile.TemporaryDirectory() as tmp, patch(
                'timbres.sfz._pair', return_value=[np.zeros(16)] * 2):
            folder = Path(tmp) / 'maps'
            export_sfz(folder)
            for voice, item in BANK.items():
                zones = np.zeros((128, 128), dtype=int)
                lines = (folder / (voice + '.sfz')).read_text().splitlines()
                for line in lines[1:]:
                    fields = dict(word.split('=', 1) for word in line.split()[1:])
                    self.assertTrue((folder / fields['sample']).exists())
                    a, b, k, v, w = (int(fields[f]) for f in
                                     ('lokey', 'hikey', 'pitch_keycenter', 'lovel', 'hivel'))
                    self.assertLessEqual(max(abs(a-k), abs(b-k)), 1)
                    zones[a:b+1, v:w+1] += 1
                lo, hi = item.register
                self.assertTrue(np.all(zones[lo:hi+1, 1:] == 1))
                self.assertEqual(zones.sum(), (hi-lo+1)*127)

    def test_invalid_input_and_overwrite(self):
        for args in [('x', 60, .5), ('moth', float('nan'), .5),
                     ('reed', 60, -1), ('felt', 60, .5, 1.1)]:
            with self.assertRaises(ValueError):
                note(*args)
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / 'dry.wav'
            write(p, b'original')
            with self.assertRaises(FileExistsError):
                write(p, b'changed')
            self.assertEqual(p.read_bytes(), b'original')


if __name__ == '__main__':
    unittest.main()
