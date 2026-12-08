# Motion Skills

Motion design skills for films shaped by each product's purpose, behavior, and audience. Reuse technical principles while designing the narrative, imagery, composition, and pacing for every new brief. Direct template reuse and cosmetic reskins are prohibited.

[中文](README.zh-CN.md) · [Watch / download the film](https://github.com/LIghtJUNction/motion-skills/releases/latest) · [Add a skill](CONTRIBUTING.md)

https://github.com/user-attachments/assets/adb30190-b0c1-4f99-9421-ee3ded08f22a

[Download the full-resolution MP4](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.3.0/motion-skills-fable.mp4)

**20 seconds · 1080p · 50 fps · original stereo score.** *The Creative Thread* demonstrates the new Fable Promo skill together with six existing motion techniques. One original gesture connects paper, metal, glass, construction lines, typography, points and spatial feedback. Read the [storyboard](promo/fable-storyboard.json), [scene implementation](studio/fable-film.mjs) and [reproduction guide](docs/fable-film.md).

[First demonstration film (36 seconds)](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.1.0/motion-skills-promo.mp4) remains available.

## Three product previews

Independent creative regression studies for SSMCP, ztty and LMM API. The same palette and typeface reveal distinct permission boundaries, terminal interactions, and model routing with usage records.

[![SSMCP, ztty and LMM API contact sheet](docs/creativity/contact-sheet.svg)](docs/creativity/contact-sheet.svg)

[Full contact sheet](docs/creativity/contact-sheet.svg) · [Download synchronized playback report](https://github.com/LIghtJUNction/motion-skills/actions/runs/47965051269/artifacts/16125208609) (extract and open `report.html`) · [Detection and scoring results](#creative-diversity-regression)

These are renderable regression studies, not product recordings or three standalone MP4s. If the mobile app shows the promotional film attachment as a link instead of a player, [open the video in your browser](https://github.com/user-attachments/assets/adb30190-b0c1-4f99-9421-ee3ded08f22a).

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
| [Reactive Icon Field](skills/reactive-icon-field/SKILL.md) | Verified event feedback, bounded material response and auxiliary views driven by shared state |
| [Cinematic Point Cloud](skills/cinematic-point-cloud/SKILL.md) | Coherent product geometry with optional raster materials and independent visibility passes |
| [Spatial Interface Motion](skills/spatial-interface-motion/SKILL.md) | Meaningful interface layers, hierarchy and perspective |
| [Soft Type Reveals](skills/soft-type-reveals/SKILL.md) | Readable text arrivals, local semantic replacements and sentence continuity across cuts |
| [Palette-led Montage](skills/palette-led-montage/SKILL.md) | Meaningful media views connected by palette, framing and deliberate cuts |
| [Layered Mask Reveal](skills/layered-mask-reveal/SKILL.md) | Meaningful hidden content exposed through stable openings or a coherent moving cover |
| [Subject Registered Overlays](skills/subject-registered-overlays/SKILL.md) | Feature callouts and masks that remain attached to a moving subject |
| [GitHub Video Embed](skills/github-video-embed/SKILL.md) | Authorized native README video playback and verified delivery |

The collection contains **15 packages: one director, thirteen visual techniques, and one delivery workflow**. Each visual technique has original neutral vector studies. Deterministic operations include independent JavaScript helpers where useful; editorial and tracking methods retain explicit operating and review rules. Layered Mask Reveal adds reusable coverage and coordinate calculations. Use any package independently.

| Interaction | Comparison | Process |
| --- | --- | --- |
| ![Neutral interaction study](skills/cursor-led-ui-demo/assets/templates/reference.svg) | ![Neutral shared-clock study](skills/synchronized-comparison/assets/templates/reference.svg) | ![Neutral process study](skills/causal-scan-trace/assets/templates/reference.svg) |

| Field | Map | Feedback |
| --- | --- | --- |
| ![Neutral field study](skills/field-flow-overlay/assets/templates/reference.svg) | ![Neutral map study](skills/semantic-atlas-camera/assets/templates/reference.svg) | ![Neutral feedback study](skills/reactive-icon-field/assets/templates/reference.svg) |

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

SSMCP, ztty and LMM API have independent, renderable regression studies. All three use the **same monochrome palette and font**. The detector compares their story annotations, rendered composition, shape structure, camera transforms and relative rhythm, alongside the existing `check:motion` geometry and determinism checks.

[View the three product contact sheet](#three-product-previews)

| Product | Mechanism that determines the scenes |
| --- | --- |
| SSMCP | Private resource boundary → explicit authorization → permitted route → inspectable result |
| ztty | Input → character cell → output rows → scrolling and reading → next input |
| LMM API | Request → route choice → unavailable branch → selected route → result and usage trail |

These are illustrative detector fixtures, not recordings, performance measurements or storyboards to reuse in commissions. The [three briefs](tests/creativity/briefs) specify product facts and communication goals without prescribing those scenes.

```bash
npm run test:creativity
npm run check:creativity

# Evaluate a fresh set and apply its completed visual review.
node tools/check-creativity.mjs --candidates /absolute/candidates --output dist/creativity
node tools/check-creativity.mjs --candidates /absolute/candidates --review /absolute/review.json
```

Open `dist/creativity/report.html` for synchronized playback, timeline scrubbing and a neutral-geometry view. `report.json` records all three pair comparisons; vector contact sheets support composition review. The [dedicated CI job](.github/workflows/creativity.yml) retains this evidence as an artifact.

**Baseline structural distances** (0 = same; larger = more different):

| Pair | Narrative¹ | Composition | Visual language | Camera | Rhythm | Structure |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| SSMCP / ztty | 0.600 | 0.445 | 0.386 | 0.013 | 0.574 | Pass |
| SSMCP / LMM API | 0.667 | 0.458 | 0.347 | 0.020 | 0.505 | Pass |
| ztty / LMM API | 0.500 | 0.518 | 0.367 | 0.014 | 0.482 | Pass |

¹ Narrative distance compares declared editorial beats and supplies no automatic passing vote. Every pair must differ materially in **three of the four measured dimensions**, including composition or shape structure. The studies deliberately share a mostly fixed camera. Shot reuse covering at least 65% of both timelines fails even after reordering. Palette, font, copy, product names, uniform speed changes, slight jitter and a new opening do not rescue a reused film; regression controls exercise those cases and combined decorative-noise/relabeling attempts.

The [visual rubric and measurement policy](docs/creative-diversity.md) define a separate 0–4 score for each dimension. Each pair needs at least 15/20, narrative at least 3, and two other dimensions at least 3, with timestamps and reasons. Accuracy, readability and product fit are independent gates. The [review form](tests/creativity/review-template.json) starts unscored; missing review stays **pending**. A completed review is bound to the evaluated sources, renderer, policy and skills so a later edit invalidates it.

The fixed suite tests the detector. For a change to the director's creative behavior, generate new candidates from the three briefs, run the same comparison and complete a fresh visual review. Structural distances are engineering indicators; the full review evaluates whether the differences communicate the products.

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
