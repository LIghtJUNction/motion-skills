---
name: painterly-scene-motion
description: Create product-specific dimensional scenes with broad pigment planes, surface-bound brush marks and deliberate graphic silhouettes. Use when an expressive painted treatment supports the subject, character or authored world. Derive brush scale, palette, lighting, camera and pacing from the brief; avoid generic paint filters, per-frame texture flicker and template reskins.
---

# Painterly Scene Motion

Let moving forms read as painted surfaces while retaining spatial identity. Separate geometry, grouped light and brush marks so camera movement reveals the scene without making paint slide across it.

## Establish the visual argument

1. Inspect the product or visual brief. Identify which subject benefits from painted interpretation and which evidence must remain literal. Keep factual diagrams and real UI readable in their own layer.
2. Compare broad pigment planes, sparse directional strokes and restrained contours when relevant. Choose from the subject's material and message instead of inheriting a fixed palette.
3. Design original silhouettes, grouping, composition and rhythm. Decide which edges carry identity and where texture stays quiet. Reject recoloring an existing scene or applying one filter to unrelated footage.
4. Label invented scenes as illustration. A painted appearance does not establish a physical process or product behavior.

## Anchor brushwork

Build coherent geometry or layered shapes first. Assign each brush mark a stable ID, attachment space, orientation, size and pigment. Bind marks to object/rest space or stable UV coordinates. Carry them with a deforming surface.

Separate broad value masses, middle-sized patches and sparse accents. Derive scale from delivered pixels and subject curvature. Preserve the focal silhouette at small sizes.

Let projection change a mark's visible shape. Do not reseed strokes each frame or regenerate surface texture from screen position. An intentional animated boil needs bounded displacement and a stable reading layer. Read [paint and temporal coherence](references/paint.md).

## Shape light and time

Group light into deliberate tonal regions. A few values can describe form without imitating every lighting detail. Assign contours to silhouettes, creases or graphic emphasis; do not outline every polygon.

Let motion follow the subject. A held pose reveals surface character; a lateral pass reveals parallax and stroke direction. Jitter, shake and fast cuts need specific purposes.

Use quieter texture or a clean backdrop around copy. When changing materials, retain a focal anchor or make a clear editorial cut. Avoid a compulsory paint-to-logo ending.

## Composition and handoff

Receive subject IDs, evidence status, geometry/layer transforms, brush space, palette roles, light direction, camera owner and timing. Yield settled pose, stable brush state, light groups and next focal anchor.

This skill owns appearance. An assembly or character skill can own geometry; a travel skill can own the camera. Preserve each coordinate space and use one clock. For bounded movement in a largely held scene, use the director's [contact, coverage and exit rules](../motion-skills/references/composition.md#local-motion-within-a-held-scene).

For reduced motion, use a held composition or restrained drift. Remove texture boil and repeated high-contrast contour changes while retaining the painted hierarchy.

## Acceptance

- Freeze motion and check value grouping before texture detail.
- Move only the camera: strokes remain on the same surface points.
- Move or deform the subject: strokes follow without screen-space sliding.
- Scrub backward: identical times produce identical paint placement.
- Inspect silhouettes, short strokes and contrast boundaries for flicker.
- Confirm subject-specific composition, color roles and pacing; a filter swap fails.
- Report surface-frame inspection and motion playback separately.

The [neutral pigment study](assets/templates/reference.svg) demonstrates grouped values and directional marks. Recompose it for each subject.
