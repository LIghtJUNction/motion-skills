# Give repeated actions distinct material voices

Use this method when a film repeats a recognizable action such as opening, peeling, snapping, compressing or exposing another layer. Keep the action readable while the sound changes with its material, force, scale or dramatic role. For shell construction and focal continuity, use [shell reveal](../../material-event-cinema/references/shell-reveal.md).

## Choose the sonic argument

Describe what each repetition adds. One may establish a brittle break, another may expose a resonant cavity, and another may release a damped flexible surface. Write these as authored interpretations until recordings or a reviewed simulation support a physical claim. The material name alone does not determine a correct sound.

Choose a foreground and give it space. Action sound can carry an entire passage without a music bed or narration. Add music when its phrasing develops the film; keep it continuous through ordinary repetitions. Do not use a loud impact on every cut or restart a music phrase merely because the material changes.

## Separate four editable roles

| Role | Function | Useful controls |
| --- | --- | --- |
| Preparation | Suggest motion, tension, sliding or anticipation | Start before the release; bound density and gain; allow silence |
| Release | Make one decisive change legible | Audible anchor, attack shape, short body, relative foreground level |
| Residue | Explain material response after release | Resonant modes, irregular grains, damping, spatial decay |
| Rest | Give the new state and the next action room | Which layers withdraw, interval, preserved tails |

Keep these roles separately editable even when they eventually share an effects stem. One event can own several layers, but only one should dominate its release. A residue layer should not create an unintended second impact that competes with the first.

## Change the envelope, not only the pitch

An envelope describes the onset, body and fade of a sound. Start from the action and test several source treatments. These are design options for new work, not a reconstruction of a reference recording.

| Intended response | A starting design | A useful variation | Failure to remove |
| --- | --- | --- | --- |
| Brittle or ceramic-like | Brief high-band onset with sparse irregular fragments and a short, uneven decay | Vary fragment timing and resonance while preserving the release anchor | Constant white noise or identical digital clicks |
| Resonant metal-like | Defined contact with a small set of inharmonic decaying modes | Vary mode balance, damping and cavity character | A generic sub-heavy cinematic hit that obscures the material |
| Flexible or rubber-like | Rounded pressure release, short friction and strongly damped body | Vary attack curvature and the relation between deformation and noise | A sharp metallic strike unrelated to the visible deformation |
| Fibrous or paper-like | A small tear/crease accent within a changing granular texture | Vary grain density with separation speed | One uninterrupted hiss with no relation to movement |

Record original source material, use licensed assets or synthesize an interpretation. Keep source provenance in the production project. Reuse a source only when its changed timing, envelope or role serves the repeated action. Do not extract a reference's soundtrack into the reusable package.

## Align the audible landmark

Bind each release to the shared picture event ID. Measure the selected audible landmark in the trimmed or generated clip; a file may begin with preparation or a slow attack. Resolve `clip_start = event.at + offset - asset_anchor` through [the audio-plan contract](audio-plan.md). Define whether `asset_anchor` is a physical onset, a measured envelope maximum or a heard landmark, with its resolution.

For a synthetic release, locate the actual generated peak or chosen energy landmark before scheduling it. Store its sample position and intentional lead or delay. A rounded sound may need an earlier start so its main pressure peak meets the visual release. Do not label an arbitrary oscillator start as a completed listening alignment.

For continuous friction or strain, follow the changing action signal; for a release, trigger once at the state change. Retiming the picture must move the associated preparation, release and tail from the same event. Avoid a separate handwritten list of audio timestamps.

Render a motion-dependent envelope into the editable source with a synthesizer or audio editor before placing it through the audio-plan helper. That helper provides trimming, fixed gain, linear edge fades and scheduling; it does not read deformation signals or produce arbitrary gain automation. After changing an action's duration or speed curve, regenerate or re-edit the affected source, measure its retained anchor again, and then compile the placement. Moving an unchanged action in time only moves its associated cues.

## Preserve contrast and rest

Design the release, tail and rest together. Reduce the preparation when it masks the main event; shorten or soften a residue that consumes the entire next hold. Keep the material's identity audible at a modest level before increasing loudness.

Measure local windows around each action, not only whole-film LUFS. Record the analysis window, reference level and threshold when reporting a low-energy interval. Distinguish exact digital silence from low energy. A quiet interval may contain useful room decay; do not gate it solely to obtain zeros.

Compare repetition-to-repetition attack duration, energy concentration, decay shape and spectral balance. Use these measurements to find collisions or unintended sameness. They do not identify instruments, prove a material sounds believable or establish that one variation is artistically better. Audition level-matched examples before choosing a palette.

Choose output loudness and true-peak headroom for the actual destination. A reference's measured level is evidence about that file, not a mastering prescription. Check the delivery encode after any normalization or limiting; preserve meaningful transient-to-rest contrast.

## Handle looping audio deliberately

For a looping film, choose whether a tail ends before the boundary or continues into the next iteration. Render pre-roll and at least two cycles to inspect wraparound. When carrying a tail over, mix the previous cycle's residue into the new cycle once; do not double the first attack or reset noise and oscillator phase with a discontinuity.

Use a crossfade only when it preserves the intended rhythm and attack. A fade can remove a click while smearing a release. Inspect both boundary samples and the complete seam by listening. A finite film needs a complete final tail rather than loop processing.

## Review the actual export

Inspect encoded audio presence, duration, peak/loudness values, cue timing and the declared quiet intervals. Listen to the complete passage, each release, low-volume playback and a mono fold-down. Check for harshness, masking, repetitive fatigue, spatial collapse and clipped tails. Use [listening review](listening-review.md) to retain separate performed and not-reviewed states.

Deliver an audio-capable preview for a sound study. A GIF can show the geometry and a waveform can show timing, but the review needs the actual soundtrack. Label a synthesized timing study accurately and retain human listening or taste approval as pending until performed.
