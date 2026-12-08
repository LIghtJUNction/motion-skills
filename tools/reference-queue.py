#!/usr/bin/env python3
"""Local reference inbox queue; analysis and remote verification belong to its runner."""
import argparse
from collections import Counter
from contextlib import contextmanager
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import sys
import tempfile
import time


def require(condition, message):
    if not condition:
        raise ValueError(message)


def stale_mutex(path, created):
    try:
        pid = json.loads((path / "owner.json").read_text())["pid"]
    except FileNotFoundError:
        require(time.time() - created >= 60, "Queue mutex has no owner yet; retry later.")
        return
    require(type(pid) is int and pid > 0, "Invalid mutex owner; inspect state without deleting it.")
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return
    except PermissionError:
        pass
    raise ValueError(f"Queue mutex is active for PID {pid}; retry later.")


@contextmanager
def queue_mutex(state_dir):
    mutex = state_dir / "queue.mutex"
    try:
        mutex.mkdir()
    except FileExistsError:
        require(mutex.is_dir() and not mutex.is_symlink(), "Queue mutex must be a real directory.")
        previous = mutex.stat()
        stale_mutex(mutex, previous.st_mtime)
        recovery = mutex / "recovering"
        try:
            recovery.mkdir()
        except FileExistsError:
            raise ValueError("Queue mutex recovery is active or incomplete; inspect it before retrying.") from None
        try:
            current = mutex.stat()
            require((current.st_dev, current.st_ino) == (previous.st_dev, previous.st_ino), "Queue mutex changed; retry later.")
            stale_mutex(mutex, previous.st_mtime)
            (mutex / "owner.json").unlink(missing_ok=True)
        finally:
            recovery.rmdir()
        mutex.rmdir()
        mutex.mkdir()
    try:
        (mutex / "owner.json").write_text(json.dumps({"pid": os.getpid(), "created_at": time.time()}))
        yield
    finally:
        (mutex / "owner.json").unlink(missing_ok=True)
        mutex.rmdir()


def fingerprint(info):
    return {key: getattr(info, "st_" + key) for key in ("dev", "ino", "size", "mtime_ns", "ctime_ns")}


def hash_file(path, expected=None):
    before = path.lstat()
    require(stat.S_ISREG(before.st_mode), f"Not a regular non-symlink file: {path}")
    before = fingerprint(before)
    require(expected is None or before == expected, f"File changed since scan: {path}")
    digest = hashlib.sha256()
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW), "rb") as stream:
        require(fingerprint(os.fstat(stream.fileno())) == before, f"File replaced while opening: {path}")
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
        require(fingerprint(os.fstat(stream.fileno())) == before, f"File changed while hashing: {path}")
    require(fingerprint(path.lstat()) == before, f"File replaced while hashing: {path}")
    return digest.hexdigest(), before


def write_state(path, state):
    handle, temporary = tempfile.mkstemp(prefix="queue-pending-", suffix=".json", dir=path.parent)
    try:
        with os.fdopen(handle, "w") as stream:
            json.dump(state, stream, indent=2, sort_keys=True)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def owner_check(state, owner):
    lease = state.get("lease") or {}
    require(lease.get("owner") == owner and lease.get("expires_at", 0) > time.time(),
            "An active lease owned by this run is required; acquire or renew it first.")


def scope_path(state, item):
    path = Path(item["path"])
    config = state["config"]
    require(Path(config["inbox"]).resolve() == Path(config["inbox"]), "The inbox directory became a symlink.")
    require(path.is_absolute() and path.parent == Path(config["inbox"]), f"Path is outside the top-level inbox: {path}")
    require(path.suffix.lower() in config["extensions"] and path.name not in config["excluded_names"],
            f"Path is excluded from the configured scope: {path}")
    require(item["fingerprint"]["mtime_ns"] / 1e9 >= config["since"], f"Path predates the configured scope: {path}")
    return path


def receipt_check(receipt, digest):
    require(isinstance(receipt, dict) and receipt.get("sha256") == digest, "A saved receipt for this exact hash is required.")
    require(receipt.get("remote_verified") is True, "The saved receipt must explicitly confirm remote verification.")
    require(re.fullmatch(r"(?:[0-9a-fA-F]{40}|[0-9a-fA-F]{64})", receipt.get("commit", "")) is not None,
            "The saved receipt requires a full remote commit SHA.")
    require(isinstance(receipt.get("repository"), str) and receipt["repository"].strip(), "The saved receipt requires a repository.")
    require(isinstance(receipt.get("validation"), str) and receipt["validation"].strip(), "The saved receipt requires a validation summary.")
    paths = receipt.get("skill_paths")
    require(isinstance(paths, list) and paths, "The saved receipt requires affected skill paths.")
    for value in paths:
        require(isinstance(value, str) and value.startswith("skills/") and
                all(part not in ("", ".", "..") for part in value.split("/")), "Skill paths must be relative paths under skills/.")


def scan(state):
    config, errors, added, unchanged = state["config"], [], 0, 0
    known = {item["path"]: item["fingerprint"] for group in state["items"].values()
             for item in group["files"] if item["status"] == "present"}
    require(Path(config["inbox"]).resolve() == Path(config["inbox"]), "The inbox directory became a symlink.")
    for path in sorted(Path(config["inbox"]).iterdir()):
        if path.suffix.lower() not in config["extensions"] or path.name in config["excluded_names"]:
            continue
        try:
            info = path.lstat()
            if not stat.S_ISREG(info.st_mode) or info.st_mtime < config["since"]:
                continue
            if time.time() - info.st_mtime < config["stable_age"]:
                continue
            stamp = fingerprint(info)
            if known.get(str(path)) == stamp:
                unchanged += 1
                continue
            digest, stamp = hash_file(path, stamp)
            group = state["items"].setdefault(digest, {"sha256": digest, "status": "queued", "files": [], "queued_at": time.time()})
            previous = next((item for item in group["files"] if item["path"] == str(path) and item["status"] in ("present", "changed")), None)
            if previous is not None:
                previous.update(fingerprint=stamp, status="present", rescanned_at=time.time())
                continue
            for other in state["items"].values():
                for item in other["files"]:
                    if item["path"] == str(path) and item["status"] == "present":
                        item.update(status="changed", changed_at=time.time())
            group["files"].append({"path": str(path), "fingerprint": stamp, "status": "present", "seen_at": time.time()})
            if group["status"] == "deleted":
                receipt_check(group.get("receipt"), digest)
                group["status"] = "saved"
            added += 1
        except (OSError, ValueError) as error:
            errors.append({"path": str(path), "error": str(error)})
    state["last_scan"] = {"at": time.time(), "added_files": added, "unchanged_files": unchanged, "errors": errors}
    return state["last_scan"]


def delete_group(state, digest, owner, state_path):
    group = state["items"][digest]
    require(group["status"] in ("saved", "deleted"), "Only a saved, verified group may be deleted.")
    require(group.get("extraction", {}).get("sha256") == digest, "An extraction record is required before deletion.")
    receipt_check(group.get("receipt"), digest)
    require(all(item["status"] in ("present", "deleted") for item in group["files"]), "A changed or failed source blocks group deletion; rescan and inspect it.")
    pending = [item for item in group["files"] if item["status"] == "present"]
    # Validate the entire group before the first unlink. Recheck each file immediately before unlink.
    for item in pending:
        path = scope_path(state, item)
        actual, _ = hash_file(path, item["fingerprint"])
        require(actual == digest, f"Content changed since scan: {path}")
    deleted = []
    for item in pending:
        owner_check(state, owner)
        path = scope_path(state, item)
        actual, _ = hash_file(path, item["fingerprint"])
        require(actual == digest, f"Content changed since scan: {path}")
        owner_check(state, owner)
        path.unlink()
        item.update(status="deleted", deleted_at=time.time())
        deleted.append(str(path))
        write_state(state_path, state)
    if all(item["status"] == "deleted" for item in group["files"]):
        group["status"] = "deleted"
        group.setdefault("deleted_at", time.time())
    return {"sha256": digest, "deleted": deleted, "already_deleted": not pending}


def status_view(state, args):
    require(args.pending or (args.limit is None and args.offset is None), "--limit and --offset require --pending.")
    if args.summary:
        groups = list(state["items"].values())
        files = [item for group in groups for item in group["files"]]
        counts = Counter(item["status"] for item in files)
        last_scan = state.get("last_scan")
        if last_scan is not None:
            errors = last_scan.get("errors", [])
            last_scan = {**last_scan, "errors": errors[:5], "error_count": len(errors), "errors_truncated": len(errors) > 5}
        return {"total_groups": len(groups), "groups_by_status": dict(Counter(group["status"] for group in groups)),
                "total_files": len(files), "present_files": counts["present"], "deleted_files": counts["deleted"],
                "changed_files": counts["changed"], "freed_bytes": sum(item["fingerprint"]["size"] for item in files if item["status"] == "deleted"),
                "lease": state.get("lease"), "config": state["config"], "last_scan": last_scan}
    if args.pending:
        limit, offset = args.limit if args.limit is not None else 20, args.offset if args.offset is not None else 0
        require(1 <= limit <= 100 and offset >= 0, "Pending page limit must be 1–100 and offset must be nonnegative.")
        pending = []
        for group in sorted(state["items"].values(), key=lambda item: (item["queued_at"], item["sha256"])):
            present = [item for item in group["files"] if item["status"] == "present"]
            if present:
                pending.append({"sha256": group["sha256"], "status": group["status"], "queued_at": group["queued_at"],
                                "present_files": len(present), "source": {"path": present[0]["path"], "size": present[0]["fingerprint"]["size"]}})
        page = pending[offset:offset + limit]
        following = offset + len(page)
        return {"total": len(pending), "offset": offset, "limit": limit, "returned": len(page),
                "next_offset": following if following < len(pending) else None, "groups": page}
    return state


def parser():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--state-dir", required=True, type=Path)
    commands = cli.add_subparsers(dest="command", required=True)
    init = commands.add_parser("init")
    init.add_argument("--inbox", required=True, type=Path)
    init.add_argument("--since", required=True, help="ISO 8601 timestamp with timezone")
    init.add_argument("--extension", action="append")
    init.add_argument("--exclude", action="append", default=[])
    init.add_argument("--stable-age", type=int, default=60)
    status = commands.add_parser("status")
    views = status.add_mutually_exclusive_group()
    views.add_argument("--summary", action="store_true")
    views.add_argument("--pending", action="store_true")
    status.add_argument("--limit", type=int)
    status.add_argument("--offset", type=int)
    lease = commands.add_parser("lease")
    lease.add_argument("action", choices=("acquire", "renew", "release"))
    lease.add_argument("--owner", required=True)
    lease.add_argument("--ttl", type=int, default=900)
    for name in ("scan", "extracted", "failed", "saved", "delete"):
        command = commands.add_parser(name)
        command.add_argument("--owner", required=True)
        if name != "scan":
            command.add_argument("--hash", required=True)
        if name in ("extracted", "failed"):
            command.add_argument("--summary", required=True)
        if name == "saved":
            for flag in ("repository", "commit", "validation"):
                command.add_argument("--" + flag, required=True)
            command.add_argument("--skill-path", action="append", required=True)
            command.add_argument("--remote-verified", action="store_true")
    return cli


def run(argv=None):
    args = parser().parse_args(argv)
    require(args.state_dir.is_absolute(), "--state-dir must be absolute.")
    if args.command == "init":
        args.state_dir.mkdir(parents=True, exist_ok=True)
    state_path = args.state_dir / "queue.json"
    with queue_mutex(args.state_dir):
        if args.command == "init":
            require(not state_path.exists(), "Queue is already initialized; existing state will not be overwritten.")
            require(args.inbox.is_absolute() and args.inbox.is_dir(), "--inbox must be an existing absolute directory.")
            since = dt.datetime.fromisoformat(args.since.replace("Z", "+00:00"))
            require(since.tzinfo is not None, "--since requires a timezone.")
            require(args.stable_age >= 60, "--stable-age must be at least 60 seconds.")
            extensions = sorted(set(value.lower() for value in (args.extension or [".mp4"])))
            require(all(re.fullmatch(r"\.[a-z0-9]+", value) for value in extensions), "Extensions must look like .mp4.")
            require(all(value and Path(value).name == value and value not in (".", "..") for value in args.exclude), "Exclusions must be exact top-level filenames.")
            state = {"schema_version": 1, "config": {"inbox": str(args.inbox.resolve()), "since": since.timestamp(),
                     "stable_age": args.stable_age, "extensions": extensions, "excluded_names": args.exclude}, "items": {}, "lease": None}
            result = state
        else:
            require(state_path.is_file(), "Queue is not initialized.")
            state = json.loads(state_path.read_text())
            require(state.get("schema_version") == 1, "Unsupported queue schema.")
            if args.command == "status":
                return status_view(state, args)
            if args.command == "lease":
                require(args.owner.strip() and 1 <= args.ttl <= 86400, "Lease owner must be nonempty and TTL must be 1–86400 seconds.")
                old = state.get("lease") or {}
                if args.action == "acquire":
                    require(old.get("expires_at", 0) <= time.time() or old.get("owner") == args.owner, "Another run owns the active lease.")
                elif args.action == "renew":
                    owner_check(state, args.owner)
                else:
                    require(old.get("owner") == args.owner, "Only the lease owner may release it.")
                state["lease"] = None if args.action == "release" else {"owner": args.owner, "expires_at": time.time() + args.ttl}
                result = {"lease": state["lease"]}
            else:
                owner_check(state, args.owner)
                if args.command == "scan":
                    result = scan(state)
                    owner_check(state, args.owner)
                else:
                    require(re.fullmatch(r"[a-f0-9]{64}", args.hash) and args.hash in state["items"], "Unknown SHA-256; scan the source first.")
                    group = state["items"][args.hash]
                    if args.command in ("extracted", "failed"):
                        require(args.summary.strip(), "An extraction or failure summary is required.")
                        require(group["status"] not in ("saved", "deleted"), "Saved receipts are immutable; do not reset completed work.")
                        group["status"] = args.command
                        group["extraction" if args.command == "extracted" else "failure"] = {"sha256": args.hash, "summary": args.summary, "at": time.time()}
                        result = group
                    elif args.command == "saved":
                        require(group["status"] == "extracted" and group.get("extraction"), "Record successful extraction before saving a receipt.")
                        receipt = {"sha256": args.hash, "repository": args.repository, "commit": args.commit,
                                   "skill_paths": args.skill_path, "validation": args.validation,
                                   "remote_verified": args.remote_verified, "saved_at": time.time()}
                        receipt_check(receipt, args.hash)
                        group.update(status="saved", receipt=receipt)
                        result = group
                    else:
                        result = delete_group(state, args.hash, args.owner, state_path)
        write_state(state_path, state)
        return result


if __name__ == "__main__":
    try:
        print(json.dumps(run(), indent=2, sort_keys=True))
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"Queue failed: {error}", file=sys.stderr)
        sys.exit(1)
