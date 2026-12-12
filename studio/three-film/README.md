# Rejected study: A Curve Becomes a World

The project owner rejected the complete film. It is archived as a **negative example**, excluded from the promotional gallery and ineligible for republication by this film's publishing command. Read the [critique](../../docs/three-film-critique.zh-CN.md) and [artifact-bound feedback record](critique.json) before studying or reusing it.

One sampled stroke becomes a reflective ribbon, separated construction layers, a luminous fiber shell and a coordinated array. The implementation shares geometry, time, material and camera state; that technical integration did not establish a successful visual result.

The archived film retains its original audio. The current score follows the stroke with sustained tones and filtered friction, then lets the existing chord carry the title. Commit `65dc636` preserves the earlier score.

The scene uses Three.js 0.187.0. Its objects, lights and cameras are evaluated from absolute seconds, so the exporter can seek to a frame or render separate intervals. Geometry and sound are authored procedurally; the film contains no copied reference footage or audio.

## Render

Install the repository dependencies and a Chromium browser for Playwright. FFmpeg, Python, NumPy and SciPy are required for the soundtrack and final encoding.

```bash
npm ci
npx playwright install chromium
python3 studio/three-film/score.py --output dist/three-film/score.wav --report dist/three-film/soundtrack-report.json
node tools/render-three-film.mjs --audio dist/three-film/score.wav --name motion-skills-three.mp4
```

Set `CHROMIUM_PATH` when using an existing compatible Chromium executable. Set `FFMPEG_PATH` when FFmpeg is not on `PATH`. The exporter uses the installed `playwright` package; a managed runtime may instead provide it through `CODEX_PRIMARY_RUNTIME_NODE_MODULES`.

Inspect selected times before a complete render:

```bash
node tools/render-three-film.mjs --width 1280 --height 720 --output dist/three-film/stills --stills 2.6,8.5,15.5,24.5,27.3,37.5,45.2
```

Serve the repository root with a local HTTP server and open `/studio/three-film/index.html?play=1` for interactive playback. Add `t=24.5` without `play=1` to inspect a settled frame. The HTML preview plays the picture; use the exported MP4 for the synchronized soundtrack.

## Production structure

| Time | Visible relationship |
| --- | --- |
| 0–6 s | A sampled curve and its construction controls |
| 6–12 s | A reflective surface carried by stable local frames |
| 12–18 s | Registered strips separate to reveal depth |
| 18–26 s | The same sample coordinates gather into an illuminated shell |
| 26–30 s | The camera approaches the fiber shell |
| 30–34 s | The camera returns to the shell's larger spatial context |
| 34–42 s | Individually timed modules assemble the initial stroke |
| 42–48 s | Project identity and a single repository address |

`plan.json` records the shared production outline. `scene.mjs` owns the image and `score.py` owns the original 48 kHz stereo mix. The two reusable geometry helpers live in the technique packages and are imported directly by the scene.

The fiber lighting is an authored material treatment. It does not claim a measured physical scattering simulation. The ribbon is a two-sided surface; its highlights and separation reveal its orientation without implying manufactured thickness.

## Reuse the mechanisms

- [Parametric Curve Anatomy](../../skills/parametric-curve-anatomy/SKILL.md) supplies sampled curve frames and ribbon geometry.
- [Luminous Fiber Volumes](../../skills/luminous-fiber-volumes/SKILL.md) supplies stable surface fibers and finite light-event envelopes.

Choose new subjects and spatial actions for another brief. The film's stroke, palette, scene order and soundtrack are authored examples, not a required template.
