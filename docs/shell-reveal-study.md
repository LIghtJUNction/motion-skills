# Material releases: picture and sound on one clock

This original 9.6-second study opens three hollow shells while the next material stays at the same focal position. Its purpose is to demonstrate visible thickness, a coherent handoff and three different sound envelopes. The sounds are newly synthesized interpretations of porcelain, copper and rubber; they are not captured recordings or a physical material simulation.

The camera stays fixed so the opening direction, cavity, surface response and sound carry the changes. The film ends with a settled inner form and complete audio decay. It is a finite study, with no claim of seamless looping.

## Read the reusable methods

- [Shell reveal](../skills/material-event-cinema/references/shell-reveal.md): preparation, exterior/inner-wall/rim construction, complementary halves and incoming-form ownership.
- [Repeated material actions](../skills/motion-sound-design/references/repeated-material-actions.md): preparation, a foreground release, material residue and rest.
- [Audio reference analysis](../skills/motion-sound-design/references/reference-analysis.md): shared presentation time, local evidence and the distinction between measured landmarks and heard attacks.
- [Motion Skills](../skills/motion-skills/SKILL.md): select and combine these methods through the existing director.

## Inspect the shared event plan

[`plan.json`](../studio/shell-reveal-study/plan.json) is the timing authority for both picture and sound. Each cycle refers to an event ID and supplies relative preparation, clearance and settling durations. Retiming the event moves its geometry and audio layers together.

| Release event | Time | Visual material | Authored sound response |
| --- | --- | --- | --- |
| `shell-release-1` | 1.20 s | A smooth porcelain-like shell exposes copper | Fine seam friction, a short bright release and brief damped resonance |
| `shell-release-2` | 3.80 s | A reflective copper shell exposes rubber | Restrained friction, a focused short strike and inharmonic resonances |
| `shell-release-3` | 6.80 s | A compliant matte shell exposes the final form | Rounded strain, a broader pressure release and short filtered residue |

These values belong to this authored study. The reusable method does not prescribe this material order, number of repetitions, sphere geometry or timing.

## Render the audible study

Use the repository's existing Three.js and Playwright dependencies, a working Chromium installation, and FFmpeg/FFprobe. Install the declared Node dependencies with the project's normal setup. Run from the repository root:

```bash
node studio/shell-reveal-study/score.mjs dist/shell-reveal-study
node studio/shell-reveal-study/render.mjs
```

The renderer writes `dist/shell-reveal-study/shell-reveal-study.mp4` with the original audio mix. When using an existing browser outside Playwright's installation, set `CHROMIUM_PATH` to its executable. `MOTION_THREE_ROOT` can point to an already installed Three.js package; the default is the repository's `node_modules/three`. No media or dependencies are downloaded by the renderer.

The score also writes independent preparation, release and material-tail WAVs, a mix WAV, generated release source files, and a JSON measurement report in the ignored output directory. Keep these editable layers during listening review. Generated media stays outside Git.

Inspect selected states or check arbitrary-time rendering with a repeated timestamp:

```bash
node studio/shell-reveal-study/render.mjs --stills 0.4,1.36,3.99,7.08,9.3,1.36
```

The still renderer fails if the repeated timestamp produces different bytes. This checks deterministic rendering in that environment; inspect the actual frames for material, cavity and handoff quality.

## Understand the audio anchor

[`sound-design.json`](../studio/shell-reveal-study/sound-design.json) specifies each material's attack, decay, resonance modes and gains. [`score.mjs`](../studio/shell-reveal-study/score.mjs) renders a source release first, finds the center of its strongest 2 ms RMS window, and places that measured point on the shared event sample. A rounded attack therefore starts earlier than its release event.

This landmark is a defined signal proxy. A listening review may select a different perceived attack or intentional offset; keep that distinction explicit. The generated report records source anchor samples, placement, alignment error, layer measurements and quiet intervals. Its PCM peak and RMS values are separate from encoded LUFS and true-peak measurements.

Inspect the encoded delivery, including the complete final tail:

```bash
python3 skills/motion-sound-design/scripts/audio-plan.py inspect \
  --media dist/shell-reveal-study/shell-reveal-study.mp4
node skills/motion-skills/scripts/inspect-delivery.mjs \
  --video dist/shell-reveal-study/shell-reveal-study.mp4 \
  --plan studio/shell-reveal-study/plan.json \
  --out dist/shell-reveal-study/inspection
```

## Review status and reuse

The [review record](../studio/shell-reveal-study/review.json) states which measurements and frame inspections were performed. Full-speed playback, listening and human taste acceptance remain separate scopes. A successful encode or exact numeric cue alignment does not supply those judgments.

Use this study to discuss a material response and a timing mechanism. For a product film, choose an enclosure and opening action that explain that product, then author its geometry, sound sources and progression. Keep music or narration only when it contributes to the message. Review on the intended headphones or speakers and in mono before accepting the final mix.
