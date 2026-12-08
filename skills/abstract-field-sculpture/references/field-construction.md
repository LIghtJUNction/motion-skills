# Field construction

## Choose one representation

Use a scalar field `s(x, y, z, t)` for an isosurface, a set of contours, or density. Use a vector field `v(x, y, z, t)` when direction is the subject. A visible trajectory requires an integration rule and initial condition; a contour does not imply flow along itself.

Declare whether coordinates have physical units or are dimensionless design units. For an implicit surface `s(p, t) = threshold`, keep the threshold fixed unless its change is part of the event. Changing threshold and changing the field are different operations and should not silently replace each other.

Separate silhouette-defining structure from fine detail. Begin with a low-frequency form and add only detail that survives the delivery resolution. Do not use a decorative noise function as a scientific simulator or treat a familiar attractor shape as proof of a product property.

## Preserve temporal coherence

Sample the field at a declared time derived from the shared display clock. Cache simulations or integrate on a fixed model step independent of output fps. Seed incidental noise once and evaluate it in object/world coordinates; do not generate fresh noise for every output frame.

For sampled data, choose and document interpolation, missing-data and boundary policies. For evolving topology, detect where an isosurface splits or disappears. Keep the representation honest: an intentional merger can communicate a merger, while an accidental sampling discontinuity must be repaired.

Compare the silhouette at the working spatial resolution and a finer one when thin gaps, small bridges or extrema carry meaning. Increase resolution only until that concrete feature is stable. A high triangle count alone does not validate the field.

## Let lighting reveal the form

For an implicit scalar surface, the normalized spatial gradient is a candidate normal direction. Handle near-zero gradients explicitly and establish inside/outside orientation. For a sampled mesh, inspect winding and normal continuity before adding reflective materials.

Use broad highlights to expose curvature and controlled contrast to preserve boundary separation. A roughness change can look like a geometric change; avoid changing both at once when the audience needs to distinguish them. Keep glow outside the evidence-bearing boundary or account for its apparent expansion.

Compare the same geometry and camera states under a simple diffuse material and the intended reflective material; use the diffuse version to separate silhouette or intersection failures from highlight-driven apparent changes. Track identity with a stable surface coordinate or geometric feature, since a specular highlight can cross material points and must not become the persistent anchor.

## Carry identity across a cut

Track a focal region with a stable parameter coordinate, material landmark or explicitly selected domain location. When a form transforms into an unrelated object, define the correspondence or use a motivated cut. Do not promise conservation of count, volume, connectivity or physical energy unless the actual model enforces it and the claim needs it.

## Inspect concrete failures

| Failure | Repair |
| --- | --- |
| Surface crawls despite a stationary state | Freeze random seeds and sample noise in a stable coordinate space. |
| A contour is read as a trajectory | Separate field level from transport and label the representation when necessary. |
| Two forms merge only at low resolution | Refine the local sampling and compare boundary gaps. |
| Reflections hide the important crease | Widen the light, adjust roughness or lower exposure. |
| A model looks physically authoritative without evidence | Mark it as illustrative and remove unsupported quantities. |
| Every brief becomes the same metallic blob | Change the product relationship, representation and motion cause, or omit the technique. |

The SVG uses nested analytic radial contours to illustrate coherent deformation and a focal region. They have no calibrated physical interpretation. Its spacing, palette, contour count and composition are technical study choices, not production defaults.
