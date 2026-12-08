---
name: fiber-macro-worlds
description: Build product-specific close views from coherent stitches, woven strands or fine tethers joining separated material layers. Use when interconnection, craft or restrained material deconstruction carries the message. Preserve anchors and silhouette, author the structure for the product, and distinguish illustrative connections from measured construction.
---

# Fiber Macro Worlds

Make the connection visible. Let stitches build the structure or let fine tethers join selected material layers. Use lighting and camera scale to reveal strand direction, attachment and the spaces between solid parts.

## Design the textile logic

1. Inspect the product and identify a relationship that can be expressed through linked loops, tension, weave or repeated assembly. Choose another style if textile construction would obscure the actual mechanism.
2. Prepare a `surface-design` with a stitch or weave layout, or a `surface-model` with continuous local coordinates and anchors. Mark a decorative textile metaphor as illustrative.
3. Compare a woven plane, a volumetric stitched form and a connected thread structure when relevant. Derive the chosen subject, camera route and movement from the communication goal; no miniature garden or circular reveal is compulsory.
4. Choose yarn size, material contrast, stitch density and negative space together. A macro scene should reveal construction, not merely magnify noise.

Read [surface and strand construction](references/production.md) before building or deforming the mesh.

## Open a material layer

For a material deconstruction brief, choose a local seam, contour or paired surface that can separate while the product stays recognizable. Keep some solid surfaces intact, bind each fine curve to two stable surface anchors, and let the gap reveal their connection. Use this as an explicitly illustrative material treatment unless actual construction evidence supports it.

Read [tethered material layers](references/tethered-shells.md) for the endpoint model, practical density and separation ranges, pale studio lighting, macro focus and aesthetic checks. Its [tether sampler](scripts/tether_curves.py) takes current anchor positions and an explicit time in seconds; the renderer retains ownership of transforms and strand IDs. Use the [neutral layer study](assets/templates/tethered-shells.svg) to discuss the relationship, then author the subject from the brief.

Compare this route with the textile route before choosing. Fine tethers expose attachment between separated surfaces; loops and weave expose repeated construction within one surface. Keep the chosen mechanism coherent. Derive the number of shots, cut timing and ending from the current film; a previous sequence is never the default.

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
- For separated surfaces, inspect both endpoints at first opening, maximum gap and closure; check cutouts for false bridges and encoded fine strands for shimmer.
- Judge silhouette, material contrast, useful negative space and edit rhythm on rendered evidence. Keep a human's aesthetic acceptance separate from model review or numeric checks.
- Report static-detail review and exported playback separately.

The [neutral stitch study](assets/templates/reference.svg) demonstrates nested construction scales. Rebuild its form and weave for the brief.
