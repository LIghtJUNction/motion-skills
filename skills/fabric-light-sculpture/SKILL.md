---
name: fabric-light-sculpture
description: Design product-specific fabric motion through explicit attachments, coherent folds, surface markings and controlled transmitted light. Use when softness, tension, drape or light passing through a surface carries the message. Rebuild the cloth layout and lighting for each brief; avoid generic waving sheets and unsupported physical material claims.
---

# Fabric Light Sculpture

Make a thin surface legible through its constraints. Fixed points, moving edges, folds and transmitted light should describe the fabric's behavior and the product's intended meaning.

## Choose the material argument

1. Inspect the product and identify what drape, tension or translucency explains. Use a still material study or another technique when continuous cloth motion adds nothing.
2. Prepare a `cloth-layout` naming the panel outline, attachments, force direction and intended states, or an inspected `cloth-model` with those constraints. Label an authored effect as illustrative; test real performance claims separately.
3. Compare different uses of the surface: a constrained membrane, a hanging panel, a wrapping form or a material close-up. Choose the geometry and camera for the product instead of repeating a fabric reveal.
4. Design surface markings, negative space, light direction and motion scale together. Give the viewer a stable feature that makes deformation readable. Keep essential text on a separate still plane unless its distortion is the subject.

Read [constraints, shading and timing](references/production.md) before animation.

## Keep the surface connected

Give the cloth stable local coordinates, attachment IDs and an explicit rest shape. Pinned points remain fixed in their owning object's coordinates. A hanging edge can move while its anchor remains steady. Let gravity and the chosen force direction determine the dominant fold orientation.

Bind printed patterns and fine texture to material coordinates. The pattern bends with the cloth; it does not slide over it. Keep thickness, front/back material and light transmission coherent through folds and self-overlap.

Choose a cloth solver when physical behavior matters. A procedural deformation is suitable for an openly authored visual study if it preserves anchors and plausible continuity. It does not establish tensile strength, airflow, softness or transparency measurements.

## Direct light and motion

Choose whether geometry, illumination or camera movement carries the moment. Avoid driving all three at full strength. Let a grazing light reveal a fold or a backlight reveal thickness while retaining shape and contrast.

Use one seconds-based clock. Keep the final pose or residual motion intentional; settle the scene when the viewer needs to read. For reduced motion, use stable drapes with a restrained light change or comparable still views.

## Compose and hand off

Pass the panel ID, local coordinates, attachments, current deformation or simulation state, light ownership, camera pose and evidence status. Preserve texture registration and the final fold in the next shot. If a cover also reveals content, give that visibility boundary an explicit owner rather than deriving it from unrelated effects.

## Acceptance

- Inspect each pinned point during the strongest motion; it remains attached to the intended support.
- Track surface markings through folds and camera changes for stretching consistent with the chosen model and no texture sliding.
- Check self-intersections, front/back flips, shadow detachment and transmission at overlapping folds.
- Inspect the brightest backlit state for clipping, lost detail and rapidly changing exposure.
- Apply product-substitution, visual-causality and reference-comparison checks; change attachment logic and presentation for a different product.
- Review static folds and exported playback separately; describe material behavior as measured only when actual tests support it.

The [neutral drape study](assets/templates/reference.svg) illustrates fixed anchors and transmitted light. Its surface and staging are not a default scene.
