# TYPE / SHIFT — 字形变奏

A 32-second original typography film. One recurring word changes scale, density and material, then resolves into a clear two-voice poster. Archivo Black supplies the heavy constructed letters; Instrument Serif Italic supplies the contrasting curves. A continuous original electronic score supports the changing visual density without narration.

The scene uses actual inverse texture sampling for local optical changes, deterministic cell thresholds for the word replacement, signed-distance contour growth and reflective relief shading, sampled earlier poses for the `Aa` outline trail, and a fixed glyph field for the miniature-letter and dot representations. The metallic passage is an authored image-space relief, not ray-traced geometry or a physical material simulation. The ink passage is a controlled distance-field deformation, not a fluid solver.

## Reproduce

Install the repository's pinned Node dependencies with `npm ci`. Use a working Chromium, FFmpeg, Python, NumPy and SciPy. Rendering uses the repository's existing Playwright dependency. No image, video, audio or font download is needed for a normal reproduction.

```bash
python3 studio/type-shift/produce.py \
  --browser /absolute/path/to/chromium \
  --out dist/type-shift
```

The output is 1920 × 1080, 60 fps, 32 seconds, H.264 with a 48 kHz stereo AAC soundtrack. `--finish-only` uses an already rendered picture, score and standalone HTML to recreate the MP4, poster and short GIF. Generated media belongs in ignored `dist/`, outside Git history.

For a scoped visual review:

```bash
node studio/type-shift/render.mjs --browser /absolute/path/to/chromium \
  --out dist/type-shift/stills --width 960 \
  --stills 6.4,10.7,13.5,16.6,19.4,20.6,30.5 --check-repeat --html
```

The renderer also accepts `--start`, `--end` and `--fps` for a short timing preview. Each frame is evaluated at explicit seconds. Seven repeated-time checks visit unrelated times between the original and repeated capture. The standalone HTML includes the scene, glyphs and helpers without external requests; Space pauses or resumes, and R restarts. It respects reduced-motion preferences by starting on the resolved poster. It previews the picture without the soundtrack; use the MP4 for sound.

## Source ownership

| Source | Responsibility |
| --- | --- |
| `plan.json` | Shared shot boundaries, picture/sound events, reading intervals and delivery dimensions |
| `scene.mjs` | Composition, glyph fields, GLSL material, optical passages and explicit-time animation |
| `glyphs.json` | Font-native positioned vector paths; includes each word's actual visible bounds |
| `prepare-glyphs.py` | Optional regeneration from local licensed font files using fontTools |
| `score.py` | Original four-stem synthesis, cue placement and two-pass loudness normalization |
| `render.mjs` | Browser rendering, deterministic seeks, video encoding and standalone HTML |
| `produce.py` | Picture/sound mux, poster, short GIF and encoded measurements |
| `review.json` | Artifact identity, performed visual/signal checks and remaining review scopes |

The scene imports [local text fields](../../skills/soft-type-reveals/scripts/local-text-field.mjs) and [type fields](../../skills/soft-type-reveals/scripts/type-field.mjs) from the existing technique. The film's typography, color choices, field envelopes and shot sequence belong to this artwork; they are not defaults for other motion tasks.

Both font families use the SIL Open Font License. The [Archivo Black notice](ArchivoBlack-OFL.txt) and [Instrument Serif notice](InstrumentSerif-OFL.txt) are retained. The included vector data preserves native glyph shapes and GPOS pair positioning with optional ligatures disabled for individual letter motion. To regenerate the text data, supply the original TTFs to `prepare-glyphs.py --font-dir /path/to/fonts --output studio/type-shift/glyphs.json`. Their source hashes are recorded in the data.

## Review scope

The review separates source determinism, encoded stream checks, encoded-frame inspection, public asset verification, complete normal-speed viewing and actual listening. Measurements and selected frames do not establish heard alignment or the user's aesthetic acceptance. See the record for the exact delivered artifact and completed scopes.
