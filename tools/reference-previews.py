#!/usr/bin/env python3
"""Prepare private sparse overviews from one queue snapshot; never change queue receipts or inputs."""
import argparse
from contextlib import contextmanager
import hashlib
import json
import math
import os
from pathlib import Path
import re
import signal
import stat
import subprocess
import tempfile
import time


def require(condition, message):
    if not condition:
        raise ValueError(message)


def fingerprint(path):
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode), "Source must be a regular, non-symlink file")
    return {key: getattr(info, "st_" + key) for key in ("dev", "ino", "size", "mtime_ns", "ctime_ns")}


def write_json(path, value):
    fd, temporary = tempfile.mkstemp(prefix=path.name + ".pending-", dir=path.parent)
    with os.fdopen(fd, "w") as stream:
        json.dump(value, stream, indent=2, sort_keys=True)
        stream.write("\n")
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, path)


def dead_owner(mutex, created):
    try:
        pid = json.loads((mutex / "owner.json").read_text())["pid"]
    except FileNotFoundError:
        require(time.time() - created >= 60, "Preview mutex has no owner yet; retry later")
        return
    require(type(pid) is int and pid > 0, "Invalid preview owner; inspect the mutex")
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return
    except PermissionError:
        pass
    raise ValueError(f"Preview worker is already active: PID {pid}")


@contextmanager
def worker_mutex(state_dir):
    mutex = state_dir / "previews-worker.mutex"
    try:
        mutex.mkdir()
    except FileExistsError:
        require(mutex.is_dir() and not mutex.is_symlink(), "Preview mutex must be a real directory")
        previous = mutex.stat()
        dead_owner(mutex, previous.st_mtime)
        recovery = mutex / "recovering"
        recovery.mkdir()  # One recovery owner; an interrupted recovery needs inspection.
        try:
            current = mutex.stat()
            require((current.st_dev, current.st_ino) == (previous.st_dev, previous.st_ino), "Preview mutex changed")
            dead_owner(mutex, previous.st_mtime)
            (mutex / "owner.json").unlink(missing_ok=True)
        finally:
            recovery.rmdir()
        mutex.rmdir()
        mutex.mkdir()
    try:
        write_json(mutex / "owner.json", {"pid": os.getpid(), "started_at": time.time()})
        yield
    finally:
        (mutex / "owner.json").unlink(missing_ok=True)
        mutex.rmdir()


def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def source_record(group, config):
    for record in group["files"]:
        if record["status"] != "present":
            continue
        path = Path(record["path"])
        require(path.is_absolute() and path.parent == Path(config["inbox"]), "Source is outside the configured inbox")
        require(path.suffix.lower() in config["extensions"] and path.name not in config["excluded_names"], "Source is excluded")
        require(record["fingerprint"]["mtime_ns"] / 1e9 >= config["since"], "Source predates the configured scope")
        try:
            if fingerprint(path) == record["fingerprint"]:
                return record
        except OSError:
            continue
    raise ValueError("No present source matches all queue fingerprint fields")


def probe(jar, arguments):
    result = subprocess.run(["/system/bin/app_process64", "/system/bin", "MotionVideoProbe", *arguments],
                            env=dict(os.environ, CLASSPATH=str(jar)), capture_output=True, text=True, timeout=90)
    require(result.returncode == 0, f"Probe exit {result.returncode}: {result.stderr[-3000:]} {result.stdout[-1000:]}")
    data = json.loads(result.stdout)
    require(data.get("ok") is True, "Probe did not report success")
    return data


def artifact(path, root):
    return {"file": str(path.relative_to(root)), "bytes": path.stat().st_size, "sha256": sha256(path)}


def reusable(root, digest, tool_sha):
    try:
        ready = json.loads((root / "ready.json").read_text())
        require(ready["schema_version"] == 1 and ready["status"] == "ready" and ready["sha256"] == digest, "Invalid ready record")
        require(ready["probe"]["sha256"] == tool_sha, "Preview tool changed")
        require(set(ready["artifacts"]) == {"metadata", "sampling", "overview"}, "Incomplete preview manifest")
        for item in ready["artifacts"].values():
            path = (root / item["file"]).resolve()
            require(path.is_relative_to(root.resolve()), "Preview artifact escapes its directory")
            require(path.stat().st_size == item["bytes"] and sha256(path) == item["sha256"], "Preview artifact changed")
        return True
    except (OSError, KeyError, TypeError, ValueError):
        return False


def prepare(args, snapshot, digest, group, snapshot_sha, tool_sha):
    record = source_record(group, snapshot["config"])
    source = Path(record["path"])
    root = args.state_dir / "previews" / digest
    root.mkdir(parents=True, exist_ok=True)
    require(not root.is_symlink() and not root.parent.is_symlink(), "Preview directories must not be symlinks")
    if reusable(root, digest, tool_sha):
        require(fingerprint(source) == record["fingerprint"], "Source changed while reusing preview")
        return "reused"
    attempt = Path(tempfile.mkdtemp(prefix="attempt-", dir=root))
    metadata = probe(args.probe_jar, ["metadata", str(source)])
    duration = metadata["metadata"]["duration_ms"]
    require(type(duration) is int and duration > 0, "No positive duration metadata")
    require(fingerprint(source) == record["fingerprint"], "Source changed during metadata extraction")
    count = min(48, max(16, math.ceil(duration / 500) + 1))
    last_us = max(0, duration * 1000 - 1000)
    times_us = sorted({i * last_us // (count - 1) for i in range(count)})
    times = ",".join(f"{value // 1000000}.{value % 1000000:06d}" for value in times_us)
    image = attempt / "overview.jpg"
    contact = probe(args.probe_jar, ["contact", str(source), str(image), "320", "320", "4", "70", times, "closest"])
    require(len(contact["samples"]) == len(times_us), "Preview sample count mismatch")
    require([item["requested_time_us"] for item in contact["samples"]] == times_us, "Preview sample times mismatch")
    require(contact["source_size_bytes"] == record["fingerprint"]["size"], "Probe source size mismatch")
    with image.open("rb") as stream:
        require(stream.read(2) == b"\xff\xd8", "Invalid JPEG start")
        stream.seek(-2, os.SEEK_END)
        require(stream.read() == b"\xff\xd9", "Incomplete JPEG")
    require(image.stat().st_size == contact["contact"]["bytes"] > 4, "Preview byte count mismatch")
    write_json(attempt / "metadata.json", metadata)
    write_json(attempt / "overview.json", contact)
    artifacts = {name: artifact(attempt / filename, root) for name, filename in
                 (("metadata", "metadata.json"), ("sampling", "overview.json"), ("overview", "overview.jpg"))}
    require(fingerprint(source) == record["fingerprint"], "Source changed during preview extraction")
    require(sha256(args.probe_jar) == tool_sha, "Probe JAR changed during preview extraction")
    write_json(root / "ready.json", {"schema_version": 1, "status": "ready", "sha256": digest,
               "prepared_at": time.time(), "queue_snapshot_sha256": snapshot_sha, "source": record,
               "probe": {"jar": str(args.probe_jar), "sha256": tool_sha}, "artifacts": artifacts,
               "evidence": {"kind": "sparse-overview", "max_samples": 48, "sample_count": len(times_us),
                            "actual_pts_available": False, "exact_index_review_required": True}})
    return "prepared"


def run(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--state-dir", type=Path, required=True)
    cli.add_argument("--probe-jar", type=Path, required=True)
    cli.add_argument("--limit", type=int)
    args = cli.parse_args(argv)
    require(args.state_dir.is_absolute() and args.state_dir.is_dir(), "State directory must exist and be absolute")
    require(args.probe_jar.is_absolute() and args.probe_jar.is_file(), "Probe JAR must exist and be absolute")
    require(args.limit is None or args.limit > 0, "Limit must be positive")
    os.umask(0o077)
    def interrupted(*unused):
        raise KeyboardInterrupt()
    signal.signal(signal.SIGTERM, interrupted)
    with worker_mutex(args.state_dir):
        raw = (args.state_dir / "queue.json").read_bytes()
        snapshot = json.loads(raw)
        require(snapshot["schema_version"] == 1, "Unsupported queue schema")
        require(Path(snapshot["config"]["inbox"]).resolve() == Path(snapshot["config"]["inbox"]), "Inbox became a symlink")
        selected = [(digest, group) for digest, group in snapshot["items"].items()
                    if group["status"] in ("queued", "pending") and any(f["status"] == "present" for f in group["files"])]
        selected.sort(key=lambda item: (item[1].get("queued_at", 0), item[0]))
        snapshot_sha, tool_sha = hashlib.sha256(raw).hexdigest(), sha256(args.probe_jar)
        state = {"pid": os.getpid(), "status": "running", "started_at": time.time(), "selected": len(selected),
                 "prepared": 0, "reused": 0, "errors": 0, "attempted": 0, "limit": args.limit,
                 "queue_snapshot_sha256": snapshot_sha}
        def report(event, **details):
            state.update(updated_at=time.time(), **details)
            write_json(args.state_dir / "previews-worker.json", state)
            with (args.state_dir / "previews-worker.log.jsonl").open("a") as log:
                log.write(json.dumps({"event": event, **state}) + "\n")
                log.flush()
                os.fsync(log.fileno())
        report("started", current_sha256=None)
        try:
            for digest, group in selected:
                if args.limit is not None and state["attempted"] >= args.limit:
                    break
                report("processing", current_sha256=digest, error=None)
                try:
                    require(re.fullmatch(r"[0-9a-f]{64}", digest) is not None and group["sha256"] == digest, "Invalid queue content hash")
                    outcome = prepare(args, snapshot, digest, group, snapshot_sha, tool_sha)
                    state[outcome] += 1
                    state["attempted"] += outcome != "reused"
                    report(outcome)
                except Exception as error:
                    state["errors"] += 1
                    state["attempted"] += 1
                    report("error", error=f"{type(error).__name__}: {error}")
        except BaseException:
            report("interrupted", status="interrupted")
            raise
        report("finished", status="finished", current_sha256=None,
               deferred=len(selected) - state["prepared"] - state["reused"] - state["errors"])
        print(json.dumps(state))
        return 1 if state["errors"] else 0


if __name__ == "__main__":
    try:
        raise SystemExit(run())
    except KeyboardInterrupt:
        raise SystemExit(130)
