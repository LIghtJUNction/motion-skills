---
name: paper-fold-engineering
description: Build product-specific paper transformations, cut-paper structures and folded scenes from explicit faces, creases and attachments. Use when flat-to-volume construction, compactness or crafted structure carries the message. Design the topology and staging for the subject; avoid copied folding sequences, arbitrary paper scenery and physically unsupported assembly claims.
---

# Paper Fold Engineering

Make a surface become a meaningful structure. Let connected faces, crease rotation, visible thickness and contact shadows explain how the form is built.

## Establish the construction

1. Inspect the product and identify the relationship the fold should communicate: a compact state becoming usable, related components becoming one object, or a surface gaining depth. Choose another technique when folding adds no information.
2. Prepare a `fold-plan` with faces, creases and attachment points, or a `hinged-mesh` with the same data. Distinguish an engineering demonstration from an illustrative paper metaphor. Validate an actual mechanism before claiming it can be manufactured.
3. Compare different structural ideas and viewpoints. A connected strip, layered cutout and folded enclosure imply different stories; choose from the product rather than a recurring reveal sequence.
4. Author new geometry, material roles, camera placement and pauses. Use simple colors to distinguish faces or functions only when those distinctions help. Keep real product copy outside moving creases.

Read [construction and timing](references/construction.md) before rigging the scene.

## Preserve paper identity

Give every face a stable ID and local coordinates. Rotate faces around declared hinge lines; inherit parent transforms so neighboring edges stay connected. Keep rigid faces rigid unless intentional bending is part of the construction. Treat cuts, folds and glue joints as different operations.

Use thin but visible edge geometry at close range. Bind grain and printed marks to face coordinates. Keep shadows attached to their casting faces and avoid changing thickness to hide intersections. A paper city or object may use independently placed pieces; declare that construction instead of implying it unfolds from one uncut sheet.

Stage a fold at a distance where the hinge and its consequence are legible. Give one controller ownership of the camera. A paper construction can remain still while the camera explains it, or the camera can remain still while the paper changes.

## Direct rhythm and handoff

Derive fold order from dependencies and the intended reveal. Use anticipation only when it clarifies the moving face. Pause at a useful intermediate state or proceed directly to assembly when the change is already clear. No fixed panel count, fold sequence or compulsory logo ending applies.

Pass the next shot the face IDs, final hinge angles, attachment graph, subject transform, camera pose and evidence status. Retain the same highlighted face across a close-up or cut. For reduced motion, show selected settled constructions with short dissolves and stable framing.

## Acceptance

- Inspect hinge endpoints throughout each rotation; connected faces retain their shared edge.
- Check the most closed state for face collisions, flipped normals, disappearing edge thickness and leaking shadows.
- Check important seams and printed details at final delivery size.
- Stop time and move the camera: the construction and surface markings remain unchanged.
- Apply the product-substitution check. A new product should alter the construction or explanation, not just the color or title.
- Compare the planned structure, camera and timing with supplied references and accessible recent work; redesign unjustified repetition before export.
- Record geometry inspection and exported playback separately. Report physical feasibility only when it was actually tested.

The [neutral fold study](assets/templates/reference.svg) illustrates a face graph and raised panels. Rebuild the layout and topology for each brief.
