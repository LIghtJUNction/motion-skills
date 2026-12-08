# The Creative Thread

This 20-second Motion Skills film uses an original motion spline to connect physical materials, construction lines, typography, point geometry, independent planes and event-driven feedback. Each representation gives one authored gesture a different expression. The final scene returns to its layered paper form and identifies the collection.

The film adopts the requested Fable-style cadence: a measured opening, progressively shorter discoveries, registered hard cuts and a long quiet resolution. Its subjects, two-crest geometry, compositions, material studies and soundtrack were created for Motion Skills. The scene sequence is specific to this demonstration and is not a template for other products.

## Use the new skill

Install or update the collection's sibling skill directories, then ask:

```text
做一个 fable 宣传片风格的视频，宣传我的项目。
节奏保持这种舒展、加速、收束的感觉，内容根据项目现场设计。
```

The independently invocable `$fable-promo` package enables implicit invocation for this named style. Hosts that do not support implicit skill selection can invoke it explicitly. The manual `$motion-skills` director also recognizes the phrase and selects `fable-promo` before choosing optional supporting mechanisms from the product brief.

The helper router accepts either `{"prompt":"做一个 fable 宣传片风格的视频"}` or `{"style":"fable"}`. It recognizes a requested visual style and still requires the model to inspect the product and author its scenes. It has no automatic stock-film fallback.

## Reproduce this particular film

Requirements: Node.js 20+, the pinned Canvas dependency, FFmpeg, DejaVu Sans/Serif/Mono fonts, and Blender 4.3 or newer for the material plates. Blender is used by this demonstration; the reusable skill does not prescribe a renderer.

```bash
npm ci
blender -b --python tools/fable-materials.py -- --output dist/fable-plates
node tools/fable-soundtrack.mjs dist/fable-score.wav
npm run render:fable
```

The material generator writes paper, metal and glass plates, an alternate paper lighting state, and dense projected geometry. The scene uses that shared geometry for the procedural shots, so cut alignment is independent of manual cropping. Four Cycles still renders are sufficient; local lighting, the marker, traces, fields, points and final type are animated during frame export.

The output is `dist/motion-skills-fable.mp4`: 1920 × 1080, 50 fps, 20.000 seconds, H.264/yuv420p and AAC stereo with fast-start metadata. The 25 fps reference cadence maps cleanly onto this film's 50 fps timing. Lower-resolution previews can use the same authored scene:

```bash
node tools/render.mjs --scene studio/fable-film.mjs --duration 20 \
  --width 960 --height 540 --fps 25 --audio dist/fable-score.wav \
  --output dist/fable-preview.mp4

node tools/render.mjs --scene studio/fable-film.mjs \
  --poster 17.6 --output dist/motion-skills-fable-poster.png
```

`studio/fable-film.mjs` controls the actual scene state and edit. `promo/fable-storyboard.json` documents the creative decisions and exact frame ranges; it is not an input that changes the renderer. `FABLE_ASSET_DIR` can select another directory containing the generated plates and geometry.

## Mechanisms used

| Package | Contribution to this film |
| --- | --- |
| Fable Promo | Hard-cut ownership, authored cadence and continuous visual identity |
| Cinematic Point Cloud | Stable point IDs sampling the film's custom ribbon geometry |
| Causal Scan Trace | A shared clock revealing the authored motion path |
| Spatial Interface Motion | Independent curved planes with a common coordinate origin |
| Semantic Atlas Camera | Stable projection of the representation's relationship graph |
| Reactive Icon Field | One local marker event propagating through surrounding samples |
| Soft Type Reveals | Short, readable project identity at the resolved ending |

The physical forms and graphs are conceptual illustrations of composing motion techniques. They do not depict a hosted editor, measured product performance or features absent from the repository. The final positioning line, “Open skills. Original motion.”, is supported by the collection's source, license and per-product authorship rules.

## Source and media

Geometry, scene code, skill instructions and original synthesized music source are MIT-licensed with the repository. No reference footage, soundtrack, third-party texture or model is included. System fonts retain their own licenses. “Fable” is a user-facing style invocation alias and does not imply affiliation.

Keep rendered plates, WAV files, previews and MP4s in ignored output directories. Publish finished media as release attachments and use a GitHub video attachment for the native README player. No Git LFS or binary Git history is required.
