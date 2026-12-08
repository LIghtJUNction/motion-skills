---
name: spatial-interface-motion
description: Animate interface cards as curved spatial fields and layered 2.5D panels with controlled perspective, thin edges, quiet shadows, and continuous camera movement. Use when the product's interface hierarchy or spatial relationships need explanation; recompose for the product and avoid repeating a generic card showcase.
---

# Spatial Interface Motion

Arrange simple interface planes in a coherent three-dimensional space. Use perspective, overlap, and controlled motion to show relationships while keeping the individual planes readable.

## Product-specific direction

Choose this technique only when it helps explain the product or expresses an intentional visual identity. Derive geometry, framing, palette, pacing and transitions from the actual brief. The neutral templates and parameter tables are study aids; compose a new scene for the product. Reject a result that works unchanged after replacing the product name. Avoid repeating an earlier film's opening, scene order or motion pattern without a product-specific reason.

## Workflow

1. Establish canvas size, content density, camera path, and reading intervals. Express geometry relative to canvas height and animation in seconds.
2. Choose a primary arrangement: a curved card field for depth, or a separated panel stack for hierarchy.
3. Build each plane from a small number of layers: fill, restrained edge, content slots, and an optional soft contact shadow.
4. Assign positions and rotations with one coherent transform convention per arrangement. Use perspective for a curved field or an affine 2.5D transform for parallel tilted planes.
5. Stage arrival, travel, assembly, and hold using [references/motion.md](references/motion.md).
6. Check occlusion and legibility with [references/layout.md](references/layout.md), then inspect the complete exported sequence.

## Visual contract

Recommended values use a 1080 px canvas height; scale them proportionally.

| Property | Starting value |
| --- | --- |
| Stage | `#171717` |
| Panel fills | `#1B1B1B`, `#1E1E1E`, and `#262626`, selected by depth and emphasis |
| Edge | Around 1 px, dim and neutral |
| Layer separation | 0.12–0.20 of canvas height before projection |
| Stack tilt | 55–65 degrees, with approximately -18 degrees of in-plane roll |
| Main assembly | 0.55–0.90 s |
| Readable hold | 1.20–2.50 s, or longer for dense content |
| Accent | Optional muted blue on a small focal detail |

These are configurable recipes. Adjust the projected geometry to the content instead of treating the angle values as a fixed camera requirement.

## Curved field

Distribute planes around a smooth arc or a shallow cylindrical corridor. Preserve a clear opening near the visual center. Vary depth deliberately and retain a stable ordering so the viewer can track the planes through movement.

Use a moderate range of card sizes. Let perspective produce most of the scale change. Keep peripheral planes dimmer and simpler than the focal plane.

## Layered panels

Separate a small stack along one shared normal. Keep all layers aligned to the same coordinate system. Expose their depth with oblique viewing, quiet edge contrast, and controlled separation.

For assembly, animate the separation toward its final value while maintaining layer order. For disassembly, reverse the geometric process with suitable timing; avoid a sudden random burst.

## Reference assets

Use the neutral [card field](assets/templates/reference.svg) and [panel stack](assets/templates/layers.svg) for plane layouts, text slots, and spatial hierarchy. Fill those slots with the requested material and retain the composition's clear focal area.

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

`drawPlane` uses affine 2.5D foreshortening, suitable for parallel panel stacks. `drawCardField` uses perspective for card positions and sizes, then draws each face as a small transformed rectangle. Content callbacks remain under the caller's control.

The card field and default plane positions use a 1920 × 1080 design space. Scale the context for delivery. Use uniform scaling with padding to retain the composition at a different aspect ratio.

## Acceptance

- Each arrangement uses a consistent transform and depth convention.
- Plane order remains stable; intersections occur only when intentionally designed.
- Essential content is held at a readable angle and size.
- Peripheral motion supports the focal panel.
- The sequence arrives at a stable composition without a sudden final-frame jump.
