---
name: github-video-embed
description: Publish an authorized MP4 as a GitHub user attachment, embed GitHub's native video player in README Markdown, preserve a release download, and verify the rendered page and byte-range response without tracking media in Git.
disable-model-invocation: true
---

# GitHub Video Embed

Use this workflow for a user-authorized GitHub video publication or an existing README player repair. A release download link, a poster linked to an MP4, and a native inline player serve different purposes. The player uses a GitHub-generated user-attachment URL on its own Markdown line.

## Establish the target

Confirm the intended repository, branch, README paths, video file or existing authorized attachment, and visibility. Do not disclose a private video in a public issue. Reuse an existing working attachment when possible. Verify access with `gh auth status` and inspect the target repository; do not expose tokens. Do not move tags, create branches, or rewrite history by default.

## Prepare the video

Inspect the actual media with `ffprobe`. Prefer MP4 containing H.264 (8-bit yuv420p for broad compatibility) and optional AAC audio, with fast-start metadata for streaming. Preserve the original high-quality release file if a smaller compatible playback copy is needed. Check GitHub's current attachment size limits for the target account. Keep the media in an ignored output directory or outside the checkout.

## Upload or reuse

On a GitHub CLI version supporting attachments, the documented command is:

```bash
gh issue create --repo "$REPO" \
  --title "Project video playback asset" \
  --body "Authorized project video for inline README playback." \
  --attach "$VIDEO"
```

Inspect `gh issue create --help` first. Obtain the exact attachment URL from `gh issue view "$ISSUE" --repo "$REPO" --json body,url`. Do not synthesize a UUID or persist an expiring signed CDN URL. If an upload partially fails, inspect the returned issue before retrying; a nonzero exit may still have created an issue. Older clients can use the official GitHub issue editor's attachment upload. Do not scrape undocumented upload tokens or bypass access controls.

The optional [helper](scripts/video-embed.py) implements inspection, explicit upload, local README editing and public HTTP verification with Python 3, gh and ffprobe. See [the procedure](references/procedure.md) for exact commands. For private repositories, use an authenticated browser to verify access and playback instead of treating public HTTP failure as a defect.

## Embed and deliver

Put the stable `https://github.com/user-attachments/assets/UUID` URL on a line of its own, separated by blank lines. Do not wrap it in image syntax, a Markdown link, a code fence or an HTML video element. Keep an ordinary download link separately when an original release exists. Apply the change to every requested README, preserving unrelated copy and content.

Review the exact diff, confirm there are no media blobs or LFS pointers being staged, and commit on the intended branch. Push normally. If the user explicitly requests a force push, inspect the remote head and use an explicit SHA lease; abort if the lease fails. Do not alter release tags or existing content unnecessarily.

## Verify the public result

Verify the actual rendered GitHub page for each README. A successful check finds a native `video` element with the expected attachment identity, then retrieves a small byte range from the media URL and checks status, media type and total size when known. Test playback in a browser when available; HTML and HTTP checks alone are not playback. Close a dedicated attachment issue only after successful verification and if authorized; do not delete the attachment or its host issue.

Return the repository/commit, stable attachment and optional release URLs, issue disposition, and the checks actually performed. See [troubleshooting](references/procedure.md) and the [neutral layout template](assets/templates/reference.svg).
