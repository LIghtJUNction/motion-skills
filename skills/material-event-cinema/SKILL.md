---
name: material-event-cinema
description: Direct material transformations, tactile shell reveals and repeated material actions through preparation, deformation, release and aftermath with a stable visual anchor and coherent handoffs. Use for material studies or visible energy transfer when an evolving event carries the message. Author geometry, light, phase timing and material sound for the brief; distinguish continuous motion from intentional action cuts and avoid cosmetic reskins or unsupported physical claims.
---

# Material Event Cinema

Give one changing form enough time to become the film. Keep its cause, silhouette and residual motion readable while the material changes state.

## Choose the event

1. State what the transformation communicates about the subject. Choose a visible cause: tension, contact, release, accumulation or another supported interaction.
2. Choose footage, a cached simulation or an authored approximation. Keep scientific or performance claims tied to evidence; describe illustrative motion as an illustration.
3. Compare two distinct silhouettes and temporal structures. Change the cause, geometry, composition, light or sound argument when adapting to another product. A recolored burst fails this requirement.
4. Name a stable anchor and define preparation, critical change and aftermath. Choose phase lengths from the event; no particular material, palette, duration or ending is required.

Read [phase continuity](references/phase-continuity.md) when building the time map, detachment or soundtrack cues. For a removable layer or stock-to-part illustration, read [material removal](references/material-removal.md). Keep the finished part protected, derive the solid mask and fragment birth from the same removal field, and aggregate removal events into an editable material-sound passage.

For an opening shell that reveals the next focal form, read [shell reveal](references/shell-reveal.md). Build the exterior, cavity and cut rim, preserve the incoming form's identity, and choose continuous opening or an explicit action cut. Pair it with [repeated material actions](../motion-sound-design/references/repeated-material-actions.md) so preparation, release, residue and rest share the same events. Adapt the enclosure, action, material and pacing to the subject; a sphere or fixed cycle length is optional.

## Keep the event connected

Keep camera movement subordinate to the visible change. Separate the focal silhouette from its background, and use light to reveal thickness, folds or internal layers. Preserve thin highlights instead of hiding them behind bloom.

Give every surface sample and fragment a persistent identity. A fragment starts on its parent material and inherits its velocity. Declare any additional impulse. Remove its attached representation at the same instant; keep scale, orientation, color and texture coordinates continuous through the handoff.

Separate large body motion, middle fragments and fine residual detail. Derive detail from delivered pixels and keep the dominant shape legible. Preserve the aftermath unless the brief explicitly calls for an interrupted event.

Use one seconds-based clock for geometry, light, camera and event-owned sound. Retiming a filmed or cached event changes all its dependent cues. Inspect slowed footage for repeated frames, interpolation tears and unstable edges.

## Shape the sound

Give music and material effects separate tracks. Design an original or appropriately licensed score around the event's tension and release; choose timbre from the material argument. A continuous harmonic layer, sparse accents or deliberate silence can each work.

Record selected picture landmarks and musical phrase changes in the same cue sheet. Let music extend through an event or answer it afterward when that serves the direction. Avoid treating every detected audio onset as a mandatory cut.

Use motion-soundtrack for score construction and mix checks when available. Preserve room for voice when required, leave a purposeful tail and inspect the encoded audio. Report signal checks and actual listening separately.

When action sound carries a repeated passage, load motion-sound-design first. Give each material a distinct attack, body and decay, then measure the actual sound landmark before placing it. Preserve low-density intervals and keep original or licensed effects separately editable. Music and speech are optional.

## Use the helper

[event-timeline.mjs](scripts/event-timeline.mjs) samples user-defined phases and fragment trajectories at any timestamp. Supply a parent position and velocity in a consistent 2D coordinate system. It uses explicit fragment definitions and closed-form motion; it is an authoring helper, not a fluid solver.

```js
import { compileMaterialEvent, sampleMaterialEvent } from './scripts/event-timeline.mjs';

const event = compileMaterialEvent({
  id: 'fold-release',
  phases: [{ id: 'load', duration: 2 }, { id: 'open', duration: 1 }, { id: 'settle', duration: 3 }],
  fragments: [{ id: 'edge-a', u: 0.7, detach: { phase: 'open', progress: 0.3 }, lifetime: 3,
    acceleration: [0, 0.2], drag: 0.8 }],
});
const state = sampleMaterialEvent(event, 3.2, (u, t) => ({
  position: [u + 0.1 * t, 0.4], velocity: [0.1, 0],
}));
```

The repository scene `studio/material-event-study.mjs` demonstrates a tensioned ribbon and a radial shell with different staging, timing and fragment shapes. Adapt these decisions to the brief. From the repository root:

```bash
node --test skills/material-event-cinema/scripts/event-timeline.test.mjs
node tools/render.mjs --scene studio/material-event-study.mjs --duration 16 --fps 30 --output dist/material-event-study.mp4
```

Add `--audio path/to/original-score.wav` for the scored export. The visual scene supplies no soundtrack by itself. Use the [neutral vector study](assets/templates/reference.svg) to discuss silhouette and fragmentation before rendering.

## Material removal study

Use [material-removal.mjs](scripts/material-removal.mjs) when the event removes temporary stock while preserving a final part. It owns sample identity, removal time and 3D fragment trajectories; the renderer owns the corresponding surface or volume operation. Follow the reference's ownership rules at the exact release boundary.

The repository's `studio/material-process-study/` contains an original surface-removal and insertion study. Its picture and synthesized sound read the same event plan. This is an illustrative surface treatment, with an explicit final shape under a temporary shell; it does not simulate machining or establish a product's manufacturing process. Run `node studio/material-process-study/score.mjs dist/material-process-study`, then `node studio/material-process-study/render.mjs`. Keep rendered media outside Git and record listening separately from stream and cue checks.

## Compose and hand off

The repository's `studio/shell-reveal-study/` is an original finite study of three material releases. Picture and synthesized preparation, release and residue layers read its shared production plan. It demonstrates cue timing and shell construction; rendered evidence and listening approval are recorded separately. Follow `docs/shell-reveal-study.md` from the repository root to render and inspect it.

Pass subject and fragment IDs, representation type, coordinate units, phase boundaries, source-time map, attachment state, camera, light, cue sheet and evidence status. Keep the final state stable when another skill takes ownership. Combine an appearance skill without replacing the event clock or motion cause.

For reduced motion, use stable preparation, changed-state and aftermath views or a restrained transformation. Preserve the event order and subject identity.

## Acceptance

- Inspect preparation, maximum deformation, first detachment, peak dispersion and aftermath at delivery size.
- Check position and velocity at release, including any declared impulse. No duplicate body and fragment occupy the same material region after release.
- Scrub and render out of order; equal timestamps produce equal geometry and fragment IDs.
- Inspect silhouette, texture registration, thin highlights, contact shadows and slowed edges.
- Compare the two proposed directions and justify the chosen subject, staging and score. Reject a cosmetic reskin.
- Check audio duration, fades, clipping and picture cues; separately record whether the exported film was watched and heard.
