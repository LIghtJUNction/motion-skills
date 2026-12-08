# 越界 · TRY OTHERWISE

A 26-second original p5.js film about attempting a change to an established rule. One square leaves its grid, becomes a folded surface, survives several ways of being drawn, and opens into a new outline.

The film uses a single authored signed-distance surface. Its central opening preserves a visible identity while geometry and representation change. Image bands share a continuous displacement field; their repeated copies are spatial echoes. The film does not claim a physical simulation or temporal feedback history.

## Reproduce

Install the repository's pinned Node dependencies with `npm ci`. Use Python with NumPy and SciPy, FFmpeg, and a working Chromium installation. The glyph outlines are included as text, with their font notice; no font download is required.

```bash
python3 studio/try-otherwise/produce.py --out dist/try-otherwise
```

Use `--browser /absolute/chromium` for another installed Chromium. Use `--p5 /absolute/p5.min.js` for an existing p5.js 1.11.11 file. The renderer also accepts `--stills 4.4,7.8,16.8`, `--width 960`, `--start`, `--end` and `--fps` for scoped previews. A full production uses the plan's 1920 × 1080, 30 fps and 26 seconds. `--finish-only` on the producer remuxes an existing picture and score and regenerates the delivery derivatives.

`plan.json` supplies the event times used by the picture and score. The WebGL scene is evaluated at explicit seconds. It does not depend on the previous animation frame or wall-clock speed during export. p5.js owns the WebGL surface; the final canvas owns typographic composition and strip sampling. The browser's actual renderer is recorded in `render-info.json`.

## Editable sources

| File | Responsibility |
| --- | --- |
| `plan.json` | Shot intent, shared events, durations and readable intervals |
| `scene.mjs` | Original composition, deformation timing, glyph construction and image handoffs |
| `sculpture.frag` | Surface geometry, thickness, light, contour and stipple representations |
| `glyphs.json` | Chinese glyph paths used as constructed image layers |
| `score.py` | Original multistem score, cue placement and measured mastering |
| `render.mjs` | Explicit-time Chromium capture, encoding and a standalone live HTML build |
| `produce.py` | Picture/sound assembly, poster and short GIF |

The standalone live HTML has no external downloads; Space pauses and R restarts. It is a visual source preview and contains no soundtrack. The MP4 is the sound-capable deliverable. The GIF is a silent excerpt whose return to its first frame is an editorial cut.

## Verification scope

`review.json` binds visual observations to the encoded artifact. Stream checks, repeated-time checks, frame review, complete playback and actual listening are separate scopes. Unperformed scopes remain pending. A technical check and an authored keep decision do not record the user's taste acceptance.

Generated videos, audio, image sequences and bundled dependencies belong in ignored `dist/`, outside source history.
