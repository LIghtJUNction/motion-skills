---
name: spatial-interface-motion
description: Design spatial interface motion and editable material scenes when depth clarifies a real relationship or state change. Use for interface hierarchy, text seen through glass, printing attached to curved or folded surfaces, moving lamps and adaptive cast shadows. Derive geometry, content, camera and timing from inspected product evidence or an explicit scene model; omit depth when a flat view communicates better.
---

# Spatial Interface Motion

Use spatial relationships to explain the supplied content. Choose perspective, overlap and movement when they clarify hierarchy, surface attachment or a scene's response to an edit. Keep essential interfaces and edited content readable.

## Product-specific design — required

Apply these rules even when this skill is invoked directly, without the collection's entry point.

1. Identify the audience, the actual user task, the relevant interface objects, and the observable result. Verify behavior against supplied product material. Distinguish actual functionality from illustrative abstractions; do not invent screens, connections or metrics and present them as product evidence.
2. Explain what depth represents in this product. Use spatial motion for meaningful grouping, hierarchy, dependency or state change. If it merely makes generic cards look cinematic, omit it; use a readable flat presentation or another representation instead. For an abstract study, define the spatial question without claiming to demonstrate a product.
3. Consider materially different narrative and spatial arrangements before selecting one. Compare the story emphasis, relationships, framing and rhythm, not only panel colors or tilt angles. Record why the chosen direction fits the brief and why an alternative is weaker.
4. Build panels or physical surfaces from relevant product content and derive their geometry, ordering and movement from that content. For a material scene, identify the editable source and its light, shadow or surface dependencies. Do not force every interface into a curved card corridor or a three-layer assembly.
5. Compare the plan with the bundled examples and any accessible recent work. State concrete differences in narrative, subjects, composition and pacing; disclose when historical work is unavailable. For reference-led work, remove names and asset identities from the storyboards and check whether the action roles, turning points and ending still map one-to-one. Rebuild that scene logic when only a similar method or style was requested. A new logo, palette, card count or random layout alone does not constitute a new design.

Do not fill template slots and retain the same camera tour or assembly sequence. Do not manufacture variety with arbitrary perspective, random cuts or additional effects. Every major motion must help the viewer understand a relationship, action or result. Respect brand constraints and readability while redesigning the composition for the actual product.

## Workflow

1. Complete the product-specific design above, then establish canvas size, content density, camera path, and reading intervals. Express screen geometry relative to canvas height and animation in seconds; declare scene units separately for physical geometry.
2. Choose the arrangement that expresses the verified relationships. Curved fields and separated stacks are optional techniques, not an exhaustive menu or a required sequence.
3. Build each relevant plane from content, fill, edge treatment and any shadow needed for legibility. Avoid invented interface detail used solely to fill the frame.
4. Assign positions and rotations with one coherent transform convention per arrangement. Use perspective for a curved field or an affine 2.5D transform for parallel tilted planes.
5. Design arrival, interaction, spatial movement and reading time around the selected story. Consult [references/motion.md](references/motion.md) for implementation principles; do not apply every listed motion to every film.
6. Check occlusion and legibility with [references/layout.md](references/layout.md), then inspect the complete exported sequence.

Before extending production, render a representative whole frame and the hardest continuous passage with the intended content at delivery size. Check that framing makes the current action or relationship focal and that depth, edges, shadows and surface treatment meet the visual target. Verify which lights, material features and camera effects the active engine actually renders; scene configuration alone is not evidence. Change the implementation when that proof fails instead of lowering the target to fit a convenient renderer.

## Technical sample values

These values describe one technical study at a 1080 px canvas height. They are not a universal product style or a complete shot design. Select palette, materials, camera angle and timing for the current content, and scale design-pixel values proportionally.

| Property | Sample value |
| --- | --- |
| Stage | `#171717` |
| Panel fills | `#1B1B1B`, `#1E1E1E`, and `#262626`, selected by depth and emphasis |
| Edge | Around 1 px, dim and neutral |
| Layer separation | 0.12–0.20 of canvas height before projection |
| Stack tilt | 55–65 degrees, with approximately -18 degrees of in-plane roll |
| Main assembly | 0.55–0.90 s |
| Readable hold | 1.20–2.50 s, or longer for dense content |
| Accent | Optional muted blue on a small focal detail |

Rebuild the projected geometry for the content. Neither these angles nor the dark palette should determine the product's visual identity. Some helper choices are hardcoded rather than configurable; see the module limitations below.

## Curved field

If a curved field is appropriate, distribute the relevant planes along a path that supports the intended relationship. A smooth arc or shallow cylindrical corridor is one option. Place the focal opening according to the product composition, not automatically at the center. Vary depth deliberately and retain a stable ordering so the viewer can track the planes through movement.

Use a moderate range of card sizes. Let perspective produce most of the scale change. Keep peripheral planes dimmer and simpler than the focal plane.

## Layered panels

If separation explains a real hierarchy, place its planes along one shared normal. Choose their count from the information structure, not the sample. Keep layers aligned to the same coordinate system and use a readable view to reveal their relationship.

For assembly, animate the separation toward its final value while maintaining layer order. For disassembly, reverse the geometric process with suitable timing; avoid a sudden random burst.

Read [screen content in a spatial setting](references/scene-surfaces.md) when a display's placement or scale matters. Keep the media clock, display mapping, reflected content and environment response coherent, and identify rendered or composited mockups explicitly.

## Interfaces performed by a character

For a character operating interface objects or embodying a state change, read [performable interfaces](references/performable-interface.md). Compose character performance and any sound around one event clock. Preserve control identity and data through chosen representation changes and derive contact from the current surface. Author the actor's objective, operation and consequence for the new brief. Choose necessary labels, camera movement and sound from that action; the method supplies no default application or story sequence.

## Editable materials and light

For 可编辑材质, 材质联动, 自适应光影, 曲面贴字 or editable material scenes, read [editable-material-scenes.md](references/editable-material-scenes.md). Use the `material-editing` goal with an inspected `editable-scene`: geometry or a declared mapping, source artwork, materials, lights, receivers and a camera. A supplied video can guide that construction; inspect or author the scene data before marking it available.

Share the editable source across its dependent appearance. Render current background text through glass, attach printing in the receiving surface's coordinates, move a lamp with its real light, and let subject geometry cast onto each receiver. For wrinkles, move the design coordinates before mapping to the fixed surface. Give source state, geometry and camera independent ownership.

The portable [editable_scene.py](scripts/editable_scene.py) helper supplies Blender-native surface meshes, editable mapped text and deterministic state interpolation. The full repository's `studio/editable-materials/study.py` renders five separate dependency probes; it is outside the portable skill. Use the linked method for API units, commands, representation limits and the distinction between mechanism checks and a polished finished film. Add a real interaction layer only when the task requests an editor or demonstrates actual product behavior.

## Reference assets

Inspect the neutral [card field](assets/templates/reference.svg) and [panel stack](assets/templates/layers.svg) to understand projection, overlap and hierarchy. They explain techniques; they are not production layouts to fill with new labels. Rebuild the product's content relationships, framing and sequence.

## Reusable module

[scripts/spatial-motion.mjs](scripts/spatial-motion.mjs) exports Canvas2D helpers with no package imports.

| Function | Inputs and result |
| --- | --- |
| `planeMatrix({x = 960, y = 540, scale = 1, tilt = 1.02, roll = -0.24} = {})` | Returns a six-value Canvas2D affine matrix. Angles are radians. |
| `planePoint(matrix, x, y)` | Maps a local point through that matrix into design-space coordinates. |
| `drawPlane(ctx, options, drawContent)` | Applies the plane matrix, calls `drawContent(ctx)` in local coordinates, restores the context, and returns the matrix. |
| `drawConnector(ctx, a, b, options = {})` | Draws a connection between two `[x, y]` endpoints. Options are normalized `progress`, cycling `pulse`, `opacity`, and boolean `accent`. |
| `drawCardField(ctx, time, options = {})` | Draws a curved field of neutral panels. Options are `opacity`, forward `travel`, `rows`, and `columns`. Time is in seconds. |
| `roundedRect(ctx, x, y, w, h, r, fill, stroke)` | Draws a local panel outline and fill; either paint can be omitted with a falsy value. |

`drawPlane` uses affine 2.5D foreshortening, suitable for parallel panel stacks, and its content callback remains under the caller's control. `drawCardField` uses perspective for card positions and sizes, then draws each face as a small transformed rectangle.

`drawPlane` accepts a content callback; `drawCardField` does not. The card-field helper draws hardcoded generic motifs and colors, and connector paints are also fixed. Treat those helpers as technical demonstrations rather than ready-made product scenes. Use the transform primitives with project-specific content and drawing code, or another renderer, when the brief needs a different layout or material. Do not assume undocumented content or palette options exist.

The card field and default plane positions use a 1920 × 1080 design space. Scale the context for delivery. Uniform scaling with padding preserves a chosen composition's proportions; recompose when the target aspect ratio needs a different hierarchy or larger readable content.

## Acceptance

- With product names and logos hidden, the important interfaces, relationships and actions still explain the intended task or result. If the film could be relabeled as an unrelated product without meaningful changes, redesign it before final export.
- Every major use of depth or camera movement has a reason grounded in the content. Generic card walls and fixed layer counts are not substitutes for product evidence.
- Narrative, composition and rhythm differ meaningfully from the inspected examples for stated reasons. For an abstract study, assess the declared spatial question and progression instead.
- Each arrangement uses a consistent transform and depth convention.
- A material edit updates every relevant surface, refraction, light or shadow from the same source state; fixed scene details remain stable during the controlled change.
- Inspect text replacement, visibility changes, fold crossings and return state. Review the actual asset detail and material finish separately from dependency correctness.
- Plane order remains stable; intersections occur only when intentionally designed.
- Essential content is held at a readable angle and size.
- Peripheral motion supports the focal panel.
- The sequence arrives at a stable composition without a sudden final-frame jump.
- Record visual finish and owner creative decision separately from transform, dependency and encoding checks. A technically correct scene can remain creatively rejected and must not be recommended on that basis.

Technical checks do not establish originality. If a sequence is still a template reskin or its spatial effects obscure the product, revise the relevant concept and shots before rendering the final deliverable.
