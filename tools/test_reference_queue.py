"""Deletion tests use only sources and state inside each test's temporary directory."""
import hashlib
import errno
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import time
import unittest
from unittest import mock

SPEC = importlib.util.spec_from_file_location("reference_queue", Path(__file__).with_name("reference-queue.py"))
QUEUE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(QUEUE)


class ReferenceQueueTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="reference-queue-test-")
        self.root = Path(self.temporary.name)
        self.inbox, self.state_dir = self.root / "inbox", self.root / "state"
        self.inbox.mkdir()
        self.command("init", "--inbox", str(self.inbox), "--since", "1970-01-01T00:00:00Z", "--exclude", "excluded.mp4")
        self.command("lease", "acquire", "--owner", "run-a")

    def tearDown(self):
        self.temporary.cleanup()

    def command(self, *args):
        return QUEUE.run(["--state-dir", str(self.state_dir), *args])

    def action(self, name, digest=None, *args):
        flags = [name, "--owner", "run-a"]
        if digest is not None:
            flags.extend(["--hash", digest])
        return self.command(*flags, *args)

    def source(self, name="reference.mp4", content=b"neutral reference bytes"):
        path = self.inbox / name
        path.write_bytes(content)
        os.utime(path, (time.time() - 120, time.time() - 120))
        return path, hashlib.sha256(content).hexdigest()

    def save(self, digest):
        self.action("extracted", digest, "--summary", "Reusable timing technique extracted; source inspected.")
        return self.action("saved", digest, "--repository", "https://example.invalid/team/techniques",
                           "--commit", "a" * 40, "--skill-path", "skills/example/SKILL.md",
                           "--validation", "Targeted helper checks passed; remote commit and paths checked.", "--remote-verified")

    def rewrite(self, state):
        (self.state_dir / "queue.json").write_text(json.dumps(state))

    def test_unprocessed_and_failed_groups_cannot_be_deleted(self):
        path, digest = self.source()
        self.action("scan")
        with self.assertRaisesRegex(ValueError, "Only a saved"):
            self.action("delete", digest)
        self.action("failed", digest, "--summary", "Source could not be decoded.")
        with self.assertRaisesRegex(ValueError, "Only a saved"):
            self.action("delete", digest)
        self.assertTrue(path.exists())

    def test_saved_requires_extraction_full_commit_and_explicit_remote_verification(self):
        path, digest = self.source()
        self.action("scan")
        flags = ("--repository", "https://example.invalid/team/techniques", "--commit", "b" * 40,
                 "--skill-path", "skills/example/SKILL.md", "--validation", "Checked.")
        with self.assertRaisesRegex(ValueError, "extraction"):
            self.action("saved", digest, *flags, "--remote-verified")
        self.action("extracted", digest, "--summary", "Extracted.")
        with self.assertRaisesRegex(ValueError, "remote verification"):
            self.action("saved", digest, *flags)
        with self.assertRaisesRegex(ValueError, "full remote commit"):
            self.action("saved", digest, *flags, "--commit", "abc123", "--remote-verified")
        with self.assertRaisesRegex(ValueError, "Only a saved"):
            self.action("delete", digest)
        self.assertTrue(path.exists())

    def test_duplicate_content_deletes_as_one_group_and_keeps_receipts(self):
        first, digest = self.source("first.mp4")
        second, _ = self.source("second.mp4")
        self.action("scan")
        self.assertEqual(len(self.command("status")["items"]), 1)
        receipt = self.save(digest)["receipt"]
        deleted = self.action("delete", digest)
        self.assertEqual(set(deleted["deleted"]), {str(first), str(second)})
        self.assertFalse(first.exists() or second.exists())
        completed = self.command("status")["items"][digest]
        timestamps = [item["deleted_at"] for item in completed["files"]]
        self.assertEqual(completed["receipt"], receipt)
        self.assertEqual(completed["status"], "deleted")
        self.assertTrue(self.action("delete", digest)["already_deleted"])
        self.assertEqual([item["deleted_at"] for item in self.command("status")["items"][digest]["files"]], timestamps)
        self.assertTrue((self.state_dir / "queue.json").is_file())

    def test_later_duplicate_reuses_receipt_including_same_filename(self):
        path, digest = self.source()
        self.action("scan")
        receipt = self.save(digest)["receipt"]
        self.action("delete", digest)
        original = self.command("status")["items"][digest]["files"][0].copy()
        self.source()
        self.action("scan")
        group = self.command("status")["items"][digest]
        self.assertEqual(group["status"], "saved")
        self.assertEqual(group["receipt"], receipt)
        self.assertEqual(group["files"][0], original)
        self.assertEqual(len(group["files"]), 2)
        self.action("delete", digest)
        self.assertFalse(path.exists())

    def test_status_summary_counts_deleted_bytes_and_keeps_full_status_unchanged(self):
        _, completed = self.source("completed-a.mp4", b"completed")
        self.source("completed-b.mp4", b"completed")
        self.source("pending.mp4", b"pending")
        self.action("scan")
        self.save(completed)
        self.action("delete", completed)
        original = self.command("status")
        original["last_scan"]["errors"] = [{"path": f"unreadable-{i}.mp4", "error": "Unreadable"} for i in range(8)]
        self.rewrite(original)
        summary = self.command("status", "--summary")
        self.assertEqual(summary["groups_by_status"], {"deleted": 1, "queued": 1})
        self.assertEqual((summary["total_files"], summary["present_files"], summary["deleted_files"]), (3, 1, 2))
        self.assertEqual(summary["freed_bytes"], 2 * len(b"completed"))
        self.assertEqual(summary["lease"], original["lease"])
        self.assertEqual(summary["config"], original["config"])
        self.assertEqual(summary["last_scan"]["error_count"], 8)
        self.assertEqual(len(summary["last_scan"]["errors"]), 5)
        self.assertTrue(summary["last_scan"]["errors_truncated"])
        self.assertNotIn("items", summary)
        self.assertEqual(self.command("status"), original)

    def test_pending_status_paginates_present_groups_without_full_histories(self):
        hashes = [self.source(f"reference-{i}.mp4", f"reference {i}".encode())[1] for i in range(5)]
        self.source("duplicate.mp4", b"reference 0")
        self.action("scan")
        self.save(hashes[0])
        self.save(hashes[-1])
        self.action("delete", hashes[-1])
        first = self.command("status", "--pending", "--limit", "2", "--offset", "0")
        second = self.command("status", "--pending", "--limit", "2", "--offset", str(first["next_offset"]))
        groups = first["groups"] + second["groups"]
        self.assertEqual(first["total"], 4)
        self.assertEqual((first["returned"], second["returned"]), (2, 2))
        self.assertIsNone(second["next_offset"])
        self.assertEqual({item["sha256"] for item in groups}, set(hashes[:-1]))
        duplicate = next(item for item in groups if item["sha256"] == hashes[0])
        self.assertEqual((duplicate["status"], duplicate["present_files"]), ("saved", 2))
        self.assertTrue(all(Path(item["source"]["path"]).is_file() and "files" not in item for item in groups))
        empty = self.command("status", "--pending", "--offset", "20")
        self.assertEqual(empty["groups"], [])
        self.assertIsNone(empty["next_offset"])
        for flags in (("--pending", "--limit", "101"), ("--pending", "--offset", "-1"), ("--limit", "2")):
            with self.assertRaises(ValueError):
                self.command("status", *flags)

    def test_changed_file_blocks_whole_group_before_any_delete(self):
        first, digest = self.source("first.mp4")
        second, _ = self.source("second.mp4")
        self.action("scan")
        self.save(digest)
        second.write_bytes(b"changed source")
        with self.assertRaisesRegex(ValueError, "changed since scan"):
            self.action("delete", digest)
        self.assertTrue(first.exists() and second.exists())

    def test_replaced_symlink_and_its_target_are_preserved(self):
        path, digest = self.source()
        self.action("scan")
        self.save(digest)
        outside = self.root / "outside.mp4"
        outside.write_bytes(path.read_bytes())
        path.unlink()
        path.symlink_to(outside)
        with self.assertRaisesRegex(ValueError, "non-symlink"):
            self.action("delete", digest)
        self.assertTrue(path.is_symlink())
        self.assertTrue(outside.is_file())

    def test_out_of_inbox_manifest_path_is_denied(self):
        path, digest = self.source()
        self.action("scan")
        self.save(digest)
        outside = self.root / "outside.mp4"
        outside.write_bytes(path.read_bytes())
        state = self.command("status")
        item = state["items"][digest]["files"][0]
        item["path"] = str(outside)
        item["fingerprint"] = QUEUE.hash_file(outside)[1]
        self.rewrite(state)
        with self.assertRaisesRegex(ValueError, "outside the top-level inbox"):
            self.action("delete", digest)
        self.assertTrue(path.exists() and outside.exists())

    def test_missing_or_unverified_receipt_cannot_authorize_delete(self):
        path, digest = self.source()
        self.action("scan")
        self.save(digest)
        state = self.command("status")
        state["items"][digest]["receipt"]["remote_verified"] = False
        self.rewrite(state)
        with self.assertRaisesRegex(ValueError, "remote verification"):
            self.action("delete", digest)
        del state["items"][digest]["receipt"]
        self.rewrite(state)
        with self.assertRaisesRegex(ValueError, "saved receipt"):
            self.action("delete", digest)
        self.assertTrue(path.exists())

    def test_scan_obeys_scope_and_stability_and_never_recurses(self):
        _, digest = self.source()
        self.source("excluded.mp4", b"excluded")
        self.source("unknown.txt", b"unknown")
        old, _ = self.source("old.mp4", b"old")
        os.utime(old, (-1, -1))
        recent, _ = self.source("incomplete.mp4", b"new")
        os.utime(recent, None)
        (self.inbox / "nested").mkdir()
        (self.inbox / "nested" / "nested.mp4").write_bytes(b"nested")
        (self.inbox / "link.mp4").symlink_to(old)
        self.action("scan")
        self.assertEqual(list(self.command("status")["items"]), [digest])

    def test_unchanged_scan_uses_metadata_but_delete_still_rehashes(self):
        path, digest = self.source()
        self.action("scan")
        with mock.patch.object(QUEUE, "hash_file", side_effect=AssertionError("Unexpected repeat hash")):
            result = self.action("scan")
        self.assertEqual(result["unchanged_files"], 1)
        self.assertEqual(self.command("status")["items"][digest]["status"], "queued")
        self.save(digest)
        with mock.patch.object(QUEUE, "hash_file", wraps=QUEUE.hash_file) as hasher:
            self.action("delete", digest)
        self.assertEqual(hasher.call_count, 2)
        self.assertFalse(path.exists())

    def test_lease_collision_expiry_and_wrong_owner_are_enforced(self):
        with self.assertRaisesRegex(ValueError, "Another run"):
            self.command("lease", "acquire", "--owner", "run-b")
        with self.assertRaisesRegex(ValueError, "active lease"):
            self.command("scan", "--owner", "run-b")
        with self.assertRaisesRegex(ValueError, "Only the lease owner"):
            self.command("lease", "release", "--owner", "run-b")
        expiry = self.command("status")["lease"]["expires_at"]
        with mock.patch.object(QUEUE.time, "time", return_value=expiry + 1):
            self.command("lease", "acquire", "--owner", "run-b")
            with self.assertRaisesRegex(ValueError, "active lease"):
                self.command("lease", "renew", "--owner", "run-a")
            self.command("lease", "release", "--owner", "run-b")
        self.assertIsNone(self.command("status")["lease"])

    def test_shared_storage_does_not_require_flock(self):
        with mock.patch("fcntl.flock", side_effect=OSError(errno.ENOSYS, "Function not implemented")):
            self.assertEqual(self.command("status")["schema_version"], 1)

    def test_active_mutex_fails_fast_and_keeps_owner_record(self):
        with QUEUE.queue_mutex(self.state_dir):
            with self.assertRaisesRegex(ValueError, "mutex is active"):
                self.command("status")
            self.assertEqual(json.loads((self.state_dir / "queue.mutex" / "owner.json").read_text())["pid"], os.getpid())
        self.assertFalse((self.state_dir / "queue.mutex").exists())

    def test_dead_mutex_holder_is_recovered(self):
        mutex = self.state_dir / "queue.mutex"
        mutex.mkdir()
        (mutex / "owner.json").write_text(json.dumps({"pid": 123456, "created_at": time.time() - 120}))
        with mock.patch.object(QUEUE.os, "kill", side_effect=ProcessLookupError) as check:
            self.assertEqual(self.command("status")["schema_version"], 1)
        check.assert_called_with(123456, 0)
        self.assertFalse(mutex.exists())

    def test_ownerless_mutex_requires_age_before_recovery(self):
        mutex = self.state_dir / "queue.mutex"
        mutex.mkdir()
        with self.assertRaisesRegex(ValueError, "no owner yet"):
            self.command("status")
        os.utime(mutex, (time.time() - 120, time.time() - 120))
        self.assertEqual(self.command("status")["schema_version"], 1)
        self.assertFalse(mutex.exists())

    def test_source_modified_during_hash_is_rejected(self):
        path, _ = self.source()
        digest = hashlib.sha256()

        class MutatingDigest:
            changed = False

            def update(self, chunk):
                digest.update(chunk)
                if not self.changed:
                    self.changed = True
                    path.write_bytes(b"changed while reading")

            def hexdigest(self):
                return digest.hexdigest()

        with mock.patch.object(QUEUE.hashlib, "sha256", return_value=MutatingDigest()):
            with self.assertRaisesRegex(ValueError, "changed while hashing"):
                QUEUE.hash_file(path)
        self.assertTrue(path.exists())


if __name__ == "__main__":
    unittest.main()
