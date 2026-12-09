---
name: github-video-embed
description: Publish animated GIFs to a versioned GitHub Release and build a full-width README gallery with clickable images, expressive motion, useful alt text and verified asset delivery. Use for README animation publication, replacing embedded videos, or repairing a GIF gallery. Accept an existing GIF or convert a supplied video into a short GIF; never embed a video player in README.
disable-model-invocation: true
---

# GitHub GIF Gallery

Use the existing `$github-video-embed` entry point to deliver **Release-hosted GIFs**. The historical identifier remains stable; the output format and publication workflow are GIF only. A finished MP4 explicitly authorized for publication can supply a short loop. Preserve an authorized full-resolution film as a separate Release download when requested.

## Check source permission before delivery

Distinguish private learning references from finished work authorized for publication. A supplied reference and every derivative remain private: clips, GIFs, crops, posters, contact sheets, audio, transcripts, reports, encodings and recognizable reconstructions. Do not upload them to Releases, draft Releases, README, Pages, issues, CI artifacts or external processing services.

A request to update skills, publish methods or improve a README does not authorize disclosure of a private reference. A methods-only task publishes only generic text. Keep source filenames, hashes, URLs, branding, quotations and exact shot maps out of public descriptions. Conversion, renaming, ignore rules and the helper's `--publish` flag do not change the user's permitted scope.

Inspect an explicit list of authorized assets before any upload. If the current task is reference extraction, return to that method workflow without creating a media Release.

## Establish the publication

Inspect the intended repository, current branch, README locales, publication visibility and supplied media. Reuse authorization in the user's request. Continue authorized editing and publication without asking again. Keep work on the existing branch and preserve unrelated changes. Inspect `gh auth status` without displaying credentials.

Keep generated GIFs and other rendered media in an ignored output directory. Store editable scene code, instructions and text manifests in Git. Use an explicit versioned Release tag and unique asset filenames; never build README URLs from `latest/download`, a transient signed redirect, an issue attachment, or a presumed asset name.

## Design a visual moving exhibition

1. Give each panel one communication goal: project identity, a distinct technique, installation, usage, documentation or contribution. Start with a visual action that communicates that goal. For an artwork-led gallery, keep headings, paragraphs, commands and navigation prompts in the linked documents and meaningful alt text. A typographic study may use a single constructed glyph as its subject. Use actual motion mechanisms and product facts; changing colors in the same layout does not create another style.
2. Make the first frame informative through a clear silhouette, spatial relationship or visible state. Recompose the full canvas when removing copy: simply deleting titles can leave a small demonstration stranded between empty bands. Use deliberate negative space and a large focal form. If the brief requires words, keep them brief and give them a readable hold. Inspect the intended mobile width for contour, contrast, cropping and hierarchy. Avoid strobing, unreadable full-screen flicker and perpetual camera acceleration.
3. Make each navigation panel one real link. Wrap its image in one `<a href>`; a GIF cannot contain several independently clickable controls. Describe the visual subject and actual destination in its alt text; a drawn invitation is optional. Link the installation panel to a page containing copyable commands. Keep detailed text documentation available through the gallery.
4. Start with a short loop, approximately 4–7 seconds at 16–20 fps and a canvas around 1200 pixels wide. Choose the final size, cadence and palette from the artwork. Budget the complete gallery, then measure every actual export; many simultaneous GIFs can load slowly. Prefer stable backgrounds, local movement and carefully quantized color while retaining the focal contour and visible motion.
5. Inspect the complete loop, its seam, first frame and a mobile-sized preview. A static contact sheet does not assess animation timing. For a requested reduced-motion view, provide a linked static document or poster gallery; README GIFs do not supply a controllable pause interface.

When available, use `video-gif-preview` to select and encode a video excerpt with explicit palette, timing and byte-budget decisions. Pass its verified GIF and hash into this publication workflow. This package remains usable independently through the FFmpeg procedure.

Read [the procedure](references/procedure.md) for video conversion, CLI usage and verification. The [vector study](assets/templates/reference.svg) explains a full-width image and its single link, without prescribing the artwork.

## Inspect and publish the GIF

Run `scripts/video-embed.py inspect FILE.gif`. The helper walks actual GIF blocks and reports canvas size, image-frame count, declared duration, loop count, byte size and SHA-256. It rejects a static image, renamed video, truncated structure or an exceeded file budget. Container inspection does not decode pixels; decode the export with FFmpeg and inspect its visual playback as well.

Create new media Releases with `--draft --latest=false`. Upload the complete requested set of GIFs, full-resolution films and posters, verify the actual assets, then publish with `--draft=false --latest=false`. Publishing an empty Release first can lock out uploads when release immutability is enabled. Keep that protection enabled and preserve already immutable tags; use a new versioned tag when assets must change.

Upload using the fixed tag; the helper requires `--publish` to authorize the upload, but this flag does not publish a draft Release. It reads `browser_download_url` from the API and compares actual bytes or the API's SHA-256 digest. It reuses a same-name asset only if the content matches. It never passes `--clobber`. Re-read state after an interrupted upload before retrying.

Publish the verified draft before placing its final asset links in a public README. Keep promotional media Releases from becoming the repository's latest software release. Verify every required asset before replacing the current gallery. Do not create an issue to host GIFs.

When the user rejects a displayed range, map the marked starting image to the actual gallery order and enumerate the affected fixed assets. Preserve the feedback and any authorized negative examples separately from the new exhibition. Exclude their tags and hashes from promotional generation, including copies renamed under a new tag. This exclusion records a known rejection; it does not automatically approve the replacement. Inspect the rebuilt composition and complete loop at mobile width before updating its promotional placement.

## Embed at full width

Use this structure for each panel, with a meaningful `alt` description:

```html
<a href="docs/getting-started.md"><img src="https://github.com/OWNER/REPO/releases/download/v1.0.0/installation.gif" alt="Install the director and start a product-specific film. Open copyable commands." width="100%" /></a>
```

Take the real `src` from the Release API. The `100%` width fills the README content column. Keep each image on its own block; do not constrain it inside a thumbnail table or narrow wrapper. Use a separate image for a separate destination. The helper accepts a JSON manifest to update a managed gallery atomically and idempotently, preserving content outside its markers.

If the user requests a wholly visual README, move detailed prose and copyable examples to linked documentation. A visual README does not require text inside every image. Follow the user's text-density preference, and keep descriptive `alt` attributes for image failure and assistive reading. Remove previous native video embeds and obsolete attachment links from the requested README pages.

## Validate and deliver

Check the exact staged paths for rendered binaries or LFS pointers. Review all README locales, internal destinations, `width="100%"`, alt text, panel order and the fixed Release URLs. Commit and push the authorized source changes on the existing branch.

After publication, run the helper's `verify` for every asset and README, supplying expected size/hash and link when available. It checks rendered image markup, including GitHub's image proxy, then fetches and inspects the complete GIF. It reports container/HTTP checks separately from browser playback. Inspect the actual public README in a browser for animation, mobile readability and clickable navigation; use an authorized signed-in session for a private repository.

Return the updated repository, Release, source change and measured asset sizes. State which checks ran. Report a blocked upload or inaccessible image plainly; do not describe a local render as a published gallery.

