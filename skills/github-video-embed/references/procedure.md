# Release GIF gallery procedure

## Contents

- [Prepare a loop](#prepare-a-loop)
- [Publish immutable assets](#publish-immutable-assets)
- [Build the README](#build-the-readme)
- [Verify the result](#verify-the-result)
- [Diagnose failures](#diagnose-failures)

## Prepare a loop

Use Python 3 for the helper, GitHub CLI for publication, and FFmpeg for video conversion and pixel decoding. The helper has no Python package dependencies. Its historical filename remains `scripts/video-embed.py`; all commands now operate on GIF galleries.

Set `REPO` to the authorized `OWNER/REPO`, `TAG` to an explicit versioned Release tag, `GIF` to the output file and `HELPER` to the installed script path. A supplied video is an input. Select a meaningful excerpt rather than converting a long film wholesale. This example creates a six-second loop from a selected start time:

```bash
mkdir -p dist/gallery
ffmpeg -ss 3 -t 6 -i input.mp4 \
  -filter_complex '[0:v]fps=20,scale=1200:-1:flags=lanczos,split[v][p];[p]palettegen=max_colors=192:stats_mode=diff[pal];[v][pal]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle' \
  -loop 0 dist/gallery/scene.gif
```

Tune frame rate, palette and dithering from the rendered result. Recompose a scene if its first and last poses cannot form a deliberate loop. Keep the focal object clear at the actual mobile display size. In an artwork-led gallery, place explanations and navigation context in the linked document and alt text. Only draw words when the brief needs them. Recompose the entire canvas after removing title and footer bands; a click target belongs on its enclosing HTML anchor.

```bash
python3 "$HELPER" inspect "$GIF"
ffmpeg -v error -i "$GIF" -f null -
```

The first command validates the GIF container, counts image frames and reads timing/loop metadata. The second decodes pixels. Review the entire animated result separately. The helper defaults to a **20 MiB per-file ceiling**, an operational limit rather than a platform maximum; override `--max-bytes` only after choosing an explicit budget. Also total all panels: an individual ceiling does not make a large gallery economical.

## Publish immutable assets

Use the existing authorization and intended visibility. Keep repository release immutability enabled. Check the official [Release assets API](https://docs.github.com/en/rest/releases/assets), [GitHub CLI release creation manual](https://cli.github.com/manual/gh_release_create#immutable-releases) and [release upload manual](https://cli.github.com/manual/gh_release_upload) when the installed tools behave differently from this procedure.

Inspect the Release first:

```bash
gh release view "$TAG" --repo "$REPO"
```

If this task requires a new Release, stage it as a draft at the intended committed source revision. Write its exact description to a file, then pass `--notes-file`. Use `--latest=false` for promotional media so it does not replace the latest software release. Do not publish an empty placeholder Release: immutability takes effect at publication and prevents subsequent asset additions or replacement. Preserve already immutable tags and use a new versioned tag for changed media.

```bash
gh release create "$TAG" --repo "$REPO" --target "$SOURCE_COMMIT" \
  --title "Motion gallery" --notes-file release-notes.md --draft --latest=false
python3 "$HELPER" upload --repo "$REPO" --tag "$TAG" --publish "$GIF"
```

The helper's `--publish` flag executes an authorized upload; it does not publish the draft. Upload every requested companion film or poster while the Release is still a draft. Set `MP4` and `POSTER` to their actual local files, and omit either file argument when that deliverable was not requested.

```bash
gh release upload "$TAG" --repo "$REPO" "$MP4" "$POSTER"
gh release view "$TAG" --repo "$REPO" --json tagName,isDraft,assets,url
```

Compare the returned assets against the complete expected set: filenames, sizes and content digests where available. Inspect each local export before uploading. If an upload is interrupted, inspect the existing draft and its assets before retrying; retain matching files. Publish only after all required assets are present and verified:

```bash
gh release edit "$TAG" --repo "$REPO" --draft=false --latest=false
gh release view "$TAG" --repo "$REPO" --json tagName,isDraft,assets,url
```

When all files are ready and no separate draft review is needed, `gh release create` also accepts the complete asset list as file arguments. The official CLI stages a draft, uploads the files and then publishes it; these are separate API requests, so inspect release state after an interrupted command. Keep `--latest=false` on that creation command too.

The helper requires an existing Release. The tag lookup endpoint returns published releases; if it returns HTTP 404, the helper searches all pages of the authenticated release list for exactly one matching tag, including a visible draft. Permission and transport failures remain errors. It then reads assets by the release ID. A publisher that creates a draft through the API should retain the returned release object and pass it as `release=` to `upload`; use its verified `upload_url` and numeric ID through upload and publication instead of immediately rediscovering the draft by tag. It inspects the GIF, uploads without overwriting, reads the returned asset metadata and verifies the content digest. If the filename already exists with identical bytes, it returns that asset without uploading again. A differing asset is left untouched; use a new filename or a new Release tag. If the API omits a digest, the helper downloads the authenticated asset to compare SHA-256.

The JSON result includes the actual API `asset` URL, Release URL, draft state, `ready_for_embed`, reuse status and inspected media metadata. A draft can return a provisional `untagged-*` URL; the helper accepts it only when it matches that authenticated release identity, and refuses to embed it. After publishing, read the release again and use its final fixed-tag asset URLs. Persist those text values with the release record. For a draft, finish the authorized publication before linking it from a public README. For an uncertain upload result, list the Release and reuse its matching asset on the next invocation.

## Build the README

Use one image per destination. An image can show a documentation invitation or command, but users need a real linked document for copying commands and reading details. Do not draw several buttons in one image and imply they are separate links.

An example manifest is a JSON array:

```json
[
  {
    "asset": "https://github.com/OWNER/REPO/releases/download/v1.0.0/installation.gif",
    "href": "docs/getting-started.md",
    "alt": "Install the director, invoke it manually and open the copyable commands."
  },
  {
    "asset": "https://github.com/OWNER/REPO/releases/download/v1.0.0/point-cloud.gif",
    "href": "skills/cinematic-point-cloud/SKILL.md",
    "alt": "A rotating point sculpture reveals coherent volume. Explore the point-cloud skill."
  }
]
```

Substitute API-returned URLs and actual local destinations. `href` is optional for an artwork without navigation. `alt` is required and should describe the message and destination, not merely say “GIF”. Every image uses `width="100%"`.

Place one pair of markers on standalone lines outside a code fence:

```text
<!-- github-gif-gallery:start -->
<!-- github-gif-gallery:end -->
```

Then update the managed region:

```bash
python3 "$HELPER" embed --readme README.md --manifest gallery.json
```

For a single panel, use:

```bash
python3 "$HELPER" embed --readme README.md --asset "$ASSET" \
  --href docs/getting-started.md \
  --alt "Open copyable installation and invocation commands."
```

To migrate a specific old video URL line, add `--replace-line` with its exact existing text. The helper requires exactly one match. It refuses missing, ambiguous, reversed or fenced markers; repeated updates with identical inputs do not rewrite the file. It preserves line endings and content outside the gallery region. For a complete visual redesign, move useful prose into linked documents and deliberately replace the old sections instead of keeping redundant players or text tables.

Review and save only source files:

```bash
git diff -- README.md README.zh-CN.md
git status --short
git add -- README.md README.zh-CN.md
git diff --cached --name-only
git commit -m "Present motion skills as a full-width GIF gallery"
git push origin HEAD
```

Check all selected paths for generated GIF, PNG, MP4 and LFS media before committing. Keep current branches and unrelated changes intact.

## Verify the result

After upload and source publication, verify each image and each requested README locale:

```bash
python3 "$HELPER" verify --repo "$REPO" --branch "$BRANCH" \
  --asset "$ASSET" --readme README.md --readme README.zh-CN.md \
  --href docs/getting-started.md --expected-size "$BYTES" --sha256 "$SHA256"
```

Run separate commands when the locales use different destinations. The verifier finds the actual rendered `<img>` by `src` or GitHub's `data-canonical-src`, checks full width and nonempty alt text, and checks the surrounding link when `--href` is supplied. It follows the Release redirect, accepts GIF media or generic binary transport, validates the GIF signature and full block structure, counts animation frames, checks infinite looping, and compares size/hash when supplied. It rejects HTML error pages even if the HTTP request succeeded.

These checks record `browser_animation_tested: false` and `pixels_decoded: false`. Decode and inspect the actual animation and public README before claiming those checks. View the first frame, complete loop and seam; inspect desktop/mobile layout, relative destinations and any content clipped by the GitHub column. Private repositories require a permitted authenticated browser. Do not loosen access controls to make public HTTP checks pass.

## Diagnose failures

| Symptom | Check and correction |
| --- | --- |
| Upload fails with an immutable-release error, including HTTP 422 | Inspect the error and Release state. If already published and immutable, preserve it and choose a new versioned tag. Create a draft, upload and verify the complete asset set, then publish. Do not disable immutability or retry against the locked tag. |
| GIF is broken or unavailable | Inspect the exact Release asset, public/draft visibility and its API-returned URL. Do not use an expiring redirect or `latest/download`. |
| Image stays small | Keep `width="100%"`; remove surrounding tables and fixed-width containers. This fills the README column. |
| Screenshot appears static | Inspect actual image-frame count, delay and loop extension; decode and play the file. Some readers may intentionally suppress animation. |
| Text overwhelms the artwork or is unreadable on mobile | Move explanatory copy into the linked document and alt text, then recompose the whole frame. If words are essential, shorten them and give them a stable hold. |
| Drawn buttons all open one page | Split the destinations into separate GIFs; each image has one real anchor. |
| Installation instructions cannot be copied | Link the installation GIF to copyable commands in a document. |
| GIF is too large or takes too long to load | Measure total gallery bytes; reduce moving area, duration, palette or frame rate while preserving the focal shape and core motion. |
| Same filename has different content | Keep the old asset intact and publish a new versioned filename or tag. |
| HTML checks pass but motion is wrong | Review decoded animation, loop seam and timing; fix and export a new version before updating the links. |
| Public checks fail for private content | Verify the actual authorized signed-in view and report that scope. |

