# Motion Skills

Motion design skills for films shaped by each product's purpose, behavior, and audience. Reuse technical principles while designing the narrative, imagery, composition, and pacing for every new brief. Direct template reuse and cosmetic reskins are prohibited.

[中文](README.zh-CN.md) · [Watch / download the film](https://github.com/LIghtJUNction/motion-skills/releases/latest) · [Add a skill](CONTRIBUTING.md)

https://github.com/user-attachments/assets/adb30190-b0c1-4f99-9421-ee3ded08f22a

[Download the full-resolution MP4](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.3.0/motion-skills-fable.mp4)

**20 seconds · 1080p · 50 fps · original stereo score.** *The Creative Thread* demonstrates the new Fable Promo skill together with six existing motion techniques. One original gesture connects paper, metal, glass, construction lines, typography, points and spatial feedback. Read the [storyboard](promo/fable-storyboard.json), [scene implementation](studio/fable-film.mjs) and [reproduction guide](docs/fable-film.md).

[First demonstration film (36 seconds)](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.1.0/motion-skills-promo.mp4) remains available.

## Style previews

Six original vector studies show different approaches to form, depth, rhythm and focus. Open a preview at full size to inspect the editable SVG. These are static compositions; adapt their relationships to the subject and timing of a new film.

| [Point cloud](skills/cinematic-point-cloud/SKILL.md) | [Spatial layers](skills/spatial-interface-motion/SKILL.md) | [Type rhythm](skills/soft-type-reveals/SKILL.md) |
| --- | --- | --- |
| [![Point-cloud form study](docs/styles/point-cloud.svg)](docs/styles/point-cloud.svg) | [![Spatial-layer study](docs/styles/spatial-layers.svg)](docs/styles/spatial-layers.svg) | [![Typographic rhythm study](docs/styles/type-rhythm.svg)](docs/styles/type-rhythm.svg) |

| [Flow field](skills/field-flow-overlay/SKILL.md) | [Map focus](skills/semantic-atlas-camera/SKILL.md) | [Palette composition](skills/palette-led-montage/SKILL.md) |
| --- | --- | --- |
| [![Flow-field study](docs/styles/flow-field.svg)](docs/styles/flow-field.svg) | [![Map-focus study](docs/styles/orbital-map.svg)](docs/styles/orbital-map.svg) | [![Palette-composition study](docs/styles/palette-composition.svg)](docs/styles/palette-composition.svg) |

## Skills

| Skill | Choose it to communicate |
| --- | --- |
| [Motion Skills](skills/motion-skills/SKILL.md) | Manually invoke the director; let it choose and combine techniques for the product |
| [Fable Promo](skills/fable-promo/SKILL.md) | Named-style invocation: original product imagery, cross-media match cuts, accelerating cadence and a quiet resolution |
| [Cursor-led UI Demo](skills/cursor-led-ui-demo/SKILL.md) | A real action, its visible result, and its place in the application |
| [Synchronized Comparison](skills/synchronized-comparison/SKILL.md) | Measured or simulated outcomes with shared scales and honest time or category reveals |
| [Causal Scan Trace](skills/causal-scan-trace/SKILL.md) | How one operation drives output histories or several derived views with explicit units and transforms |
| [Field Flow Overlay](skills/field-flow-overlay/SKILL.md) | Spatial quantities and data-derived direction |
| [Semantic Atlas Camera](skills/semantic-atlas-camera/SKILL.md) | Relationships in a stable map through purposeful camera movement |
| [Reactive Icon Field](skills/reactive-icon-field/SKILL.md) | Verified local, boundary and material feedback that distinguishes activity from measured progress |
| [Cinematic Point Cloud](skills/cinematic-point-cloud/SKILL.md) | Coherent product geometry with optional raster materials and independent visibility passes |
| [Spatial Interface Motion](skills/spatial-interface-motion/SKILL.md) | Meaningful groups, layers and spatial media surfaces with coherent transforms and shared content time |
| [Soft Type Reveals](skills/soft-type-reveals/SKILL.md) | Readable text arrivals, local semantic replacements and sentence continuity across cuts |
| [Palette-led Montage](skills/palette-led-montage/SKILL.md) | Meaningful media views connected by palette, framing and deliberate cuts |
| [Layered Mask Reveal](skills/layered-mask-reveal/SKILL.md) | Meaningful hidden content exposed through stable openings or a coherent moving cover |
| [Subject Registered Overlays](skills/subject-registered-overlays/SKILL.md) | Feature callouts and masks that remain attached to a moving subject |
| [Figure-ground Inversion](skills/figure-ground-inversion/SKILL.md) | A meaningful silhouette that stays readable across complementary two-tone regions |
| [GitHub Video Embed](skills/github-video-embed/SKILL.md) | Authorized native README video playback and verified delivery |

The collection contains **16 packages: one director, fourteen visual techniques, and one delivery workflow**. Each visual technique has original neutral vector studies. Deterministic operations include independent JavaScript helpers where useful; editorial and tracking methods retain explicit operating and review rules. Layered Mask Reveal adds reusable coverage and coordinate calculations. Use any package independently.

## Install and manually invoke

Clone the repository and copy the collection into your agent's skill directory. Keep each package's instructions, references, scripts, metadata and assets together.

```bash
git clone https://github.com/LIghtJUNction/motion-skills.git
# Codex
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
cp -R motion-skills/skills/. "${CODEX_HOME:-$HOME/.codex}/skills/"
# Claude Code: use $HOME/.claude/skills as the destination.
```

**Invoke `$motion-skills` in Codex or `/motion-skills` in Claude Code, then describe the outcome.** The master is manual; after invocation it automatically discovers available children, selects a concept, and composes the relevant techniques. Other hosts can use an explicit request to use the `motion-skills` skill. Install the master and children in the same skills root; missing children are reported.

```text
$motion-skills Make a 30-second promotional video for this project.
Read the product first. Explain its specific value to a new user.
Choose an original concept, automatically combine suitable skills,
render an MP4, and inspect the result. Use 16:9.
```

```text
$motion-skills Use the supplied UI recording and paired performance logs.
Show the action and compare the measured result on a common clock.
Choose the narrative and transitions to fit this product.
Do not reuse our previous video's opening or scene order.
```

```text
$motion-skills list
```

You do not need to name every child. You can explicitly request a technique, such as `$cursor-led-ui-demo` or `$semantic-atlas-camera`, when its job is already clear. Supply available assets and proof; the director states practical assumptions for missing preferences and asks only when an input blocks production.

### How automatic composition works

The director starts with the audience's question and the product's mechanism, develops distinct creative directions, then chooses the strongest one. It maps each shot to a primary technique and only useful supports. Shared clocks, coordinate systems, camera ownership, focal identities and entry/exit states make the techniques work together.

A dependency-free helper checks declared asset readiness and installed packages:

```bash
node skills/motion-skills/scripts/list-skills.mjs
node skills/motion-skills/scripts/route-skills.mjs /absolute/brief.json
```

See the [brief and routing contract](skills/motion-skills/references/routing.md) and [composition rules](skills/motion-skills/references/composition.md). The model makes the creative decisions; the helper exposes missing inputs. It does not invent measurements, verify a declared asset, or generate a fixed storyboard.

### One plan from scene timing to final inspection

The director now connects editorial decisions to an executable [production plan](skills/motion-skills/references/production-plan.md). Scenes and sound share semantic events; text gets a continuous fully readable interval; the final video is checked against its intended output specifications. The [art-direction guide](skills/motion-skills/references/art-direction.md) keeps visual rules, subject-specific choices and rendered evidence together.

```bash
# Check the project's own timing, reading holds and event-linked sound cues.
npm run plan:check -- /absolute/project/plan.json

# Render an authored scene using the plan's size, frame rate and duration.
npm run render -- --scene /absolute/project/scene.mjs \
  --plan /absolute/project/plan.json --output dist/project.mp4

# Check actual streams and extract critical frames with labelled timestamps.
npm run inspect:delivery -- --video dist/project.mp4 \
  --plan /absolute/project/plan.json --out dist/inspection
```

The master package carries the compiler and inspector, so those commands also work directly from its `scripts/` directory after installation. FFmpeg and FFprobe perform the media checks. There are no new npm dependencies. The report separates technical results from visual, playback and sound-alignment review; unperformed reviews remain visible. The plan sets no compulsory shot count, camera move, musical arc or style.

Read the [research integration record](docs/research-integration.md) for the methods studied in Lemo-Opuscar and iart.ai Motion Skills, the exact source revisions and reuse boundaries.

### Each product gets its own film

The director rejects a concept that still works unchanged after swapping the product name. It changes the argument, visual metaphor, framing, pacing and transitions according to the product and available evidence. Existing work informs a repetition check. Palette changes and a different logo alone do not count as a new concept.

The reference SVGs explain motion relationships. Recompose them around the product. The original 36-second project film remains a standalone example, with its own scene code and storyboard.

## Make a Fable-style film

After installing or updating the collection, say **“做一个 fable 宣传片风格的视频”** or invoke **`$fable-promo`**. The skill preserves the requested cadence and continuity grammar, then designs the subjects, materials, narrative, copy and sound for the actual product. It never fills a fixed storyboard or substitutes names in an example.

The manual `$motion-skills` director also recognizes this named style and composes supporting techniques as needed. See [the original 20-second project film and reproduction guide](docs/fable-film.md). Hosts without implicit skill invocation can use `$fable-promo` explicitly.

## Create for the product


Every new film must break habitual patterns and make its design choices specific to the product:

- Establish what the product does for its audience and what visible action or evidence supports the central claim. Do not invent features, interface behavior, or performance figures.
- Compare genuinely different narrative and visual directions before writing scenes. Select the clearest one for this brief; avoid a standing menu or fixed shot sequence.
- Redesign the main subjects, relationships, composition, rhythm, transitions, and sound for that direction. Retain required brand identity and readable, restrained presentation.
- Use reference SVGs and helper defaults to understand mechanisms. Do not fill their slots, copy their composition, or rerun the demonstration and call it a new product film. Changing only names, logos, text, colors, or random seeds fails this requirement.
- Run the product-substitution check: hide branding and substitute an unrelated product. If the main scenes still work unchanged, rework their narrative and imagery. Compare available references and recent work, then review clarity before full export.

The collection allows custom scenes and using none of its visual effects. Random variation and extra effects do not establish originality. The [production workflow](skills/motion-skills/references/workflow.md) defines the review and rework requirements.


### Render a new scene

Create a module that exports `render(ctx, seconds, width, height)`, then render the new scene with an explicit duration:

```bash
cd motion-skills
npm ci
npm run render -- --scene /absolute/product-scene.mjs --duration 30 --output dist/product.mp4
```

The scene can use selected child modules or another renderer entirely. A custom scene requires `--duration` so it cannot silently inherit the demonstration's timing. Keep project-specific copy and output outside the reusable packages. Publish only when requested; `$github-video-embed` handles an existing film without rerendering it.

## Creative diversity regression

The regression suite uses three original geometric motion studies: shape assembly, contour flow and layered focus. It checks visible structure, composition, camera movement and relative rhythm. Color, typeface, wording and uniform speed changes do not count as structural differences.

```bash
npm run test:creativity
npm run check:creativity
```

Open `dist/creativity/report.html` for synchronized playback and a neutral-geometry view. `report.json` records each pair's actual measurements; the [creativity workflow](.github/workflows/creativity.yml) retains generated evidence as an artifact. These fixtures test the comparison code. Reviewing a newly directed film requires its own brief, complete playback and recorded visual judgment.

The [measurement policy and visual rubric](docs/creative-diversity.md) explain the checks, the separate human review and its limits. The [review form](tests/creativity/review-template.json) starts unscored, and any completed review is bound to the evaluated source. The existing `check:motion` geometry and determinism checks remain part of validation.

## Render the first demonstration

Requirements: Node.js 20 or newer, FFmpeg on `PATH`, and DejaVu Sans or a supplied TTF/OTF font. The renderer uses one pinned Node package, `@napi-rs/canvas`.

On Debian or Ubuntu, install `ffmpeg` and `fonts-dejavu-core`; on Arch Linux, install `ffmpeg` and `ttf-dejavu`. Font files remain outside the repository.

```bash
cd motion-skills
npm ci
npm run validate
npm run check:motion
node tools/soundtrack.mjs dist/soundtrack.wav
npm run render -- --audio dist/soundtrack.wav --output dist/motion-skills-promo.mp4
```

The default export is 1920 × 1080 at 60 fps, with a 36-second timeline. The release film uses the original synthesized score produced by `tools/soundtrack.mjs`; the renderer exports silent video when `--audio` is omitted. Animation state is calculated from time, so a still frame and the matching video frame share the same composition.

```bash
# Render a lighter preview.
npm run render -- --width 960 --height 540 --fps 30 --output dist/preview.mp4

# Export one frame at 12 seconds.
npm run render -- --poster 12 --output dist/poster.png

# Supply an optional audio track.
npm run render -- --audio path/to/audio.wav --output dist/film-with-audio.mp4

# Supply a TTF or OTF font, registered under the renderer's font alias.
npm run render -- --font path/to/font.ttf --output dist/custom-font.mp4

# Open the local preview.
npm run preview

# Regenerate the editable SVG reference templates.
npm run templates
```

The local preview is available at `http://127.0.0.1:4173`. `FONT_PATH` also selects a custom font for native rendering and motion checks. The film's own name and copy live in its presentation implementation, with shot timing in [promo/storyboard.json](promo/storyboard.json).

## Process a reference inbox

An asynchronous runner can turn new reference videos into new techniques or focused improvements to existing packages. The [reference pipeline](docs/reference-pipeline.md) supplies a local, resumable queue with content deduplication, run leases, extraction records and remote-save receipts. A source can be deleted only after its exact hash has a verified saved receipt, and only when the user authorized deletion.

For an Android source device, the [small frame probe](tools/android/README.md) extracts metadata and low-resolution previews through the system media decoder. Keep original media and private analysis outside Git. The queue is an execution helper; a configured AI runner performs the visual analysis and editorial extraction. It does not start a hidden model service.

## Repository layout

```text
skills/             Independent skill packages
catalog.json        Machine-readable skill list
studio/             Project film implementation
promo/              Film storyboard and shot timing
tools/              Rendering, preview, and validation commands
docs/               Production and extension notes
```

Each skill contains a concise `SKILL.md`, focused references, agent metadata, and neutral SVG templates. Add independent helpers when a reusable operation benefits from code. Add a new skill as a sibling directory and register it in `catalog.json`. Run `npm run catalog:sync` and `npm run validate` to refresh the manual entry point index. Existing skills remain independently usable.

## Design principles

- Keep the composition readable before adding motion.
- Express timing in seconds and geometry in scalable coordinates.
- Preserve identity and direction across continuous transformations.
- Give each visual event a clear arrival and a readable hold.
- Store editable templates and code in Git; distribute rendered media through releases.

See [production notes](docs/production.md) for implementation details, [release notes](docs/release-v0.1.0.md) for the first release, and [CONTRIBUTING.md](CONTRIBUTING.md) for the skill contract.

## License

Code, skill instructions, and authored vector templates are available under the [MIT License](LICENSE). External fonts and audio supplied during rendering retain their own licenses.
