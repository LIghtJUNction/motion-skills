# Process to Film studies

Two silent, authored studies exercise the same construction clock with different visual arguments. The spatial study assembles an open structure and carries its camera into a material detail. The planar study builds a glyph from its own paths, changes its proportions and resolves the construction colors into the final mark.

| Study | Duration | Construction and camera |
| --- | --- | --- |
| `pavilion` | 16 seconds | Base, arches, central assembly and inlays; orbit, entry through an actual opening, detail and a settled whole |
| `glyph` | 12 seconds | Skeleton, strokes, crossbar and optical correction; registered planar framing and a restrained approach |

These are new presentation constructions, not recordings of a historical work session. Their subjects, schedules and viewpoints are study-specific. Use the [skill](../../skills/process-to-film/SKILL.md) to design different stages and camera logic for another work.

## Render

The renderer needs Three.js (checked with 0.187.0), Playwright, Chromium and FFmpeg. These are runtime prerequisites; the study does not install them. With repository-local JavaScript packages available, run from the repository root. The scene uses generated environment lighting and needs no external textures or media service.

```bash
CHROMIUM_PATH=/usr/bin/chromium node studio/process-study/render.mjs --variant pavilion --output dist/process-study/pavilion.mp4
CHROMIUM_PATH=/usr/bin/chromium node studio/process-study/render.mjs --variant glyph --output dist/process-study/glyph.mp4
```

For a separate runtime, set `MOTION_THREE_ROOT` to the directory containing Three.js's `build/` and `package.json`, and make Playwright resolvable through `NODE_PATH` or `CODEX_PRIMARY_RUNTIME_NODE_MODULES`. This was the arrangement used for the checked exports. Set `CHROMIUM_PATH` to the installed browser when its location differs, or omit it to use Playwright's configured browser. Use `--width 960 --height 540 --stills key` for seven selected frames without encoding a video. Use `--stills 4.5,8.6,14.5` for selected seconds. The default full render is 1280 × 720 at 24 fps; the films have no audio track.

The renderer checks a repeated scene timestamp before and after distant seeks, writes the inspected construction states, and exports keyframes with a report under the output directory. A passing seek check establishes reproducibility for that sampled state. Review the images and normal-speed film separately for composition, clearance, pacing and the final hold. The report preserves unperformed visual and playback review as `not-reviewed`.

## Checked export (2026-12-09)

The two exports contain 384 and 288 frames respectively, at 1280 × 720 and 24 fps, encoded as H.264 with `yuv420p` and no audio track. Both repeated-timestamp image checks passed. Sampled encoded frames were inspected, including the spatial detail approach and final camera, and the glyph construction guides and final mark. That review led to stronger glyph guides and a clearer final spatial viewpoint. Full normal-speed playback and audio listening were not performed; the automatic render reports retain their default review flags.

The helper and routing suite passed 45 tests. The repository validator checked 44 skills, and the director's generated resource bundle passed its synchronization check. These checks establish the recorded structural and sampled visual evidence, not user approval of the studies.

## Sources

- [scene.mjs](scene.mjs): geometry, appearance, camera and glyph paths.
- [plan.mjs](plan.mjs): shared construction events, sample times and final holds.
- [render.mjs](render.mjs): local rendering and encoded output.
- [index.html](index.html): local browser entry.
- [construction helper](../../skills/process-to-film/scripts/stage-timeline.mjs): dependency checks and absolute-time sampling.

Keep generated frames and MP4 files in the ignored `dist/` directory. Commit only these editable sources and the shared technique.
