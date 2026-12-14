# Open Possibilities

The 24 second Motion Skills film follows one creative intent through a shared source, independent techniques, a composed work and a visible human revision. A close camera move reveals the source splitting into three paths. Typography becomes a field of persistent points; those points become layered surfaces. The paths then join a continuous spatial object, and a creator adds a new gesture before choosing the revised result.

The product determines this sequence. The manual `motion-skills` entry selects useful techniques, the collection allows authors to add skills, and its production workflow requires inspecting the result. The film gives those relationships a geometric form. It presents a conceptual illustration of the workflow and does not depict a hosted visual editor or a measured production session.

## Direction and rhythm

The opening allows three seconds to recognize the source and move through its fork. Shot lengths then tighten from 2.8 seconds to 1.2 seconds as type, point identity, layers and composition become visible. The creation and review scenes regain time for a specific human action. A five second ending holds the finished object, invocation and repository address.

The requested Fable-style cadence informs the timing and hard-cut grammar. The subject, 3D paths, geometry changes, camera moves, copy and synthesized score were authored for Motion Skills. The `fable-promo` technique keeps its style invocation name; the film and all production filenames use the project’s own name.

| Passage | Time | What changes on screen |
| --- | --- | --- |
| Intent and routing | 0–5.8 s | A perspective move passes the common source, then reveals three related routes. |
| Technique and composition | 5.8–13.2 s | Type becomes particles, layers gather, and separate contributions weave into a shared object. |
| New skill and human review | 13.2–19 s | A pen and handle revise the surface, an amber gesture joins it, and the earlier path is rejected. |
| Project identity | 19–24 s | The chosen work holds while the project name, manual invocation and address become readable. |

The shot timings and frame ranges are recorded in [the storyboard](../promo/promo-storyboard.json). The storyboard documents decisions; the production renderer owns the actual time state.

## Reproduce the film

Requirements are Node.js 20 or newer, Python 3, FFmpeg, DejaVu Sans/Serif/Mono fonts and the repository’s pinned Canvas package. The geometry generator uses the Python standard library. No downloaded images, textures, 3D models, audio samples or pre-rendered material plates are required.

```bash
npm ci
python3 tools/promo-materials.py --output dist/promo-assets
node tools/promo-soundtrack.mjs dist/promo-score.wav
node tools/render.mjs --scene studio/promo-film.mjs --duration 24 \
  --width 1920 --height 1080 --fps 50 --audio dist/promo-score.wav \
  --output dist/motion-skills.mp4
```

`npm run render:promo` runs this production pipeline. The result is `dist/motion-skills.mp4`, with H.264 video, yuv420p color, 50 frames per second, AAC stereo audio and fast-start metadata. Existing output files require the renderer’s explicit `--force` option.

For a lightweight preview and a readable poster:

```bash
node tools/render.mjs --scene studio/promo-film.mjs --duration 24 \
  --width 960 --height 540 --fps 25 --audio dist/promo-score.wav \
  --output dist/promo-preview.mp4
node tools/render.mjs --scene studio/promo-film.mjs \
  --poster 21.8 --output dist/motion-skills-poster.png
npm run preview
```

The local preview opens the current film’s video player. The player needs the exported MP4. `PROMO_ASSET_DIR` can point the scene at another directory containing the generated `geometry.json`.

## Geometry, camera and sound

Every frame evaluates the actual three-dimensional scene. The generator authors three routes with shared endpoints, a continuous knot and an additional revision gesture. The renderer builds surfaces from those centerlines, computes perspective projection, sorts triangles by depth and interpolates analytic lighting across their vertices. Camera position and view direction change the visible depth and occlusion.

The source uses artistic lighting and soft shadows for a readable material study. Reflections, refraction and global illumination are not ray traced. Crossing surfaces use triangle sorting rather than a depth buffer; the scene avoids broad coplanar overlaps. These limits matter when adapting the renderer to new geometry.

A low melodic line crosses the opening cuts. Overlapping notes shorten as the sculpture takes shape, with bass and brushed percussion carrying the acceleration. The rhythm drops away for the revision. At 19 seconds the melody settles on a single sustained D and fades under the project name. The renderer synthesizes the voices, noise and stereo reflections locally. Check the levels and 24-second PCM duration before encoding.

## Product claims and evidence

| Claim in the film | Repository evidence | Presentation boundary |
| --- | --- | --- |
| One manual entry can choose and combine techniques. | [Director workflow](../skills/motion-skills/SKILL.md) and [composition rules](../skills/motion-skills/references/composition.md) | The split and joined paths illustrate the workflow. |
| Authors can add a new skill. | [Contribution contract](../CONTRIBUTING.md) | The growing gesture illustrates authorship; it is not a recording of generated code. |
| A person reviews and refines the result. | The director’s inspection requirement and the film’s visible revision | The illustrated selection is a conceptual action. It is not evidence that a repository creativity candidate has received or passed human review. |
| Reusable helpers contribute to one original work. | [Film source](../studio/promo-film.mjs) imports timing, point identity, scan, event propagation and text helpers. | Shared mechanisms support this film’s authored subject and sequence. |

## Verification

`node --test tools/promo-film.test.mjs` retains the style helper’s cut and registration tests, then exercises the real film. It checks that route endpoints agree while their interiors split, human revision preserves the curve’s periodic closure, documentation matches the production timeline, boundary frames belong to the incoming shot, rendered pixels remain independent of seek order, and the original soundtrack reaches the final hold with the required duration and channel layout.

Visual review still checks the complete preview, dense motion, readable captions, material surfaces, human revision and the final hold. Numerical tests do not assign an art score. Inspect the encoded export for stream duration, dimensions, frame rate, codec and playback before publishing it.

## Source and delivery

Scene code, authored geometry instructions and the synthesized score source follow the [repository license](../LICENSE), without changing [prior MIT grants](../LICENSE-MIT). System fonts retain their own licenses. The named style is an invocation alias and does not imply affiliation.

Keep geometry output, frame captures, posters, WAV files and MP4s in ignored output directories. Publish the final video as an authorized release attachment and use a GitHub video attachment for the README player. The production pipeline does not require Git LFS or binary Git history.
