"""Exercise the documented CLI with original temporary fixtures."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

CLI = Path(__file__).with_name('preflight.py')


class PreflightCLI(unittest.TestCase):
    def run_case(self, mutate=None):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'captions.srt').write_text('1\n00:00:00,100 --> 00:00:01,900\nA circle unfolds.\n', encoding='utf-8')
            data = {'duration_seconds': 2, 'assets': [{'path': 'captions.srt', 'role': 'captions', 'rights': 'original', 'evidence': 'Written for this fixture.'}]}
            if mutate:
                mutate(data, root)
            manifest = root / 'manifest.json'
            manifest.write_text(json.dumps(data), encoding='utf-8')
            before = {p.name: p.read_bytes() for p in root.iterdir()}
            result = subprocess.run([sys.executable, '-B', str(CLI), str(manifest)], capture_output=True, text=True)
            self.assertEqual(before, {p.name: p.read_bytes() for p in root.iterdir()})
            return result.returncode, json.loads(result.stdout)

    def test_pass(self):
        code, report = self.run_case()
        self.assertEqual(code, 0)
        self.assertEqual(report['visual_playback_listening'], 'not-reviewed')

    def test_missing_asset(self):
        self.assertEqual(self.run_case(lambda d, r: d['assets'][0].update(path='missing.wav'))[0], 1)

    def test_escape(self):
        self.assertEqual(self.run_case(lambda d, r: d['assets'][0].update(path='../outside'))[0], 1)

    def test_symlink_escape(self):
        def mutate(d, root):
            (root / 'link').symlink_to(CLI)
            d['assets'][0]['path'] = 'link'
        self.assertEqual(self.run_case(mutate)[0], 1)

    def test_unknown_rights(self):
        self.assertEqual(self.run_case(lambda d, r: d['assets'][0].update(rights='unknown'))[0], 1)

    def test_hash_mismatch(self):
        self.assertEqual(self.run_case(lambda d, r: d['assets'][0].update(sha256='0' * 64))[0], 1)

    def test_out_of_range_and_overlap(self):
        def mutate(d, root):
            (root / 'captions.srt').write_text('1\n00:00:00,000 --> 00:00:01,500\nOne\n\n2\n00:00:01,000 --> 00:00:02,100\nTwo\n')
        self.assertEqual(self.run_case(mutate)[0], 1)

    def test_invalid_input(self):
        self.assertEqual(self.run_case(lambda d, r: d.update(duration_seconds=True))[0], 2)


if __name__ == '__main__':
    unittest.main()
