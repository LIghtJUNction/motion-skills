# From a Line — production source

A single line gains width, folds into depth, encloses an opening, separates and reconnects. Its active vermilion edge and deliberately matched contours keep the transformations related. The film uses 12 passages and 18 edited shots, including a short passage whose shared curve crosses three visual fields. [Watch the film](../../docs/showreel.md) · [中文](../../docs/showreel.zh-CN.md).

The original scene geometry and synthesized sound are authored illustrations. The film makes no manufacturing or physical-performance claim. The sole wording is the final “motion skills” mark, rendered from baked Space Grotesk outlines at weight 600. [The font's OFL license](SpaceGrotesk-OFL.txt) accompanies the outline data; no font binary is required or shipped.

## Source responsibilities

| File | Responsibility |
| --- | --- |
| [plan.mjs](plan.mjs) and [plan.json](plan.json) | Executable timeline and its serialized production contract; picture, sound and inspection share the same events. |
| [core.mjs](core.mjs) | Drawing primitives, continuous band geometry and timing functions. |
| [sculpture.mjs](sculpture.mjs) | Connected rigid folds and the projected ribbon surface. |
| [film.mjs](film.mjs) | Complete scene direction and the separately edited 16-second trailer. |
| [wordmark.json](wordmark.json) | Final lettering as vector outline commands. |
| [score.mjs](score.mjs) | Original deterministic stereo synthesis and objective signal measurements. |
| [render.mjs](render.mjs) | Frame generation and H.264/AAC export. |
| [curation.json](curation.json) | Retained-shot decisions, rendered observations, resolved issues and explicit review scope. |

## Rebuild

Use Node.js 20 or newer and FFmpeg. Normal rendering needs no font download.

```bash
npm ci
node tools/plan-showreel.mjs
node tools/check-showreel.mjs
node tools/render-showreel.mjs --proof
node tools/render-showreel.mjs --preview
```

The proof command produces representative source frames. The preview command produces a 960 × 540 working film with sound. For the final release export, commit the exact source and tooling, then run:

```bash
node tools/render-showreel.mjs
```

This creates a **44-second, 1920 × 1080, 30 fps** H.264 film with AAC stereo sound and a separate **16-second, 960 × 540, 15 fps** looping GIF. It records the clean source commit and media digests, then extracts the production plan's encoded review positions. Generated media stays under `dist/showreel/`, outside Git.

The optional [make-wordmark.py](make-wordmark.py) regenerates the outline JSON from an explicitly supplied Space Grotesk TTF. It is not part of normal rendering.

## Curation and publication

Apply the [taste-curation method](../../skills/motion-skills/references/taste-curation.md) to the actual encoded output. Record each included shot's contribution and observed evidence, remove deleted candidates from the plan, and review corrections before retaining them. The raster checker detects blanks and nondeterminism; the curation checker verifies review coverage and file identity. Keep complete playback and listening pending until performed.

```bash
node tools/check-curation.mjs --plan studio/showreel/plan.json \
  --review studio/showreel/curation.json --video dist/showreel/motion-skills-film.mp4
python3 tools/publish-showreel.py --publish --assets dist/showreel
```

The publisher verifies the reviewed file, encoded streams, GIF timing, complete decoding, clean source commit and uploaded asset digests before exposing the versioned Release. Pending playback, listening or expression review stops publication. The historical record remains a draft under these checks. The publisher does not overwrite an asset with different bytes at an existing version.

The [build workflow](../../.github/workflows/showreel-release.yml) retains its encoded output for review. An independently re-encoded file receives its own review record before publication. The public [v3 Release](https://github.com/LIghtJUNction/motion-skills/releases/tag/showreel-2026-12-08-v3) hosts the binary media and manifest; this directory contains editable source.
