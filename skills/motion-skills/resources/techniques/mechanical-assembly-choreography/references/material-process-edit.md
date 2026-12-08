# Editing a material process into an assembly story

Choose shots that explain how a meaningful state changes into another state.
Let the product's material, interfaces, and use determine the sequence and camera.
A process may be documented, reconstructed, or illustrative; declare that status before scripting it.

## Build the causal sequence

For each shot, record `state_before`, `operation`, `state_after`, `proof_detail`, and `camera_reason`.
The operation must explain the visible change, and the detail must make that change readable.
Remove a shot if it repeats an existing claim without revealing another useful relationship.

| Operation | Visible evidence | Common failure |
| --- | --- | --- |
| Removal | A changing boundary, exposed material, and a completed surface | Particles unrelated to any change |
| Filling | A receiving volume, entering material, and a defined filled state | A generic growing blob with no container |
| Closure | An open region and a surface that covers it coherently | A dissolve that conceals impossible geometry |
| Insertion | Compatible interfaces, clearance, approach, and settled contact | Parts passing through solid housings |
| Inspection | A chosen view that reveals a specific construction decision | Repeated rotation with no new information |

These operations are options, not a mandatory sequence for every subject.
For a nonphysical subject, use a declared analogy only when it clarifies a real relationship.
Do not imply a verified manufacturing technique from an attractive visual effect.

## Preserve subject and material identity

Assign stable IDs to the subject, components, interfaces, and important material regions.
Keep topology, proportions, grain direction, seams, and finish consistent unless the operation changes them.
When geometry changes, record the relationship between the initial and resulting parts.
At a cut, re-establish tracking and visibility even when the authored component identity continues.

A declared new revision may replace geometry at an editorial boundary.
A similar silhouette alone does not prove that two shots show the same physical object.
Keep scale and lighting choices consistent enough to read the process; vary them when the explanation needs it.

## Stage removal and filling differently

For a removal illustration, prepare the final form and a temporary material layer or volume.
Drive the disappearing region with an authored mask, surface field, or volume operation.
Reveal the intended surface as the temporary material recedes.
Emit debris from newly removed regions, with direction and density tied to the operation.
Do not cover the frame with unrelated particles or leave debris obscuring the completed interface.

For filling, define the receiving space and a front that advances through it.
Keep the filler inside the declared volume unless escape or overflow is part of the explanation.
If an outer surface closes afterward, show enough of the open state to establish the layer relationship.
Give filler, boundary fibers, and outer surface distinct material behavior only when those layers exist.

Use deterministic seeds and birth times for generated detail so scrubbing matches sequential rendering.
Simulation may establish a motion cache; evaluate the same cache for inspection and export.
Treat these techniques as controlled visual constructions rather than evidence of physical accuracy.

## Make contact readable

Define each joining part's rest transform, interface transform, insertion axis, and allowed clearance path.
For matching interface frames, the settled condition is `T_WA * J_A = T_WB * J_B` within declared tolerance.
Here `T_WA` and `T_WB` place parts in world space; `J_A` and `J_B` locate their mating frames.
Define orientation conventions first and include any required mating offset in the interface frame.

Hold before contact when the viewer needs to read the gap, orientation, or receiving feature.
Use one camera owner and avoid moving the camera through the critical connection unless that reveals the fit.
Decelerate into the settled transform, then hold until the joined relationship is readable.
Choose holds from the explanation and delivery size; a fixed beat count is not a substitute for viewing.

Evaluate motion from absolute time, for example `u = clamp((t - t0) / (t1 - t0), 0, 1)` with `t1 > t0`.
An easing curve changes speed; it does not solve collisions or establish a valid assembly order.
Inspect the approach path, narrowest clearance, first contact, and final interface alignment.

## Select the transition by what must survive

Use a hard cut when the next view answers a new question and the relationship is already understandable.
Carry a meaningful cue across the cut: material, direction, interface, scale, or completed state.
Do not label a cut as continuous deformation simply because the two shots share a palette.

Use a foreground occluder when it belongs to the scene and gives the next subject a clear entry.
Plan the outgoing silhouette, coverage, incoming anchor, and reveal; arbitrary blur is not enough.
Allow a brief clean field when it helps separate material stages and makes the next silhouette legible.
Use a continuous morph only with an authored correspondence and an honest explanation of what changes.

## Optional editorial closure

End in a setting that makes sense for the product: a use scene, inspected detail, display, or publication.
A physical publication is optional and should contribute context beyond another decorative reveal.
When cutting to an image printed on a page, treat it as a new shot and reacquire the subject there.
Do not assume that a spatial model continuously becomes a printed image without designing that transition.

If a page turns, keep its printed image, back face, thickness, lighting, and shadows attached to its deformation.
Give the final state room to settle; retain only essential closing information.
Choose another ending when editorial presentation does not suit the product.

## Review the sequence

- Can each visible state be explained by its declared operation without relying on a caption?
- Are removal, filling, closure, and insertion visually distinct where their meanings differ?
- Do identity, interfaces, materials, and evidence status remain coherent across the edit?
- Are before-contact and after-contact states readable at the smallest delivery size?
- Do cuts, occlusions, and any morphs describe what was actually constructed?
- If sound is used, record its alignment to observed events separately from claims about its real source.
- Does a different product require different operations, geometry, shot relationships, and ending?
