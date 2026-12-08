# APERTURE · 从线到光

A 40-second construction film made with Process to Film. An architectural light instrument develops from spatial lines into a structural frame, receives its precision core and surface details, then gains its finished materials and illumination. The last passage explores the complete object at several scales before a composed ending.

The scene is an authored presentation construction. Its stages explain the editable object; they are not recordings of a historical modeling session or claims about a physical manufacturing process.

## Direction

The user's accepted short pavilion study supplies the starting relationship: recognizable structure, assembly, material completion and a final view. This film adds a substantially richer object, local refinement, changing shot scale, a longer finished-state passage and an original sound arrangement. Geometry, diagnostic appearance, camera and light remain separate controls sampled from the same clock.

| Interval | Visible development | Sound role |
| --- | --- | --- |
| 0–4 s | Lines establish the form and its spatial axis | Fine tactile events and quiet |
| 4–11 s | Footings and structural ribs assemble | Locks accumulate into a rhythm |
| 11–18 s | The optical core and precision details take shape | Mechanical accents and harmonic tension |
| 18–24 s | Surfaces and illumination become complete | Harmonic expansion and material accents |
| 24–35 s | Camera travel reveals the finished object and its details | Developed musical phrase |
| 35–40 s | The complete form receives a deliberate final composition | Rhythm withdraws and resolves |

There is no explanatory narration, recurring chapter label or simulated rendering progress bar. The finished object and its visible changes carry the film.

## Reproduce

Runtime prerequisites are Node.js, Three.js 0.187.0, Playwright, Chromium, FFmpeg and Python with NumPy. The source does not download media. Its environment lighting and audio are generated procedurally.

Run from the repository root. Set `MOTION_THREE_ROOT` to an existing Three.js package directory containing `build/` and `package.json`. Make Playwright resolvable through local `node_modules`, `NODE_PATH` or `CODEX_PRIMARY_RUNTIME_NODE_MODULES`; set `CHROMIUM_PATH` when using an existing Chromium installation.

```bash
node studio/aperture/render.mjs --output dist/aperture/aperture-picture.mp4
python3 studio/aperture/soundtrack.py --output dist/aperture/aperture-score.wav
ffmpeg -i dist/aperture/aperture-picture.mp4 -i dist/aperture/aperture-score.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -movflags +faststart -t 40 dist/aperture/aperture.mp4
```

Use `--width 960 --height 540 --stills key` to render the planned stills. Use `--start 18 --duration 6 --width 960 --height 540` for a short transition proof. The renderer samples absolute seconds and checks a repeated timestamp after distant seeks.

## Editable sources

- [scene.mjs](scene.mjs) owns geometry, appearance and camera state.
- [plan.mjs](plan.mjs) names the construction and presentation events.
- [render.mjs](render.mjs) runs the local browser renderer and picture encoder.
- [soundtrack.py](soundtrack.py) synthesizes the original score and material effects.
- [sound-plan.json](sound-plan.json) documents the sound arrangement.
- [index.html](index.html) supplies the browser entry point.
- [review-player.mjs](review-player.mjs) records real-time browser playback and timestamped samples without claiming perceptual review.
- [preview-plan.json](preview-plan.json) and [render-preview.py](render-preview.py) build an explicitly accelerated, chronological 8.5-second process overview for the README, then invoke Video GIF Preview for palette conversion and byte inspection.

Generated frames, WAV files, MP4 and GIF outputs stay under ignored `dist/aperture/`. Released media lives in GitHub Release assets. The [review record](review.json) distinguishes inspected pictures, real-time player execution, perceptual playback and sound listening.
