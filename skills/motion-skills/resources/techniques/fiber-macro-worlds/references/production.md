# Surface and strand construction

## Required input

A `surface-design` is a drawing or procedural specification of the final form, stitch direction, seams and anchors. A `surface-model` supplies the same relationships as geometry with stable coordinates. Author either from the product brief when needed; inspect it before marking the asset available.

Use one world length unit and seconds for time. Define stitch spacing and yarn radius in that world unit, not in screen pixels. Use screen pixels only for final sampling and legibility checks.

## Construction hierarchy

| Scale | Representation | Primary check |
| --- | --- | --- |
| Form | Surface or connected volume | Clear silhouette and useful negative space |
| Stitch | Curves, tubes or repeated linked segments | Stable orientation, spacing and attachment |
| Fiber | Sparse strands or filtered shading | Texture supports the form without flicker |

Map stitch coordinates `(u,v)` through a surface function `S(u,v,t)`. Derive local tangent directions from the surface and use them to orient the loops. Where the surface has a seam or singularity, explicitly reindex or terminate the pattern; do not stretch one loop across a discontinuity.

For a woven surface, store strand families and over-under relationships. For a stitched volume, record the ordered loops and their neighbors. A repeated texture can serve distant views, but it should preserve the apparent scale and direction established by close geometry.

## Motion ownership

A surface deformation should carry both its shape and the local frame used for each loop. Deforming the silhouette while leaving the yarn texture in world space produces sliding fibers. Rebuilding the entire loop population with a new random seed produces visible boiling.

When simulating tension, define which endpoints are fixed and which are moved. Feed their motion into the whole connected structure. When using an authored deformation instead of a simulation, label the result as an illustrative motion model and do not infer measured elastic properties.

For progressive construction, reveal a thread path in its actual connection order. Keep the active endpoint visible when that order is important. An editorial montage may skip completed sections with an explicit cut; it should not imply one continuous threading operation through disconnected geometry.

## Material and camera choices

Choose yarn roughness, twist and color variation from the intended material. Use restrained variation tied to strand IDs and local distance. Keep sheen direction consistent with strand orientation.

A shallow depth of field may isolate a stitch, but the region needed to understand its relationship must remain sharp. Use a longer focus transition only when discovering the next structure is part of the story. Avoid constant orbiting when a still composition explains the weave better.

Set fine-fiber density after testing the smallest delivery size. Reduce or filter subpixel detail rather than letting it shimmer. Preserve the contrast between neighboring strands without painting dark outlines around every loop.

## Timing and acceptance

Choose travel speed from visible stitch scale and the amount of construction the audience must inspect. Keep hold durations independent of a global template beat. Pause at the meaningful join, change in tension or finished contour.

For reduced motion, show selected complete construction states with a static camera. Keep anchors and seams in comparable positions. Check a full exported playback for aliasing, surface swimming, depth-of-field pumping and a stable final state.
