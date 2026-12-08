# Narrated navigation

Use camera movement to locate the relationship named by the narration. Construct the scene from the subject's actual spatial, causal, or conceptual structure. Choose a map only when geography matters; use a mechanism, state space, or relation diagram otherwise.

## Separate coordinate systems

- Place subjects, paths, mechanism parts, and persistent anchors in a shared world layer.
- Keep the current claim and complete captions in a screen layer that does not inherit camera transforms.
- Anchor object labels to world objects, but reproject and size the labels for readable screen output.
- Reserve independent safe areas for claim cards, object labels, emphasis, and full captions.
- Resolve collisions when the camera changes scale; move labels with leaders rather than covering the mechanism.

## Define each narrated move

Record the incoming anchor, target, relationship, narration cue, camera destination, evidence reveal, and final reading hold. Identify what must remain visible for the viewer to understand the move. Use the actual final narration audio to place cue times.

| Narration need | Camera action | Continuity requirement |
| --- | --- | --- |
| Introduce a subject | Frame the subject and its immediate context. | Establish one recognizable anchor. |
| Explain a connection | Widen or travel to include both endpoints. | Retain the origin or a visible linking path. |
| Inspect a mechanism | Approach the relevant part or open a section. | Preserve orientation and identify the selected part. |
| Compare states | Use matched framing or a synchronized split view. | Keep scale and conditions explicit. |
| Summarize a result | Return to a useful context view. | Preserve the evidence needed for the conclusion. |

Choose only moves required by the explanation. Avoid traversing a large scene merely to create motion.

## Settle before proof

1. Introduce the destination through the narration or a clear visual anchor.
2. Move the camera while suppressing competing entrances and detailed reading tasks.
3. Stop at the intended framing and allow the viewer to orient.
4. Reveal or change the evidence when its narration cue arrives.
5. Emphasize one relevant relation and hold the completed view.

If the voice reaches the evidence before the camera settles, revise the move, shorten the travel, or edit the pause. Do not accelerate spoken content to accommodate ornamental motion. Allow deliberate continuous movement only when that movement is itself the mechanism being explained; keep essential reading stable.

## Keep text and quantities stable

Use the screen claim card to name the current idea, object labels to identify its parts, and emphasis to point at one fact. Supply a corrected full-caption SRT/VTT track independently of these selective labels.

Keep numbers and their units, signs, denominators, and uncertainty together. Preserve a legible complete expression through zoom, translation, and cropping. Start its reading hold only after assembly and camera movement finish and the whole expression is visible. Treat exact geometry as meaningful only when the model and projection support it.

## Preserve evidence status

Attach measured, simulated, schematic, or inferred status to the corresponding evidence in the audience's language. Keep the status legible as framing changes. Show scale changes and relevant model assumptions when they alter interpretation. Identify invented archive props as illustrations and never use them as factual anchors.

Treat archival paper styling as optional. Implement navigation with a camera transform or equivalent scene graph; keep this a practical implementation choice, not a claim about unknown source software.

## Verify the path

Scrub every cue and inspect the first stable frame after each move. Check that the target is identifiable, both endpoints are present when a relationship requires them, labels remain attached to the correct objects, and complete captions stay readable. Then watch at normal speed and at the intended mobile size. Remove any move that interrupts comprehension without revealing useful structure.
