"""Check preview readiness, source preservation, integrity, and worker ownership."""
import contextlib
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import signal
import tempfile
import time
import unittest
from unittest.mock import patch


SPEC = importlib.util.spec_from_file_location("reference_previews", Path(__file__).with_name("reference-previews.py"))
PREVIEWS = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PREVIEWS)


class PreviewTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.inbox = self.root / "inbox"
        self.inbox.mkdir()
        self.source = self.inbox / "reference.mp4"
        self.source_bytes = b"private fixture source"
        self.source.write_bytes(self.source_bytes)
        self.jar = self.root / "probe.jar"
        self.jar.write_bytes(b"fixture decoder")
        self.digest = hashlib.sha256(self.source_bytes).hexdigest()
        self.record = {"path": str(self.source), "fingerprint": PREVIEWS.fingerprint(self.source), "status": "present"}
        self.queue = self.root / "queue.json"
        self.queue.write_text(json.dumps({"schema_version": 1,
            "config": {"inbox": str(self.inbox), "since": 0, "extensions": [".mp4"], "excluded_names": []},
            "items": {self.digest: {"sha256": self.digest, "status": "queued", "queued_at": 1, "files": [self.record]}}}))
        self.queue_bytes = self.queue.read_bytes()
        self.preview_dir = self.root / "previews" / self.digest

    def fake_probe(self, jar, arguments):
        if arguments[0] == "metadata":
            return {"ok": True, "metadata": {"duration_ms": 1500}}
        image = Path(arguments[2])
        image.write_bytes(b"\xff\xd8fixture-jpeg\xff\xd9")
        times = [round(float(value) * 1_000_000) for value in arguments[-2].split(",")]
        return {"ok": True, "source_size_bytes": Path(arguments[1]).stat().st_size,
                "samples": [{"requested_time_us": value} for value in times], "contact": {"bytes": image.stat().st_size}}

    def run_worker(self, decoder=None):
        previous_handler = signal.getsignal(signal.SIGTERM)
        output = io.StringIO()
        try:
            with patch.object(PREVIEWS, "probe", side_effect=decoder or self.fake_probe) as probe, contextlib.redirect_stdout(output):
                code = PREVIEWS.run(["--state-dir", str(self.root), "--probe-jar", str(self.jar), "--limit", "1"])
            return code, json.loads(output.getvalue()), probe.call_count
        finally:
            signal.signal(signal.SIGTERM, previous_handler)

    def test_success_and_reuse_preserve_queue_and_input(self):
        code, state, calls = self.run_worker()
        self.assertEqual((code, state["prepared"], state["errors"], calls), (0, 1, 0, 2))
        self.assertTrue((self.preview_dir / "ready.json").is_file())
        code, state, calls = self.run_worker()
        self.assertEqual((code, state["reused"], calls), (0, 1, 0))
        self.assertEqual(self.queue.read_bytes(), self.queue_bytes)
        self.assertEqual(self.source.read_bytes(), self.source_bytes)
        self.assertFalse((self.root / "previews-worker.mutex").exists())

    def test_source_change_during_decoding_cannot_be_ready(self):
        def changing_probe(jar, arguments):
            result = self.fake_probe(jar, arguments)
            if arguments[0] == "contact":
                self.source.write_bytes(b"source changed during decoder invocation")
            return result
        code, state, unused = self.run_worker(changing_probe)
        self.assertEqual((code, state["errors"], state["prepared"]), (1, 1, 0))
        self.assertIn("Source changed", state["error"])
        self.assertFalse((self.preview_dir / "ready.json").exists())
        self.assertTrue(self.source.is_file())
        self.assertEqual(self.queue.read_bytes(), self.queue_bytes)

    def test_tampered_artifact_is_not_reused(self):
        self.run_worker()
        ready = json.loads((self.preview_dir / "ready.json").read_text())
        image = self.preview_dir / ready["artifacts"]["overview"]["file"]
        image.write_bytes(b"corrupt preview")
        self.assertFalse(PREVIEWS.reusable(self.preview_dir, self.digest, PREVIEWS.sha256(self.jar)))
        code, state, calls = self.run_worker()
        self.assertEqual((code, state["prepared"], state["reused"], calls), (0, 1, 0, 2))
        self.assertEqual(self.source.read_bytes(), self.source_bytes)

    def test_active_pid_is_rejected_and_dead_pid_is_recovered(self):
        mutex = self.root / "previews-worker.mutex"
        with PREVIEWS.worker_mutex(self.root):
            with self.assertRaisesRegex(ValueError, "already active"):
                with PREVIEWS.worker_mutex(self.root):
                    self.fail("A second worker acquired an active mutex")
        mutex.mkdir()
        (mutex / "owner.json").write_text(json.dumps({"pid": 99999999}))
        with patch.object(PREVIEWS.os, "kill", side_effect=ProcessLookupError):
            with PREVIEWS.worker_mutex(self.root):
                self.assertEqual(json.loads((mutex / "owner.json").read_text())["pid"], os.getpid())
        self.assertFalse(mutex.exists())
        self.assertTrue(self.source.is_file())
        mutex.mkdir()
        old = time.time() - 120
        os.utime(mutex, (old, old))
        with PREVIEWS.worker_mutex(self.root):
            self.assertEqual(json.loads((mutex / "owner.json").read_text())["pid"], os.getpid())
        self.assertFalse(mutex.exists())

    def test_limit_counts_new_attempts_and_advances_past_ready(self):
        second = self.inbox / "second.mp4"
        second.write_bytes(b"another private reference")
        digest = hashlib.sha256(second.read_bytes()).hexdigest()
        queue = json.loads(self.queue.read_text())
        queue["items"][digest] = {"sha256": digest, "status": "queued", "queued_at": 2,
            "files": [{"path": str(second), "fingerprint": PREVIEWS.fingerprint(second), "status": "present"}]}
        self.queue.write_text(json.dumps(queue))
        before = self.queue.read_bytes()
        code, state, calls = self.run_worker()
        self.assertEqual((code, state["prepared"], state["deferred"], calls), (0, 1, 1, 2))
        code, state, calls = self.run_worker()
        self.assertEqual((code, state["reused"], state["prepared"], state["attempted"], calls), (0, 1, 1, 1, 2))
        self.assertTrue((self.root / "previews" / digest / "ready.json").is_file())
        self.assertEqual(self.queue.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
