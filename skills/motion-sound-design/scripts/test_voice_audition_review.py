"""Synthetic, offline regressions through the public audition CLI."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import wave

SCRIPT = Path(__file__).with_name('voice-audition-review.py')


def fixture():
    return {'selected': 'A', 'reason': 'Synthetic listening claim only', 'takes': [
        {'id': ident, 'revision': '1', 'text': 'Original synthetic line.',
         'direction': 'Quiet reminder', 'start': 0, 'stress': 0.5, 'end': 1,
         'anchors': 'measured', 'checks': dict.fromkeys(
             ('dry', 'meaning', 'naturalness', 'mixed', 'low_volume', 'mono', 'encoded'), 'heard')}
        for ident in ('A', 'B')]}


class AuditionCLI(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.record = self.root / 'record.json'

    def cli(self, data, bind=False):
        self.record.write_text(json.dumps(data), encoding='utf-8')
        result = subprocess.run([sys.executable, str(SCRIPT), str(self.record)] +
                                (['--bind'] if bind else []), cwd='/',
                                capture_output=True, text=True)
        return result.returncode, json.loads(result.stdout) if result.stdout else result.stderr

    def complete(self, data=None):
        code, bound = self.cli(data or fixture(), bind=True)
        self.assertEqual(code, 0)
        for take in bound['takes']:
            self.assertEqual(set(take['checks'].values()), {'pending'})
            take['checks'] = dict.fromkeys(take['checks'], 'heard')
        self.assertEqual(self.cli(bound)[0], 0)
        return bound

    def test_legacy_preserved_but_unbound(self):
        original = fixture()
        code, result = self.cli(original)
        self.assertEqual(code, 2)
        self.assertEqual(result['bindings'], {'A': 'unbound', 'B': 'unbound'})
        self.assertEqual(json.loads(self.record.read_text()), original)

    def test_content_changes_require_new_review(self):
        bound = self.complete()
        for key, value in [('text', 'Replacement synthetic line.'), ('revision', '2'),
                           ('direction', 'Urgent'), ('start', 0.1), ('stress', 0.6),
                           ('end', 2), ('anchors', 'illustrative')]:
            with self.subTest(key=key):
                changed = copy.deepcopy(bound)
                changed['takes'][0][key] = value
                code, result = self.cli(changed)
                self.assertEqual(code, 2)
                self.assertEqual(result['bindings'], {'A': 'stale', 'B': 'current'})
                _, rebound = self.cli(changed, bind=True)
                self.assertEqual(set(rebound['takes'][0]['checks'].values()), {'pending'})
                self.assertEqual(set(rebound['takes'][1]['checks'].values()), {'heard'})
                self.assertEqual(self.cli(rebound)[0], 2)

    def test_local_audio_replaced_at_same_path(self):
        audio = self.root / 'synthetic.wav'
        def write(value):
            with wave.open(str(audio), 'wb') as output:
                output.setparams((1, 2, 8000, 0, 'NONE', 'not compressed'))
                output.writeframes(value * 800)
        write(b'\x00\x00')
        data = fixture()
        data['takes'][0]['audio_files'] = {'dry': audio.name}
        bound = self.complete(data)
        write(b'\x01\x00')
        code, result = self.cli(bound)
        self.assertEqual(code, 2)
        self.assertEqual(result['bindings']['A'], 'stale')
        audio.unlink()
        self.assertEqual(self.cli(bound)[0], 1)

    def test_failed_and_pending_checks_remain_effective(self):
        bound = self.complete()
        bound['takes'][0]['checks']['dry'] = 'failed'
        self.assertEqual(self.cli(bound)[0], 3)
        bound['takes'][0]['checks']['dry'] = 'pending'
        self.assertEqual(self.cli(bound)[0], 2)

    def test_binding_is_deterministic_and_does_not_mark_heard(self):
        _, first = self.cli(fixture(), bind=True)
        _, second = self.cli(first, bind=True)
        self.assertEqual(first, second)
        self.assertEqual(self.cli(second)[0], 2)

    def test_malformed_material_and_binding_fail_closed(self):
        bound = self.complete()
        bound['takes'][0]['review_binding'] = {'version': 99, 'sha256': 'invalid'}
        self.assertEqual(self.cli(bound)[0], 2)
        bound['takes'][0]['audio_files'] = ['invalid']
        self.assertEqual(self.cli(bound)[0], 1)


if __name__ == '__main__':
    unittest.main()
