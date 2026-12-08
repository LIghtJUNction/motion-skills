# Open Frame — production notes

*Open Frame* is a 72-second, 27-shot Motion Skills film. An editable pair of brackets becomes the common subject for 20 motion techniques, then exposes its method selection, shared clock and a source parameter. [Watch the film](../../docs/showreel.md) · [中文介绍](../../docs/showreel.zh-CN.md).

## Visual argument

The frame makes editability visible: it is built from parts, interpreted through different materials, composed in layers and changed by a parameter. Shared inner corners and a central opening hold the viewer's attention across the Fable-style match cuts. The material passages alternate construction, brief reprises and held results so a longer film has room to accelerate and rest.

This is a new scene design. The [earlier 24-second film](../promo-film.mjs) followed a pulse through three paths and a curved composite object. *Open Frame* uses a bracket contour, material construction and a geometry revision as its main subjects. Its order, imagery, copy and score are authored for this film. Fable supplies an editorial direction; no reference-film footage or audio is included.

## Source and timing contract

| Source | Responsibility |
| --- | --- |
| [plan.json](plan.json) | Output contract, 27 contiguous shots, 19 named events, linked sound cues, protected text intervals and selected technique IDs. |
| [film.mjs](film.mjs) | Main composition, geometry, camera, typography, routing illustration and synchronized parameter comparison. |
| [materials.mjs](materials.mjs) | Eight material and drawing directions, including their construction actions and stable surface detail. |
| [hero.mjs](hero.mjs) | A separate 12-second README preview using excerpts from the full film. |
| [showreel-score.mjs](../../tools/showreel-score.mjs) | Original 100 BPM music and event-linked object sounds, synthesized at 48 kHz in stereo. |
| [render-showreel.mjs](../../tools/render-showreel.mjs) | Pinned font acquisition, encoding, GIF conversion, media hashes and technical inspection. |

The main renderer receives a compiled plan as `render(ctx, seconds, width, height, plan)`. It selects a shot from absolute seconds and uses local seconds for the shot's action. Geometry is authored on a 1600 × 900 design surface and scales to the 1920 × 1080 export. Material transitions share the bracket contour; each material owns its construction and attached texture while the film owns the cut and camera.

Visual state and object sounds reference the same event IDs. For example, `paper-fold`, `fiber-join`, `depth-change` and `resolution` name actions in the plan; the sound script resolves their onsets from `sound_cues[].event`. Musical meter is composed independently. Event-linked timestamps establish the intended synchronization; listening to the encoded film is a separate review.

The parameter comparison changes actual geometry. `creative.comparison.values` supplies `depth` values of `0.15` and `1.0`; `frame3D()` uses depth to position the back faces. Both views receive the same `sharedEvidenceTime()` value and camera angles. The right view changes at `depth-change`, making the parameter's effect inspectable without changing the comparison clock.

## Technique ownership

The complete selection is stored in `creative.selected_skills` in the plan. Each group has a different job:

| Job | Techniques |
| --- | --- |
| Material and drawing construction | [Paper fold](../../skills/paper-fold-engineering/SKILL.md), [clay](../../skills/clay-stop-motion/SKILL.md), [fiber](../../skills/fiber-macro-worlds/SKILL.md), [ink](../../skills/ink-fluid-type/SKILL.md), [fabric light](../../skills/fabric-light-sculpture/SKILL.md), [painterly surface](../../skills/painterly-scene-motion/SKILL.md), [pixel world](../../skills/pixel-world-cinema/SKILL.md), [archival schematic](../../skills/archival-schematic/SKILL.md). |
| Edit and coverage | [Fable promo](../../skills/fable-promo/SKILL.md), [palette-led montage](../../skills/palette-led-montage/SKILL.md), [figure–ground inversion](../../skills/figure-ground-inversion/SKILL.md), [layered mask reveal](../../skills/layered-mask-reveal/SKILL.md). |
| Form and spatial relationships | [Mechanical assembly](../../skills/mechanical-assembly-choreography/SKILL.md), [spatial interface motion](../../skills/spatial-interface-motion/SKILL.md), [point cloud](../../skills/cinematic-point-cloud/SKILL.md), [abstract field sculpture](../../skills/abstract-field-sculpture/SKILL.md). |
| Explanation and readable results | [Semantic atlas](../../skills/semantic-atlas-camera/SKILL.md), [causal scan trace](../../skills/causal-scan-trace/SKILL.md), [soft type reveals](../../skills/soft-type-reveals/SKILL.md), [synchronized comparison](../../skills/synchronized-comparison/SKILL.md). |

The selection scene names six real packages and their assigned jobs: `fable-promo` for editing, `soft-type-reveals` for reading, `paper-fold-engineering` for structure, `clay-stop-motion` for pose, `fiber-macro-worlds` for surface and `pixel-world-cinema` for the grid. It is an illustrated routing view, not a recording of a software interface. The master skill's [routing](../../skills/motion-skills/references/routing.md) and [composition](../../skills/motion-skills/references/composition.md) documents define the underlying workflow.

## Provenance

All scene geometry, material marks and music are authored in these sources. Material and field behavior is illustrative; it does not represent measured physical properties. No external footage, stock music or recorded sound samples are used.

Space Grotesk is the external typeface, distributed under [SIL Open Font License 1.1](https://github.com/google/fonts/blob/2861cb7b12f90c0a294a12ed666e381e2211872f/ofl/spacegrotesk/OFL.txt). The renderer downloads the Google Fonts copy at commit `2861cb7b12f90c0a294a12ed666e381e2211872f` and checks its SHA-256 before use:

```text
acad6de1fc93436f5c0f1f4137751ef04f1aea3063e7036535970ffcfbd79f72
```

The font and generated media remain in ignored output directories. The source and [render manifest](https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v1/manifest.json) preserve provenance; media are published to the versioned Release.

## Render and inspect

With Node.js 20+, FFmpeg, DejaVu Sans and Noto Sans CJK installed, run from the repository root:

```bash
npm ci
node tools/render-showreel.mjs
```

Use `--proof` for source-frame images or `--preview` for a 960 × 540, 24 fps working film. The default export is H.264 `yuv420p` with AAC audio, plus a 1200 × 675, 18 fps GIF preview. The renderer invokes the [delivery inspector](../../skills/motion-skills/scripts/inspect-delivery.mjs), which extracts planned frames at native resolution. Generated files are written to `dist/showreel/`.

### Review record

The local export was checked on 2026-12-08. These checks have different scopes:

| Review | Observed result and limit |
| --- | --- |
| Encoded delivery contract | Passed: 72 seconds, 1920 × 1080, 30 fps, H.264 `yuv420p`, and an AAC track covering the entire video. |
| Planned frame extraction | Passed: 180 of 180 native-resolution samples, including shot boundaries, event neighborhoods, text holds and the last frame. Extraction alone does not establish visual quality. |
| Encoded-frame review | Completed: three adjacent frames at each of the 26 cuts, plus readable text, routing, depth comparison, material detail and the ending. No blocking visual issue was identified in those samples. |
| Whole-stream decode | Passed: all 2,160 video frames and the full audio stream decoded with FFmpeg. This establishes bitstream integrity, not normal-speed viewing or listening. |
| Sound measurements | The encoded AAC track measured −16.6 LUFS integrated and −2.1 dBTP. The source WAV measured 4.6 LU loudness range. These are objective measurements, not a listening review. |
| Human playback and sound alignment | No completed full real-time playback or human listening review is recorded. Exact cue timestamps, contact sheets and successful decoding are not substitutes for hearing the final film. |

The [publication workflow](../../.github/workflows/showreel-release.yml) renders from its checked-out commit and publishes immutable assets. Its manifest records that commit and each asset's size and SHA-256. Revise the Release version when the film changes.
