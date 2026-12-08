# One Form, Every Motion — production notes

*One Form, Every Motion* is an 86-second film that constructs one abstract loop in **144 different ways**. It covers all **30 visual skills** in the current catalog, then resolves into one continuous appearance of the repository address. [Watch the film](../../docs/showreel.md) · [中文介绍](../../docs/showreel.zh-CN.md).

## Form and construction

The film uses a common contour to make rapid material changes recognizable. [core.mjs](core.mjs) owns an organic annular loop on a 1600 × 900 design surface, centered at `(800, 450)`, with common inner and outer contours and three crest landmarks. Each construction keeps this reference while changing its geometry, surface, local action or surrounding world. Hard match cuts retain the shape as the viewer discovers the next interpretation.

The 144 looks comprise **27 construction families × 5 variants, plus 9 combinations**. A variant describes a different construction: folded faces, quilled strips, cut clay inclusions, braided cords, registered point samples, miniature architecture or another explicit mechanism. Its label exists in source metadata and inspection sheets; it is never drawn in the film. These are authored scenes using existing techniques, not newly registered skill packages.

[coverage.json](coverage.json) lists every look, its construction and its technique ownership. Three additional visual skills operate across the film: `fable-promo` supplies registered cuts and acceleration, `palette-led-montage` coordinates subject/background/accent roles, and `soft-type-reveals` owns the final address. Together with the 27 construction families, these account for all 30 current visual catalog entries. The director, authoring workflow and README delivery skill have separate workflow roles and are not counted as visual styles.

All geometry, material behavior, interface motifs and scientific-looking fields are authored illustrations. They make no physical-performance, observed-interface or measured-data claims. No reference footage, stock music or recorded sound samples enter the production.

## Edit and copy contract

The first 81.6 seconds contain six accelerating stages of 24 looks each. All cuts land on integer frames at 30 fps. A half-open interval gives the incoming look sole ownership of its cut frame.

| Film interval | Looks | Duration per look | Frames per look |
| --- | ---: | ---: | ---: |
| 0–28.8 s | 24 | 1.2 s | 36 |
| 28.8–50.4 s | 24 | 0.9 s | 27 |
| 50.4–64.8 s | 24 | 0.6 s | 18 |
| 64.8–74.4 s | 24 | 0.4 s | 12 |
| 74.4–79.2 s | 24 | 0.2 s | 6 |
| 79.2–81.6 s | 24 | 0.1 s | 3 |
| 81.6–86 s | Closing hold | 4.4 s | 132 |

The closing hold continues the same loop and introduces the repository address at 81.8 seconds. It is fully readable from 82.2 seconds until the end. This is the only text drawn anywhere in the full film: there are no opening titles, skill labels, counters, captions or repeated branding. The silent GIF contains no visible copy at all.

The score shares the edit clock. Pitched pulses, percussion and material accents take their onset times from the same planned cuts and linked events as the picture. The result is an accelerating original stereo composition, synthesized at 48 kHz. Timestamp agreement specifies the intended alignment; it does not establish that the encoded film has been listened to.

## Source responsibilities

| Source | Responsibility and reason |
| --- | --- |
| [core.mjs](core.mjs) | Common loop geometry, landmarks and drawing primitives keep identity stable across unrelated material renderers. |
| [looks-tactile.mjs](looks-tactile.mjs) | 50 constructions across paper, clay, fiber, fabric, ink, chalk, paint, miniature worlds, elastic performance and mechanical assembly. |
| [looks-digital.mjs](looks-digital.mjs) | 45 constructions across point clouds, spatial layers, abstract fields, pixels, retro broadcast, reactive elements, figure–ground inversion, masks and field flow. |
| [looks-worlds.mjs](looks-worlds.mjs) | 40 constructions across archival schematics, terrain, scientific macro imagery, semantic maps, causal traces, cursor actions, synchronized comparisons and registered overlays. |
| [looks.mjs](looks.mjs) | Unique look registry, renderer ownership and nine authored combinations with distinct coverage masks. |
| [plan-showreel.mjs](../../tools/plan-showreel.mjs) | Builds the edit, coverage record and inspection partition; rejects missing visual skills or incomplete five-variant families. |
| [plan.json](plan.json) | All 144 look intervals, the closing interval, shared events, linked sound cues, output settings and the single text hold. |
| [inspection-plan.json](inspection-plan.json) | Seven inspection chapters retain every cut event while keeping the generic inspector within its sample budget. |
| [film.mjs](film.mjs) and [hero.mjs](hero.mjs) | Render the complete edit and the separately selected 48-look preview from absolute seconds. |
| [showreel-score.mjs](../../tools/showreel-score.mjs) | Synthesizes the original score using the accelerating edit and its event-linked accents. |
| [render-showreel.mjs](../../tools/render-showreel.mjs) | Acquires the pinned font, exports media, records hashes and invokes native-resolution delivery inspection. |

A look renderer receives its registered look metadata and `{t, u, energy, time, index}`. Local seconds drive construction motion; normalized progress describes its interval; the edit stage supplies energy. Stable object IDs and deterministic sampling keep material marks attached when the same time is rendered again. The film owns scheduling and the shared frame; a look owns only its assigned construction.

The inspection chapters do not replace the 144-look edit. The film continues to select its actual look from `plan.json`; `inspection-plan.json` preserves the same output settings and all cut events for the delivery checker. Its compiled sample set contains **438 native-resolution review positions**, including frames before, at and after the cut events, the address interval and the last frame.

## Rebuild

Use Node.js 20 or newer, FFmpeg, and DejaVu Sans. The renderer downloads a pinned Space Grotesk font for the closing address, verifies its SHA-256 and keeps it in the ignored output directory. GitHub Actions uses Node.js 22 and installs the required fonts.

Run from the repository root:

```bash
npm ci
node tools/plan-showreel.mjs
node tools/check-showreel.mjs
node tools/render-showreel.mjs
```

The default export is **86 seconds, 1920 × 1080, 30 fps, 2,580 frames**, encoded as H.264 `yuv420p` with AAC audio. The separate README GIF is **12 seconds, 1200 × 675, 20 fps**, selecting 48 looks across all construction families and accelerating within its own edit. It loops silently and contains no captions. The full MP4 remains a separate linked download.

Use `node tools/render-showreel.mjs --proof` to produce source-frame images for all 144 looks and the closing hold. Use `--preview` for a 960 × 540, 30 fps working film. All generated media, audio, fonts, manifests and inspection outputs are written under `dist/showreel/` and remain outside Git.

Space Grotesk is distributed under [SIL Open Font License 1.1](https://github.com/google/fonts/blob/2861cb7b12f90c0a294a12ed666e381e2211872f/ofl/spacegrotesk/OFL.txt). The pinned Google Fonts source commit is `2861cb7b12f90c0a294a12ed666e381e2211872f`; the font SHA-256 is:

```text
acad6de1fc93436f5c0f1f4137751ef04f1aea3063e7036535970ffcfbd79f72
```

## Review record

The following record covers the v2 production on 2026-12-08. Source acceptance, encoded-frame inspection, playback and listening have separate scopes.

| Review | Status and scope |
| --- | --- |
| Catalog coverage and edit timing | Source checks confirm 30 visual skills, 135 base constructions, 9 combinations, 144 unique look IDs and the six accelerating frame durations. |
| Source-frame visual review | Representative rendered frames for all 144 constructions have been visually reviewed. |
| Construction motion and determinism | All 135 base constructions were checked at multiple local times. The acceptance checker also compares 288 raster samples from the actual 144-look edit; every scheduled look is nonempty, changes pixels and has a unique sampled output. |
| Encoded delivery contract and complete decoding | Passed on the final local export: 86 seconds, 1920 × 1080, 30 fps, 2,580 H.264 frames and full AAC coverage. The complete MP4 and 240-frame GIF decoded without errors. |
| Native-resolution cut and text inspection | All 438 native-resolution positions were extracted successfully. Before/at/after views of all 144 actual cut boundaries and the final address were reviewed; no blocking blank-frame, mask or registration defect was found. |
| Encoded audio measurements | FFmpeg measured the final AAC track at −19.29 LUFS integrated, −2.19 dBTP true peak and 8.30 LU loudness range. This is an objective measurement. |
| Text contract | Every one of the 2,580 film frames and 360 preview time samples was evaluated for text calls. Only the final address is drawn, continuously in frames 2455–2579; the GIF has no text. |
| Full real-time playback and human listening | No completed full real-time viewing or human listening review is recorded. |
| Public asset verification | The v2 Release is public. The MP4, GIF and manifest were downloaded successfully and matched the published byte sizes and SHA-256 values; the manifest records the exact rendered source commit. |

## Publication

The [publication workflow](../../.github/workflows/showreel-release.yml) renders from its checked-out source commit and publishes the media to the versioned [v2 Release](https://github.com/LIghtJUNction/motion-skills/releases/tag/showreel-2026-12-08-v2). The [manifest](https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v2/manifest.json) records that commit, the film settings, preview settings, technique coverage, asset sizes and SHA-256 values. A changed film requires a new Release version. The repository retains editable source rather than generated binary media.
