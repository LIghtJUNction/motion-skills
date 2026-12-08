# Making the animated exhibition

The README preserves the full-width featured films and ends with one compact, linked animated mosaic of the thirteen skill studies. Clicking the mosaic opens the [skill index](gallery-index.md) or [中文索引](gallery-index.zh-CN.md); all original document destinations remain available. A GIF can carry only one surrounding link on GitHub, so the individual links live in the index.

## Sources and composition

`studio/gallery/manifest.json` defines the ordered panels, scene exports, link targets, alternative text, fixed Release tag, frame size, duration and byte budgets. It is the source of truth for page generation and validation.

| Source | Scenes |
| --- | --- |
| [entrance.mjs](../studio/gallery/entrance.mjs) | Entrance, assembly, causal response, composition and contribution |
| [sculptures.mjs](../studio/gallery/sculptures.mjs) | Point-cloud sculpture, spatial layers, flow field and semantic map |
| [graphic.mjs](../studio/gallery/graphic.mjs) | Typography, palette montage, masks and illustrative interaction |

All scenes use a 1200 × 720 coordinate system and a six-second cycle calculated directly from time. A scene must work at its first frame and at a narrow display size. The typography is a constructed glyph, and the interaction is an illustrative mechanism. These studies demonstrate authored motion methods, not measured product performance.

Each technique supplies a different relationship or movement. Do not convert the collection into identical compositions with different colors. Design additional panels from the current skill's mechanism and the exhibition's reading rhythm.

## Render the compact gallery

```bash
node tools/render-compact-gallery.mjs
node tools/check-gallery.mjs --compact-assets dist/gallery-compact --readme
```

The compact renderer reads the same scene exports directly. Its 800 × 480, 8 fps, six-second loop uses a 64-color shared palette and no dithering, with a 1 MiB hard byte budget. The lead panel occupies a 2 × 2 area and the remaining twelve studies fill the rest of the grid. Generated media remains under ignored `dist/`.

Publish a new fixed compact Release and regenerate the navigation:

```bash
python3 tools/publish-gallery.py --compact --publish
node tools/gallery-readme.mjs --assets dist/gallery-compact/published-release.json
node tools/check-gallery.mjs --readme
```

The release workflow now publishes the compact mosaic. A new edition requires a new `compact.release` tag in the manifest; existing release assets remain immutable. The README generator replaces only the skill gallery tail and never rewrites the featured films.

## Render the archived individual studies

Requirements: Node.js 20+, the pinned Canvas dependency and FFmpeg. These scenes draw geometry directly and have no system-font dependency.

```bash
npm ci
node tools/render-gallery.mjs --stills
node tools/render-gallery.mjs
node tools/check-gallery.mjs --assets dist/gallery
```

`--only point-cloud,spatial-layers` renders selected panels. `--width` and `--fps` can produce a separate preview; publication uses the manifest defaults. `--output` chooses an ignored output directory. `FFMPEG_PATH` explicitly selects the encoder.

The renderer streams raw frames to a temporary lossless video, builds a shared palette and encodes the GIF without dither noise. Temporary videos and palettes are removed after each panel. Stills and four-time contact sheets are generated for inspection. `manifest.json` records the final sizes and hashes.

Dense moving edges are expensive in GIF. First reduce unnecessary edge movement and palette complexity, then reassess frame rate and scene length. Preserve the focal silhouette and the motion's meaning. Review the full-size and narrow versions; an automated pass checks decoding and structure, while visual judgment checks pacing and communication.

## Publish and generate the README

Choose a new fixed Release tag for a changed published exhibition. Do not overwrite existing GIF assets or repoint an old tag. The [official publication workflow](../.github/workflows/gallery-release.yml) now publishes the compact mosaic on GitHub. The historical individual-panel renderer and publisher remain available for archival reproduction. It starts with a draft and makes the release public after all assets are present. The source and finished binaries do not need to pass through a developer's computer.

For an already authorized local publication using an authenticated GitHub CLI:

```bash
python3 tools/publish-gallery.py --publish
```

The publisher calls the reusable delivery skill's helper, comparing existing assets by hash and preserving the first render receipt. The resulting `published-release.json` contains the actual API download URLs.

For the current compact gallery, generate both READMEs only after the compact Release is public:

```bash
node tools/gallery-readme.mjs --assets dist/gallery-compact/published-release.json
node tools/check-gallery.mjs --readme
```

The generator refuses draft, missing or mismatched assets. Every output image has `width="100%"`, meaningful `alt` text and one anchor. This fills GitHub's README content column. It does not change GitHub's outer page layout. GIF pixels do not contain independently clickable controls.

The [English guide](guide.md) and [Chinese guide](guide.zh-CN.md) preserve copyable commands, an accessible text route, technique explanations and production links. The mosaic leads to the skill index, which links to that route. GitHub GIF images have no page-level pause control; avoid flashes and aggressive camera movement.

## Review and delivery

[The current review record](../studio/gallery/review.json) lists each included panel, its visual purpose, the inspected frame scope and the candidate artifact hashes. Publication verification is recorded separately against the final public assets.

Inspect the actual encoded animations, representative frame sequences and the public GitHub README. Verify each destination, image MIME type, frame count, dimensions, duration, loop and byte budget. Confirm that no generated media is staged in Git. Report which checks were performed rather than equating a successful HTTP request with visual playback.

Use the [GitHub GIF Gallery skill](../skills/github-video-embed/SKILL.md) for this workflow on another repository. The existing invocation name is retained; its output is now full-width GIF publication.

## Rejected editions

The original thirteen panels are [negative examples](gallery-negative-examples.zh-CN.md), bound to immutable asset hashes in [the rejection record](../studio/gallery/rejections.json). The recorded range begins at the original large MOTION SKILLS title card and includes every following short gallery GIF. Earlier featured films are outside that range.

`tools/gallery-disposition.mjs` excludes the rejected tag and identical asset hashes from publication and README generation. A renamed copy remains rejected. Passing this check establishes only that a known rejected file is absent; it does not certify a new work's visual quality. Review the new frames, complete motion and viewing scale separately.
