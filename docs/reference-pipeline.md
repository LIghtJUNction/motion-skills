# Process a reference inbox asynchronously

Use [reference-queue.py](../tools/reference-queue.py) to keep downloaded references until their reusable techniques have been extracted, validated, saved to a remote repository, and checked there. The controller records local work and authorizes deletion from those records. An hourly AI runner performs the analysis and repository work; the controller does not analyze video or start a watcher or scheduler.

Keep the inbox, queue state, source filenames, source analysis, extracted frames, and rendered media outside the public repository. Follow [the reference boundary](../skills/motion-skills/references/private-reference-boundary.md): source audio, transcripts, subtitles, exact shot maps, identifying descriptions, hashes, URLs, logs, sidecar reports and encoded representations also remain private. Do not upload references or derivatives to external analysis services, draft Releases, public storage or CI artifacts. Commit only independently written reusable skill instructions, generic prompts, neutral examples, helpers, and their tests within the user's scope. A methods-only update creates no public media demonstration. Choose the existing skill to extend or the new technique to add from each video's transferable behavior, rather than creating a separate package for every reference.

## Initialize a bounded inbox

The controller uses Python 3 with its standard library on Linux or Android. Configure an existing absolute inbox and an explicit absolute state directory. The directory contains visible `queue.json` state and a temporary `queue.mutex` directory while a command runs. Keep the JSON state between runs; it holds both pending work and completed receipts.

```bash
python3 tools/reference-queue.py --state-dir /absolute/private-state init \
  --inbox /absolute/download-inbox \
  --since 2026-01-01T00:00:00Z \
  --extension .mp4 \
  --exclude generated-preview.mp4
```

Set `--since` to the intended start of this inbox's processing scope, including a timezone. The cutoff uses file modification time. Repeat `--extension` or `--exclude` as needed; extensions default to `.mp4`, and exclusions match exact filenames. Initialization refuses to overwrite an existing queue.

Scans inspect only the inbox's top level. They ignore directories, symlinks, unsupported extensions, excluded names, files before the cutoff, and files modified within the last 60 seconds. `--stable-age` can increase that interval but cannot reduce it below 60 seconds. This interval detects recent writing; the runner still needs to verify that the video is complete and decodable before recording extraction.

New or changed candidates are hashed with SHA-256. The controller checks file metadata before opening, after opening, after reading, and again at the path. Identical content shares one queue group. Later scans skip rehashing a present file only when its exact path, device, inode, size, modification time, and change time remain unchanged. Deletion always rehashes the source.

## Give each run a lease

Use a different owner ID for each manual or scheduled run. An active lease prevents a second run from taking over the same queue. An atomic directory mutex also serializes individual controller commands without requiring filesystem support for `flock`, and queue writes replace the JSON file atomically.

```bash
python3 tools/reference-queue.py --state-dir /absolute/private-state lease acquire \
  --owner run-unique-id --ttl 900
python3 tools/reference-queue.py --state-dir /absolute/private-state scan \
  --owner run-unique-id
python3 tools/reference-queue.py --state-dir /absolute/private-state status --summary
python3 tools/reference-queue.py --state-dir /absolute/private-state status --pending --limit 20 --offset 0
```

Renew before the lease expires with `lease renew --owner run-unique-id --ttl 900`. Release it with `lease release --owner run-unique-id`. TTL is in seconds and must be between 1 and 86,400; the default is 900. An expired lease can be acquired by another owner. A runner that loses ownership must stop its queue work and reacquire before proceeding. Choose enough time for a scan or deletion's local hashing, and renew between analysis stages.

The mutex records its process ID and fails immediately if that process is alive. A confirmed dead process's mutex can be recovered; an ownerless directory must be at least 60 seconds old before recovery. A permission error while checking a PID is treated as a live holder. An interrupted mutex recovery is left for inspection rather than guessed away. All runners must use the same device process namespace and state directory.

All commands return JSON on success. Failures return a nonzero exit status and an explicit error. Use the bounded status views over remote command channels:

| Command | Result |
| --- | --- |
| `status --summary` | Group counts by status, present/deleted/changed file counts, deleted-source byte total in `freed_bytes`, lease, config, and latest scan. Scan errors are limited to five examples with `error_count` and `errors_truncated`. |
| `status --pending --limit 20 --offset 0` | Groups that still contain present sources, including saved duplicates awaiting deletion. Returns `total`, `offset`, `limit`, `returned`, `next_offset`, and compact `groups`. Each group includes its hash, status, queue time, present-file count, and one `source` with exact path and size. |
| `status` | The full unchanged manifest, including every receipt and source record; suitable for local programmatic access. |

Pending pages default to 20 groups; `--limit` must be 1–100 and `--offset` nonnegative. Follow `next_offset` until it is `null`. Pages omit duplicate history and long processing records to keep remote output small. Collect pages before processing them, or restart at offset zero after processing, because completed groups leave the pending list. `freed_bytes` totals recorded source-file sizes; it is not a measurement of filesystem free space. Inspect `last_scan.error_count` and its examples; a successful scan can record individual files that could not be read safely.

## Run the hourly analysis cycle

Configure an actual hourly AI automation separately, with access to the device, this controller, and the skill repository. Each invocation should carry out this sequence:

1. Reconnect to the configured device, acquire a unique lease, scan, and read `status --summary` plus paginated `status --pending`. If another run owns the lease, leave the queue for the next invocation.
2. Dispatch each group with a present source by its recorded state. For `saved`, verify its existing remote receipt and delete the eligible duplicate through the controller. For `extracted`, resume the unfinished validation and remote-save steps. For `queued` or a retryable `failed` group, inspect the video and its relevant motion sequences privately. Confirm the download is complete; keep failed or ambiguous material for another attempt.
3. Extract reusable relationships: timing, transitions, coordinate systems, evidence handling, or interaction behavior. Update the appropriate skill and master routing when needed, keeping source-specific names and footage out of the repository. If a verified existing skill already covers the complete finding, record that mapping and reuse its verified remote commit rather than making a cosmetic edit. Record successful extraction locally.
4. Run the checks required by those changes. Before committing or uploading anything, review the complete proposed text and exact staged path list for source-derived or identifying content, including inline encodings and generated bundles. Save only the permitted changes on the authorized repository branch, push them, and independently inspect the full remote commit and affected skill paths. Follow the repository's current validation policy before asserting completion.
5. Record the private saved receipt only after the remote text paths have been verified. Then delete that completed content group through the controller. Continue with other groups while the lease and execution window allow; release the lease when done.

The lease protects cooperative runners using this state directory. Keep a unique ID per run, and do not let another process replace inbox files while a deletion command is running. An unreachable device, lost lease, failed check, or unsuccessful push leaves the source undeleted. A schedule creates periodic attempts, not uninterrupted monitoring; files arriving between invocations wait for a later run.

## Record extraction and remote storage separately

The state transitions are explicit:

| Group status | Meaning | Deletion |
| --- | --- | --- |
| `queued` | Source discovered; analysis is still pending | Denied |
| `extracted` | Runner recorded successful analysis and skill extraction | Denied |
| `failed` | Runner recorded a failed processing attempt | Denied |
| `saved` | Extraction has a complete, explicitly verified remote receipt | Eligible after file checks |
| `deleted` | All tracked sources in the group were deleted; receipts remain | Repeated deletion makes no changes |

Replace `CONTENT_SHA256` with a hash returned by `status`; it is not a filename.

```bash
python3 tools/reference-queue.py --state-dir /absolute/private-state extracted \
  --owner run-unique-id --hash CONTENT_SHA256 \
  --summary 'Reusable timing and coordinate rules extracted; source playback inspected.'

python3 tools/reference-queue.py --state-dir /absolute/private-state saved \
  --owner run-unique-id --hash CONTENT_SHA256 \
  --repository https://example.invalid/team/techniques \
  --commit FULL_REMOTE_COMMIT_SHA \
  --skill-path skills/example/SKILL.md \
  --skill-path skills/example/scripts/motion.mjs \
  --validation 'Relevant checks passed; remote commit, skill contents, and required CI checked.' \
  --remote-verified
```

The receipt remains private. Its saved state records publication of generalized skill content; it grants no permission to publish the source, its preview or the receipt itself.

A receipt requires the exact content hash, a repository, a full 40- or 64-character hexadecimal commit SHA, affected relative paths under `skills/`, a validation summary, and `remote_verified: true`. `--remote-verified` records the runner's completed external check; the controller does not contact the repository or independently validate that assertion. Do not set it for a local commit, an attempted push, or unchecked generated content.

Use `failed --owner run-unique-id --hash CONTENT_SHA256 --summary 'Reason for failure.'` to record an unsuccessful attempt. A later successful extraction can resume that group. Completed saved receipts cannot be reset through the extraction or failure commands.

## Delete one verified group

```bash
python3 tools/reference-queue.py --state-dir /absolute/private-state delete \
  --owner run-unique-id --hash CONTENT_SHA256
```

Deletion requires a saved group, its extraction record, and a valid receipt for the same hash. The controller preflights every present source in the group before deleting any of them: each path must still be an eligible direct child of the configured inbox, a regular non-symlink file, unchanged in metadata, and identical in SHA-256 content. It rechecks each file and the lease immediately before removing that exact path. No wildcard, directory removal, or deletion of untracked files is used.

Each successful removal is persisted with its timestamp. Receipts and prior deletion timestamps remain in the manifest. A later download of identical content joins the existing hash group, reuses its saved receipt, and can be deleted after the same checks without repeating analysis. This also works when the later download uses the original filename.

A changed source blocks deletion; inspect and rescan it instead of overriding the check. The batch is not a filesystem transaction: an interruption after some removals can leave others pending, and the runner can retry the remaining recorded files. If interruption occurs between a removal and its state write, a missing file causes a later attempt to stop rather than infer a new deletion. Preserve the manifest and reconcile that record; do not remove the state directory as cleanup.

## Verify controller changes

```bash
python3 -B -m unittest discover -s tools -p test_reference_queue.py -v
```

The tests use isolated temporary directories. They cover unprocessed and failed deletion denial, receipt requirements, duplicate grouping, later duplicate reuse, idempotent removal, changed files, symlinks, paths outside the inbox, scan scope and stability, mutation during hashing, unchanged-file scan efficiency, lease collision and expiry, unavailable `flock`, active mutex collision, dead or aged ownerless mutex recovery, summary counts, and bounded pending pagination. They do not contact a device, repository, or scheduler.

## Prepare private overviews in one pass

`tools/reference-previews.py` uses Python 3.11 or newer and the [Android preview helper](../tools/android/README.md) to prepare previews on the device. It reads `queue.json` once, processes queued groups with present sources serially, and exits after that snapshot. New downloads wait for a subsequent scan and invocation. Each decoder command has a 90-second timeout; a source failure is recorded privately and the worker continues to the next selected group.

Start with one new preparation attempt to check the device integration. Validated ready previews are reused without consuming `--limit`, so repeating a bounded invocation advances to the next source:

```bash
python3 tools/reference-previews.py \
  --state-dir /absolute/private-state \
  --probe-jar /data/local/tmp/motion-skills-tools/motion-video-probe.jar \
  --limit 1
```

Omit `--limit` to process the full captured snapshot. For a detached single pass, use the deployed script's absolute path and keep its console output inside the private state directory:

```bash
nohup python3 /absolute/path/reference-previews.py \
  --state-dir /absolute/private-state \
  --probe-jar /data/local/tmp/motion-skills-tools/motion-video-probe.jar \
  > /absolute/private-state/previews-worker.stdout.log 2>&1 < /dev/null &
```

The independent `previews-worker.mutex/owner.json` records the active PID and prevents a second preview worker from starting. It uses atomic directory creation, including on filesystems without `flock`; confirmed dead-PID ownership can be recovered. `previews-worker.json` exposes the PID, current content hash, counters, and running or finished status. `previews-worker.log.jsonl` retains private progress and errors. These files are separate from the queue mutex and analysis lease.

Successful outputs live under `previews/<sha256>/`. The worker writes `ready.json` only after metadata and JPEG generation succeed, image size and sample records agree, and the source's device, inode, size, modification time, and change time still match the queue snapshot. The record includes the original source record, snapshot and tool hashes, and relative paths, sizes, and SHA-256 hashes for each artifact. Later invocations reuse a completed preview only after checking its artifact hashes and the matching current source fingerprint. Partial attempts remain private for inspection.

An overview samples the entire known duration at up to 48 requested positions. Its `evidence` record declares `sparse-overview`, unavailable actual frame timestamps, and required exact-index review. A ready overview is preparation for analysis; it does not establish successful skill extraction. The worker reads the queue without changing statuses, receipts, or leases, and never deletes source videos. Analysis, remote publication, and the controller's verified deletion step remain necessary.
