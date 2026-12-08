---
name: luminous-fiber-volumes
description: Construct luminous three-dimensional shells from surface-attached fibers, an inner light and controlled edge detail. Use for material transformations, translucent objects and close-up spatial films where inner structure matters. Author the silhouette, fiber paths and light event for the brief; avoid random glowing clouds, texture-only shells and bloom that erases the material.
---

# Luminous Fiber Volumes

Build the silhouette, the fiber shell and the internal light as separate layers. Preserve readable structure as the camera approaches and the light changes.

## Define the material argument

1. Identify what the shell encloses and what a light change communicates. Choose a specific event such as connection, accumulation or release; omit decorative pulsing when it explains nothing.
2. Compare two silhouettes and camera routes before detailing either. Change structure, spacing, light direction or event order when adapting the technique to another product.
3. Declare the representation as authored geometry, a simulation or recorded material. Do not infer physical scattering, elasticity or measured energy transfer from an illustrative effect.
4. Choose one world unit, a seconds-based clock and persistent object and fiber IDs.

Use `fiber-macro-worlds` for weave order, stitching and tension. Use this skill for the relationship between a porous shell and its internal illumination. Combine them only when both structures matter.

## Construct three readable scales

Resolve the overall volume first. Add surface-attached curves that follow its local coordinates, then a limited amount of edge detail. Use the same shape transform for the core and fibers. Keep gaps between fibers visible rather than filling every region with equal density.

Read [construction and light control](references/production.md) before choosing curve sampling, transparency or illumination. The provided helper creates a closed ellipsoid shell; adapt its mapping when the brief requires a different topology.

Separate a core's visible emission from the light it contributes to the surrounding scene. Drive both from the same event, with individually chosen gains. Preserve darker fibers and thin highlights at maximum intensity. Inspect the scene with bloom disabled before adding a small halo.

## Animate an accountable change

Keep geometry deterministic at every timestamp. Generate fiber identity once and deform those vertices; do not reseed each frame. For a curve-to-volume transition, preserve each vertex's strand ID and normalized path coordinate in both shapes.

Stagger a group through explicit delays or a spatial traversal. Let one event finish unless the brief calls for repetition. Keep shape changes, camera travel, light envelopes and event-owned sound on the same clock. Use a restrained held state for reduced motion.

## Use the helper

`scripts/fiber-shell.mjs` has no dependencies. It returns line-segment buffers, neutral RGB weights, per-vertex strand IDs and path coordinates. Its three periodic curve scales remain attached to an ellipsoid surface; it is an authored construction, not a fiber or light-transport simulator.

```js
import { buildFiberShell, phaseOffsetPulse } from './scripts/fiber-shell.mjs';

const round = buildFiberShell({ seed: 41, strands: 160, samples: 120,
  radius: 1.5, elongation: 1 });
const flattened = buildFiberShell({ seed: 73, strands: 144, samples: 120,
  radius: 1.5, elongation: [1.3, 0.45, 0.9] });
const light = phaseOffsetPulse(timeInSeconds, 2.4, 3.2);
```

Use [the neutral geometry study](assets/templates/reference.svg) to compare silhouettes. Rebuild its form, palette and staging for the project.

## Pass a clear composition contract

Pass object IDs, shape mapping, world units, shell buffers, fiber density, light-event delays, core and environment-light gains, camera anchors, output dimensions and evidence status. Assign one owner to each animated property. Keep the final geometry and light state stable when another skill takes control.

## Acceptance

- Inspect the whole volume, closest detail, maximum illumination and final state at delivery size.
- Disable bloom: retain the silhouette, visible gaps and a readable shell.
- Freeze the camera while deforming the object: fibers remain attached. Freeze the object while moving the camera: the surface does not swim.
- Render repeated and out-of-order timestamps: retain the same fibers and events.
- Check exported playback for subpixel shimmer, transparency sorting, clipped highlights and focus pumping; reduce density or increase sampling where necessary.
- Compare the two proposed directions and recent work. Revise repeated silhouettes, camera routes or light rhythms without a brief-specific reason.
- Reject a material-led hero shot that still reads primarily as a smooth primitive covered by a separate line cage. Thickness, spacing, occlusion and light must work together at delivery size.
- Give a macro view a visible discovery: a layer, attachment, crossing or light/material interaction. Do not keep it solely because the camera moves closer.
- Check repeated groups at their final display size. If the defining material collapses into undifferentiated dots, revise scale, arrangement or the group's editorial purpose.
- Report geometry checks, still inspection and playback review separately.
