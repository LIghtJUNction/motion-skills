---
name: fiber-macro-worlds
description: Build product-specific textile scenes from coherent stitches, loops, woven strands and close-up material scale. Use when interconnection, softness, repeated construction or craft is central to the message. Design new structures and motion from the product; avoid generic knitted scenery, texture-only reskins and unmeasured material claims.
---

# Fiber Macro Worlds

Make the construction unit visible. Let stitches form the subject's structure, with lighting and camera scale that reveal loops, strand direction and the spaces between them.

## Design the textile logic

1. Inspect the product and identify a relationship that can be expressed through linked loops, tension, weave or repeated assembly. Choose another style if textile construction would obscure the actual mechanism.
2. Prepare a `surface-design` with a stitch or weave layout, or a `surface-model` with continuous local coordinates and anchors. Mark a decorative textile metaphor as illustrative.
3. Compare a woven plane, a volumetric stitched form and a connected thread structure when relevant. Derive the chosen subject, camera route and movement from the communication goal; no miniature garden or circular reveal is compulsory.
4. Choose yarn size, material contrast, stitch density and negative space together. A macro scene should reveal construction, not merely magnify noise.

Read [surface and strand construction](references/production.md) before building or deforming the mesh.

## Preserve stitch identity

Index stitches and strands in a stable surface coordinate system. Attach their geometry and orientation to that surface as it moves. Keep loop spacing and over-under order consistent. Let seams, joins and terminations appear where the construction actually needs them.

Separate three scales: overall silhouette, stitch/strand structure and small fibers. Resolve the silhouette first, then construction, then restrained fuzz. If the viewer cannot read the object without fuzz, revise the object.

Use broad lighting with enough grazing contrast to distinguish strands. Keep depth of field broad enough to show the relevant connected region. Stable object coordinates prevent the material from swimming as the camera travels.

## Animate a cause

A fiber structure can grow from its assembly order, respond to tension at a real anchor, or move as part of a soft object. Choose one dominant action and explain its source. Avoid moving every stitch independently or making all subjects breathe in the same loop.

Use one clock in seconds. A model deformation carries its stitches with it; an assembly animation introduces complete loops at intentional attachment points. Reduce the motion to a few settled construction states when continuous travel would burden the viewer.

## Compose and hand off

Pass surface and strand IDs, coordinate scale, stitch directions, seam locations, active deformation, attachment points, camera owner and evidence status. Preserve the visible seam or loop anchor across a close-up. A separate label layer may explain a relationship without covering the weave.

## Acceptance

- Track several loops through deformation and camera travel; they remain attached and retain their ordering.
- Check seams and attachments for floating fibers, unplanned gaps and impossible over-under changes.
- Inspect at the smallest intended output size for moire, shimmer and illegible stitch density.
- Verify the main subject remains readable with fuzz and depth of field disabled.
- Apply product-substitution and visual-causality checks; change the actual textile structure when the product relationship changes.
- Compare subjects, assembly order and camera rhythm with available references and recent work; recompose repeated choices without a reason.
- Report static-detail review and exported playback separately.

The [neutral stitch study](assets/templates/reference.svg) demonstrates nested construction scales. Rebuild its form and weave for the brief.
