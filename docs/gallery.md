# Making the animated exhibition

The README is a curated sequence of full-width, linked GIFs. Each panel communicates one idea through the corresponding motion mechanism. Its title, short explanation and navigation invitation are part of the rendered image. The HTML surrounding the image carries one real link.

## Sources and composition

`studio/gallery/manifest.json` defines the ordered panels, scene exports, link targets, alternative text, fixed Release tag, frame size, duration and byte budgets. It is the source of truth for page generation and validation.

| Source | Scenes |
| --- | --- |
| [entrance.mjs](../studio/gallery/entrance.mjs) | Entrance, install command, causal trace, director and contribution |
| [sculptures.mjs](../studio/gallery/sculptures.mjs) | Point-cloud sculpture, spatial layers, flow field and semantic map |
| [graphic.mjs](../studio/gallery/graphic.mjs) | Typography, palette montage, masks and illustrative interaction |

All scenes use a 1200 × 720 coordinate system and a six-second cycle calculated directly from time. The typography has readable holds. A scene must work at its first frame and at a narrow display size. The interface is labeled illustrative; the causal trace states its mathematical model. These studies describe motion methods, not measured product performance.

Each technique supplies a different relationship or movement. Do not convert the collection into identical compositions with different colors. Design additional panels from the current skill's mechanism and the exhibition's reading rhythm.

## Render

Requirements: Node.js 20+, the pinned Canvas dependency, FFmpeg, DejaVu Sans Mono, and Noto Sans CJK regular/bold. On Debian or Ubuntu, the font packages are `fonts-dejavu-core` and `fonts-noto-cjk`. Font files remain outside Git.

```bash
npm ci
node tools/render-gallery.mjs --stills
node tools/render-gallery.mjs
node tools/check-gallery.mjs --assets dist/gallery
```

`--only point-cloud,spatial-layers` renders selected panels. `--width` and `--fps` can produce a separate preview; publication uses the manifest defaults. `--output` chooses an ignored output directory. `GALLERY_FONT`, `GALLERY_BOLD_FONT`, `GALLERY_MONO_FONT` and `FFMPEG_PATH` explicitly select installed tools or fonts.

The renderer streams raw frames to a temporary lossless video, builds a shared palette and encodes the GIF without dither noise. Temporary videos and palettes are removed after each panel. Stills and four-time contact sheets are generated for inspection. `manifest.json` records the final sizes and hashes.

Dense moving edges are expensive in GIF. First reduce unnecessary edge movement and palette complexity, then reassess frame rate and scene length. Preserve readable type and the motion's meaning. Review the full-size and narrow versions; an automated pass checks decoding and structure, while visual judgment checks pacing and communication.

## Publish and generate the README

Choose a new fixed Release tag for a changed published exhibition. Do not overwrite existing GIF assets or repoint an old tag. The [official publication workflow](../.github/workflows/gallery-release.yml) renders on GitHub, checks every GIF and publishes through the repository's authorized Actions token. It starts with a draft and makes the release public after all assets are present. The source and finished binaries do not need to pass through a developer's computer.

For an already authorized local publication using an authenticated GitHub CLI:

```bash
python3 tools/publish-gallery.py --publish
```

The publisher calls the reusable delivery skill's helper, comparing existing assets by hash and preserving the first render receipt. The resulting `published-release.json` contains the actual API download URLs.

Only after the release is public, generate both READMEs:

```bash
node tools/gallery-readme.mjs --assets dist/gallery/published-release.json
node tools/check-gallery.mjs --readme
```

The generator refuses draft, missing or mismatched assets. Every output image has `width="100%"`, meaningful `alt` text and one anchor. This fills GitHub's README content column. It does not change GitHub's outer page layout. GIF pixels do not contain independently clickable controls.

The [English guide](guide.md) and [Chinese guide](guide.zh-CN.md) preserve copyable commands, an accessible text route, technique explanations and production links. The first panel leads directly to that route. GitHub GIF images have no page-level pause control; avoid flashes and aggressive camera movement.

## Review and delivery

Inspect the actual encoded animations, representative frame sequences and the public GitHub README. Verify each destination, image MIME type, frame count, dimensions, duration, loop and byte budget. Confirm that no generated media is staged in Git. Report which checks were performed rather than equating a successful HTTP request with visual playback.

Use the [GitHub GIF Gallery skill](../skills/github-video-embed/SKILL.md) for this workflow on another repository. The existing invocation name is retained; its output is now full-width GIF publication.
