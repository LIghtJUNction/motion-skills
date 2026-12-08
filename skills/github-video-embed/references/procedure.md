# Reusable procedure

## Requirements and preflight

Use Python 3, Git, GitHub CLI and FFmpeg/ffprobe. The CLI attachment capability is version-dependent; inspect local help rather than assuming it is available. Verify the repository's visibility and the user's publication intent. See the official [attachment documentation](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files) and [gh issue create manual](https://cli.github.com/manual/gh_issue_create) for supported formats and current limits.

Set `REPO` to the explicit owner/repository, `VIDEO` to an authorized local file, and `HELPER` to the installed skill's `scripts/video-embed.py` path. Inspect the file:

```bash
python3 "$HELPER" inspect "$VIDEO"
```

If required, create a separate compatible playback copy; retain the master. This is a starting recipe, not a universal quality target:

```bash
ffmpeg -i "$VIDEO" -map 0:v:0 -map '0:a:0?' \
  -c:v libx264 -pix_fmt yuv420p -crf 20 -preset medium \
  -c:a aac -b:a 128k -movflags +faststart playback.mp4
```

## Upload

The helper's upload operation requires `--publish`, checks the media and CLI, creates one dedicated issue, reads it back, and emits the issue and stable asset URLs as JSON. It does not commit, push, or close the issue.

```bash
python3 "$HELPER" upload --repo "$REPO" --publish "$VIDEO"
```

If the operation partially succeeds, inspect its issue URL and reuse a working attachment. Do not repeatedly create issues. If CLI attachments are unsupported, use the authorized GitHub web UI. Do not use a temporary signed URL copied from the rendered player.

## Edit Markdown

A valid player location consists of the attachment URL alone on a Markdown line, outside fenced code. Optionally keep a separate release download below it. To update repeatedly without duplicate players, create a managed region in each README once, or replace a known existing line using the helper's exact-match option. The markers are:

```text
<!-- github-video-embed:start -->
<!-- github-video-embed:end -->
```

```bash
python3 "$HELPER" embed --asset "$ASSET" --readme README.md
# Repeat for each required README. To keep a separate download link:
python3 "$HELPER" embed --asset "$ASSET" --readme README.md \
  --download "$DOWNLOAD" --label "Download original MP4"
```

The helper refuses ambiguous/missing markers, unless `--replace-line` names exactly one existing line. Re-running with the same inputs is idempotent. Review all edits, including placement outside code fences.

```bash
git diff -- README.md
git status --short
git add -- README.md
git diff --cached --name-only
git commit -m "Embed native README video player"
git push origin HEAD
```

For a user-requested forced update, capture the target branch's actual remote SHA before editing and use `git push --force-with-lease=refs/heads/<branch>:<observed-sha> origin HEAD:refs/heads/<branch>`, substituting the confirmed values. Never use bare `--force` or automatically refresh a rejected lease. Preserve unrelated changes and stop if the target branch differs.

## Verify

After the push, verify the public page and attachment. Set `BRANCH` to the confirmed target branch.

```bash
python3 "$HELPER" verify --repo "$REPO" --branch "$BRANCH" \
  --asset "$ASSET" --readme README.md
```

Pass another `--readme` for each locale and optionally `--expected-size` with the uploaded file's byte count. The helper checks native video markup on each public README page, HTTP 206, MP4 media type, content-range and file signature. It does not decode or click play. Use an actual browser for playback and audio acceptance. An authenticated browser is necessary for private or access-restricted repositories.

If authorized, close the dedicated issue using `gh issue close "$ISSUE" --repo "$REPO" --reason completed` after verification. Keep the issue and attached media intact; closing is not deletion. Recheck the player after closing.

## Diagnose

| Symptom | Check and correction |
| --- | --- |
| Clicking the poster downloads a file | Use a standalone stable user-attachment URL, keep download separate. |
| GitHub shows text or a broken image | Check placement outside fences and Markdown link/image syntax. Check the URL against the source issue. |
| Player exists but cannot seek or decode | Inspect media type, range support, codec/pixel format, audio, and fast-start placement. |
| Upload fails or issue exists without an attachment | Inspect local CLI help, authentication, visibility, account limits, and the returned issue. Do not retry blindly. |
| Public HTTP verification fails for a restricted repository | Verify authenticated page and actual browser playback; do not weaken access controls. |
| Existing issue was removed or asset unavailable | Request a new authorized attachment, replace the stable URL, and reverify. |

Keep checksums and full-resolution downloads in Release assets when requested. A native attachment has a separate storage lifecycle; it is not a Git blob or a Git LFS object.
