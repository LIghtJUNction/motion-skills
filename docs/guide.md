# Motion Skills — the collection guide

[Return to the animated exhibition](../README.md) · [中文使用说明](guide.zh-CN.md)

Motion Skills helps an agent turn a product brief into a film with its own narrative, imagery and rhythm. Invoke the director, describe the audience and the idea to communicate, and let it choose suitable techniques. The exhibition demonstrates the collection through original geometric studies; its illustrated interfaces and mathematical models do not claim measured product results.

## Install the director

Install the manual entry point first:

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

Choose the intended agent when the installer asks. Omit `--global` for a project installation. Check and update an existing installation with:

```bash
npx skills check
npx skills update motion-skills
```

The director contains the offline technique library inside its own package. One registered global skill can discover, select and combine those references without installing every technique as a separate global entry. The bundled scripts, templates and references stay together when the package is updated. Read the [installation contract](../skills/motion-skills/references/installation.md) for discovery and integrity checks.

Standalone technique packages remain available for users who deliberately want a direct child invocation. The [Skills CLI reference](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) covers agent selection and installation options.

[Audio installation check and runnable entry](audio-entry.md) documents the verified package install, audio smoke test and conditional speech synthesis entry.

## Give it a real brief

In Codex, use `$motion-skills`; in Claude Code, use `/motion-skills`. Other hosts can use an explicit instruction to use the `motion-skills` director.

```text
$motion-skills Make a 30-second film for this repository.
Read what the product actually does and who it helps.
Develop an original visual idea, choose suitable skills,
render the film, and inspect it at the intended viewing size.
Use 16:9. Make the product mechanism visible.
```

```text
$motion-skills list
```

You can supply recordings, brand assets, verified data, a target audience, duration, aspect ratio and a destination. The director states practical assumptions and asks only when a missing input blocks production. You do not need to name every technique. An explicit style request can preserve a style's rhythm while the subject, story and imagery are designed for your product.

The director compares distinct concepts before producing scenes. Renaming a demonstration, recoloring it, changing a random seed or repeating its shot order does not make a new product film. Read the [originality rules](../skills/motion-skills/references/originality.md), [routing contract](../skills/motion-skills/references/routing.md) and [composition rules](../skills/motion-skills/references/composition.md).

## Improve a production passage

Use the [production playbook](production-playbook.md) for action sound, compositing, natural Mandarin, asset/subtitle checks and case-led directing. It includes portable English/Chinese navigation and original runnable diagnostics, with no additional registered skill or mandatory software.

## Explore the collection

To transform existing footage, ask the director to use [Adaptive Video Art](../skills/adaptive-video-art/SKILL.md). It inspects the subject, movement, texture and useful moments, compares different creative methods, writes a local processing recipe and curates the encoded result. Its portable inspector and streaming renderer supply no default artistic effect. See the [two reproducible studies](../studio/video-art-studies/README.md) for distinct source-driven algorithms and their stated review coverage.

Open the [bilingual style atlas](style-atlas.md) for sixteen additional directions in materials, graphics, space and character performance. The animated exhibition is a curated entrance; the atlas explains the mechanisms behind these additional studies.

The [machine-readable catalog](../catalog.json) is the complete, current index. The exhibition is a curated path through these mechanisms:

| What you want to communicate | Technique |
| --- | --- |
| An artwork designed from the actual features of an ordinary video | [Adaptive Video Art](../skills/adaptive-video-art/SKILL.md) |
| A recognizable volume assembled from stable points | [Cinematic Point Cloud](../skills/cinematic-point-cloud/SKILL.md) |
| Depth, hierarchy and relationships between layers | [Spatial Interface Motion](../skills/spatial-interface-motion/SKILL.md) |
| Readable wording with deliberate arrivals and local changes | [Soft Type Reveals](../skills/soft-type-reveals/SKILL.md) |
| Direction and movement through a spatial field | [Field Flow Overlay](../skills/field-flow-overlay/SKILL.md) |
| Context and focus in a stable map | [Semantic Atlas Camera](../skills/semantic-atlas-camera/SKILL.md) |
| A coherent identity across different colors and compositions | [Palette-led Montage](../skills/palette-led-montage/SKILL.md) |
| An original invariant across contrasting media and changing cadence | [Fable Promo](../skills/fable-promo/SKILL.md) |
| Hidden content revealed through meaningful openings | [Layered Mask Reveal](../skills/layered-mask-reveal/SKILL.md) |
| A silhouette that survives a black/white boundary | [Figure-ground Inversion](../skills/figure-ground-inversion/SKILL.md) |
| A visible user action and its result | [Cursor-led UI Demo](../skills/cursor-led-ui-demo/SKILL.md) |
| Bounded feedback around an action | [Reactive Icon Field](../skills/reactive-icon-field/SKILL.md) |
| How an operation produces an output history | [Causal Scan Trace](../skills/causal-scan-trace/SKILL.md) |
| An annotation that stays attached to a moving feature | [Subject Registered Overlays](../skills/subject-registered-overlays/SKILL.md) |
| Outcomes compared on an honest shared scale | [Synchronized Comparison](../skills/synchronized-comparison/SKILL.md) |
| An authored halftone backdrop gives attention to a crisp foreground | [Halftone Focus Stage](../skills/halftone-focus-stage/SKILL.md) |
| An ordered choice resolves and the selected object continues into the next action | [Selection Reel Handoff](../skills/selection-reel-handoff/SKILL.md) |
| A registered fragment moves from its context into a readable detail view | [Context Detail Handoff](../skills/context-detail-handoff/SKILL.md) |
| Spoken meaning, action-linked sound, music and deliberate quiet | [Motion Sound Design](../skills/motion-sound-design/SKILL.md) |
| Author a new technique and prepare it for human review | [Create Motion Skill](../skills/create-motion-skill/SKILL.md) |
| Release-hosted, full-width README animation | [GitHub GIF Gallery](../skills/github-video-embed/SKILL.md) |

The delivery package retains the invocation `$github-video-embed`; its workflow now publishes GIFs to Releases and embeds full-width images. A finished film can supply a short GIF excerpt. README publication uses GIFs.

## Study material actions and sound

For tactile reveals, combine [Material Event Cinema](../skills/material-event-cinema/SKILL.md) with [Motion Sound Design](../skills/motion-sound-design/SKILL.md). The [material release study](shell-reveal-study.md) shares a single event clock between hollow-shell geometry and editable preparation, release and residue sounds. It explains how to vary material envelopes, retain quiet intervals and review an actual audio-capable export.

## Compare one mathematical input

Use `科学小多图`, `参数联动`, or `parameter-linked panels` to request the expanded [Synchronized Comparison method](../skills/synchronized-comparison/references/parameter-linked-panels.md). State the equations and the question to explain; the director uses one computed input for every formula, geometric object and readout. Nonfocused panels keep moving on the same clock.

```text
$motion-skills Explain how these three operators respond to the same input.
Use parameter-linked panels with fixed views and readable formulas.
Define the model, keep the scales equal, and inspect the geometric invariants.
```

Choose the number of views, source objects and attention order for the subject. The method does not prescribe a particular grid or theme. It is already bundled with the single director installation.

## Motion with original sound

The [archived scored studies](motion-studies.md) preserve technical examples of continuous input, item identity and material-event timing. The user rejected this collection's visual presentation; it is excluded from the showcase. Consult the [review](motion-studies-critique.zh-CN.md) before reusing its layouts. The [Motion Soundtrack skill](../skills/motion-soundtrack/SKILL.md) composes new music and effects from the shared event timeline and exports editable stems. It supplies no default melody or repeating arrangement.

## Direct and check motion through time

Use [measurable direction](../skills/motion-skills/references/measurable-direction.md) to set framing, contact, focus and motion targets for the actual subject. It covers arbitrary frame seeks, deterministic simulation caches and one event schedule for picture and sound. [Elastic Character Performance](../skills/elastic-character-performance/references/closed-form-motion.md) includes an analytical spring sampler that retains initial momentum and can evaluate any timestamp independently.

The [temporal review tool](../skills/motion-skills/references/temporal-review.md) measures native encoded frames across the whole image and chosen regions. Its reports locate low-change intervals for inspection, including cases where a moving background conceals a frozen subject. Planned stillness remains valid, and continuous loops have different acceptance criteria from deliberate cut loops. Numeric reports complement actual playback and listening.

Both methods ship inside the director installation. In a repository checkout, run `npm run check:temporal` to verify the helpers with synthetic media and analytical motion cases.

## Produce a new scene

For the included Canvas renderer, use Node.js 20 or newer, FFmpeg and DejaVu Sans. The Canvas renderer uses the pinned `@napi-rs/canvas` dependency; the repository also pins Three.js and p5 for other scene workflows. Render sources and authored SVGs stay in Git; finished media lives in Releases.

```bash
git clone https://github.com/LIghtJUNction/motion-skills.git
cd motion-skills
npm ci
npm run validate
```

Author a scene that exports `render(ctx, seconds, width, height)` and give it an explicit duration:

```bash
npm run render -- --scene /absolute/product-scene.mjs --duration 30 --output dist/product.mp4
```

The default scene reproduces the repository's first demonstration. New commissions need their own scene code. For production details, see the [renderer guide](production.md) and [creative diversity checks](creative-diversity.md). The [release archive](https://github.com/LIghtJUNction/motion-skills/releases) retains earlier films for download.

## Give the film its sound

Use the same director for narration and sound design:

```text
$motion-skills Add sound to this edited film.
Keep its picture edit. Decide where speech helps and where action sounds or quiet suffice.
Align word stresses and sound attacks with the actual actions,
preserve separate stems, and inspect the final encoded mix.
```

The [audio skill](../skills/motion-sound-design/SKILL.md) covers spoken scripts, pronunciation, voice direction, action-linked effects, music editing, silence and listening review. The structured router uses `score-existing` for an inspected film, or `voiceover` / `sound-design` goals alongside visual goals during production. It ships inside the director's offline resources.

The [audio helper](../skills/motion-sound-design/references/audio-plan.md) places local clips from the shared production events, handles an audible landmark inside a clip, renders explicit gains and fades, and measures encoded audio. It requires Python 3, FFmpeg and FFprobe; no speech service or new Python package is required. It does not generate a voice or decide whether a mix sounds good. Keep actual recordings and final films outside Git. A README GIF is a silent preview; link to the full film for sound.

For a soundtrack reference or a continuous shot, use the [reference-analysis method](../skills/motion-sound-design/references/reference-analysis.md) and its [local section report](../skills/motion-sound-design/references/reference-audio.md). The report separates measured level, spectral and stereo development. Use those relationships to choose the new film's arrangement and automation; confirm instruments, musical pulse and listening quality through actual audition. The analysis uses the same local Python and FFmpeg tools, with no service account.

## Build or publish an animated README

The [exhibition production guide](gallery.md) explains the scene sources, GIF encoding, page generation and release checks. The [GitHub GIF Gallery skill](../skills/github-video-embed/SKILL.md) applies that delivery workflow to another project.

Each exhibition image is one real link. The title and instruction are drawn into the animation; the HTML anchor carries the destination. Alternative text describes the information and action, and this text guide preserves copyable commands and an accessible reading route. GIFs do not provide per-element buttons or a page-level pause control on GitHub.

## Extend the collection

Read [CONTRIBUTING.md](../CONTRIBUTING.md) for the package contract. A new technique belongs in `skills/`, with a concise `SKILL.md`, focused references, agent metadata, and neutral SVG studies. Register it in `catalog.json`, refresh the director's catalog, and validate it:

```bash
npm run catalog:sync
npm run validate
```

The [reference pipeline](reference-pipeline.md) supports resumable processing of a reference inbox. The [Android probe](../tools/android/README.md) extracts lightweight previews on an authorized device. Private footage and analysis stay outside Git.

Code, skill instructions and original vector studies use the [MIT license](../LICENSE). External media and fonts retain their own licenses.
