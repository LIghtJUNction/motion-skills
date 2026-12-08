---
name: parametric-curve-anatomy
description: Explain how a continuous shape becomes a spatial surface through control points, stable curve frames, registered construction layers and planar-to-volume motion. Use for original 3D form studies, shape tools, typographic geometry, staggered folding swarms and procedural motion when exposing the construction clarifies the subject. Derive the curve and its transformations from the brief instead of reusing a fixed glyph or technical display.
---

# Parametric Curve Anatomy

Make a shape's construction visible. Connect each control, contour and surface to the same sampled curve so the viewer can follow what changes and why.

## Choose the geometric question

1. Define the subject and the property being explained: curvature, thickness, orientation, continuity or a relationship between parts. For an abstract film, state the spatial idea without claiming to demonstrate a product feature.
2. Consider distinct structures before choosing one: a local detail inspection, a continuous construction, or a comparison between related forms. Choose the structure from the subject; no glyph, monochrome palette, grid or rotating ribbon is mandatory.
3. Keep one recognizable feature through the important transformations. A stable bend, opening or anchor lets material and camera changes remain understandable.
4. Compare the intended silhouette, spatial progression and edit rhythm with recent work. Changing labels, colors or the seed value alone does not make a new composition.

## Build shared geometry

Sample the curve once per state and derive the contour, ribbon, control cage and attached measurements from that state. Preserve sample correspondence during morphs. Use parallel-transport frames to carry the ribbon's width direction through nearly straight regions; a curvature-derived normal can flip where curvature approaches zero.

Read [production guidance](references/production.md) for frame conventions, topology, depth and a Three.js integration example. Import [curve-frames.mjs](scripts/curve-frames.mjs) for deterministic frames and indexed ribbons. The module accepts numeric geometry and has no renderer dependency.

Treat the geometry as a thin surface unless thickness is explicitly modeled. Use double-sided shading for an uncapped ribbon. Do not describe a translucent ribbon as glass or a volumetric solid unless its geometry and material support that appearance.

For coordinated groups of opening and closing forms, read [staggered folding swarms](references/folding-swarms.md). Use one fold state per stable instance, attach tethers to the current hub, and separate local folding from group sway and camera travel. Its [pure geometry helper](scripts/folded-swarm.mjs) supplies seekable phase state and a curved fan with stable ribs; design the production subject and composition from the brief.

## Stage the explanation

Reveal enough of the whole shape before inspecting a detail. To turn a flat view into a spatial one, grow depth while changing the camera angle; maintain an anchor so the two views visibly belong to the same object.

Separate construction layers along a declared axis. Keep the contour, handles and surface registered during the separation, then remove guides once they have served their purpose. Show measurements only when derived from the represented geometry. Keep decorative numbers and unrelated interface panels out of the frame.

Use restrained motion inside dense shots. Increase montage energy by shortening selected holds, alternating scale or switching between construction and physical surface views. Keep the final identity readable. Derive sound events from visible changes when adding audio.

## Composition contract

Receive sampled points in declared units, open or closed topology, ribbon width, twist in radians, control-point identities, timeline in seconds and one camera owner. Return the geometry state, retained anchor, visible guide set and any derived measurements. Overlay skills must follow these anchors and yield camera control.

## Acceptance

- Inspect the straightest segment, tightest bend, strongest twist, closed seam and maximum layer separation.
- Confirm finite positions and normals, consistent triangle winding and stable sample counts through intended morphs.
- Check that control motion changes the displayed surface and every measurement follows the same state.
- Inspect silhouettes and intersections at delivery size; reduce ribbon width or redesign the path when folds obscure the intended relationship.
- Preserve a readable anchor through camera and representation changes. Provide a held assembled or separated state for reduced motion.
- Inspect critical representation changes without explanatory captions. Shared sample indices are insufficient when the viewer cannot follow a retained feature or visible construction mechanism.
- Require a detail view to reveal a new structural relationship; increasing screen size alone does not establish a useful inspection shot.
- Report geometric checks and aesthetic review separately. Rework a generic technical display even if its buffers are valid.

Use the [neutral construction diagram](assets/templates/reference.svg) to inspect relationships. Invent the production curve, layout and pacing for the actual brief.
