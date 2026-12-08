# Part motion and staging

## Three kinds of truth

Record measured geometry, confirmed connections and illustrative motions separately. A simplified model can retain a true connection relationship. Do not turn a convenient exploded layout into a maintenance or manufacturing claim.

## Coordinates

Use millimeters or another declared physical unit for a measured assembly; use normalized units for an analogy. Store rest transforms relative to each parent. Transform a point through its parent chain, then through the camera once.

Rotate around local pivot c with T(c) R(q) T(-c), where q is in radians. Keep explosion directions in the same parent space as their offsets. Camera movement must not change component relationships.

Preserve IDs through material changes. Retain correspondence between revisions only for genuinely corresponding parts.

## Dependency and clearance

A movement record contains start/end seconds, start/end transforms, path and prerequisites. Open the cover before an inner part crosses its boundary. Remove fasteners visibly or make an explicit editorial cut.

For translation, use u = clamp((t - start)/(end - start), 0, 1) with bounded easing and exact endpoints. Require end > start. Choose a curved path when straight travel intersects a part. Renderer interpolation does not perform collision checking.

Inspect closest approaches and contact intervals. Check an alternative orthographic view to expose intersections hidden by the delivery camera. Declare intentional cross sections consistently.

## Contact and timing

Read separation through edge contrast, shadows and occlusion. Avoid making everything translucent: expose selected surfaces instead. Maintain coherent light direction.

Any settle motion must decay to the authored final pose. Disable bounce for rigid precision fits. Starting holds of 0.6–1.5 seconds are tunable study values; extend them for actual reading requirements.

Carry final transforms into the next shot. Inspect pre-contact, contact and post-contact for clipping. Keep reduced-motion states on the same component graph.
