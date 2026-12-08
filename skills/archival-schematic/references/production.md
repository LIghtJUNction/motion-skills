# Plate, mechanism and camera

## Visual grammar

Give primary contours the strongest line weight. Use lighter construction lines to reveal centers, axes or hidden relationships only when those relationships matter. Cross-hatching may convey surface direction or depth, but should not obscure moving contacts. Place annotation leaders with an unambiguous endpoint.

Choose the paper's color, edge treatment and wear from the communication goal. Uneven tone can suggest an archival object; heavy stains and fake handwriting reduce legibility. Author all drawing content for the current product. A modern technical plate can use the same motion grammar on a clean ground.

Use approximately 1–3 delivered pixels for a main contour as an initial range, with larger weights for small-screen delivery. Set secondary lines by visible hierarchy, not a fixed opacity. Test small labels at the actual output size.

## Coordinate and state contract

| State | Unit or space | Ownership |
| --- | --- | --- |
| Component mesh or paths | Declared physical units or illustrative units | Component |
| Joint pivots | Parent-local coordinates | Constraint graph |
| Rotation and translation | Radians and declared units | Shared mechanism state |
| Line and hatch geometry | Component-local coordinates | Drawing treatment |
| Annotation endpoint | Component-local or explicitly page-fixed | Annotation |
| Paper texture | Page UV or page coordinates | Document |
| Time | Seconds | Scene clock |
| Projection | Delivered pixels | Camera |

For a simple hinge, transform a local point around pivot `c` with `c + R(theta) * (p - c)`. Apply the same transform to its outline, shading, attached hatch and anchored annotation point. Independent keyframes for each rendering pass tend to drift.

For a slider, use its declared axis vector and displacement. A constrained linkage may require solving several joints together. Use a checked model or choose explanatory held states if a trustworthy solver is unavailable. A collision-free illustration is still a declared illustration.

## Build the explanation

1. List the components and the one relationship each should explain. Remove parts whose only purpose is visual complexity.
2. Create an uncluttered reference view. Use a separate close-up for a crowded joint rather than shrinking every label.
3. Animate the constraint model without paper, hatching or depth effects. Verify contact and meaningful order.
4. Generate outline and shaded views from the same state. Keep persistent feature IDs through any treatment change.
5. Place annotations in their intended reading states. Decide whether a label is fixed on the page or follows the subject.
6. Add restrained surface treatment and a camera path. Recheck narrow clearances and text in motion.

A suggested 0.6–1.8 second movement can reveal a small part, followed by a hold derived from the displayed information. Tune both for the concept and audience. Do not schedule every mechanism identically.

## Assembly and exploded views

Represent an exploded offset separately from the operational joint state. Keep the offset along a meaningful assembly or inspection direction. Do not imply that a part detaches in real use merely because it is displaced for explanation.

Pass the final offset and mechanical state to the next shot. Before returning to an assembled state, clear overlapping leaders and preserve the focal component. A view can remain sectional or partially displaced when that is the useful final result.

## Document navigation

Let one camera own page travel, zoom and perspective. Keep the page's local texture fixed as it moves. Use projected component landmarks to carry context into details. Perspective is optional; an orthographic plate often makes alignment clearer.

Change focus through contrast before moving the whole page. Avoid automatic faux page turns between unrelated facts. If a new page is needed, preserve the conceptual heading or common component so the change has an editorial reason.

## Inspection and reduced motion

Inspect largest rotations and offsets, occlusions, annotation crossings and the final reading pose. Freeze the mechanism while moving the camera to find detached line or paper passes. Freeze the camera while stepping the mechanism to find inconsistent joints.

For reduced motion, choose held configurations and clearly marked arrows. Keep component identifiers, relevant constraints and final state visible. Show a plain drawing when motion adds no understanding.
