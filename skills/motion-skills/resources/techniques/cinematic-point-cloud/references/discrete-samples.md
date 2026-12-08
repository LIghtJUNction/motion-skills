# Discrete samples and finite instances

Choose the rendered unit from the meaning of the scene. A point can stand for a sampled surface, a semantic item or an explicitly illustrative construction unit. Keep that meaning stable through a transformation. Do not require a dense particle cloud when a few readable units explain the relationship better.

## Representation choices

| Unit | Coordinate owner | Useful distinction |
| --- | --- | --- |
| Colored spatial sample | Stable point ID in world or subject space | Position and color belong to a persistent sample |
| Camera-facing splat | Stable center plus a camera-oriented footprint | The projected footprint can rotate with the camera without moving its center |
| Instanced mesh | Stable center, orientation and bounded local geometry | Volume and orientation remain visible; account for occlusion and overlap |
| Pixel scene | Logical scene and explicit output grid | Use pixel-world-cinema when screen-grid quantization carries the style |

Use a precise rendering name. A square billboard is a billboard; it does not establish a trained Gaussian-splat representation. A collection following authored paths is an animation, not evidence of autonomous collective behavior.

## Preserve identity and material

Store the unit's ID, target correspondence, local orientation and material attributes independently. Generate them once or derive them deterministically from the subject. Decide whether color follows a unit, a fixed surface location or a domain value; changing its owner during a morph can create an unintended flash or a false data interpretation.

For finite units, check the path using their bounds rather than their centers alone. Add coherent clearance or reduce occupancy when units intersect. A swarm-like arrangement may remain a stylized illustration; do not claim collision-free or physically simulated behavior without checking it.

Sort translucent samples consistently for the chosen camera, or use a rendering method with a declared compositing rule. Keep alpha conventions consistent. Inspect the silhouette, overlapping layers and distant details at the delivered resolution before increasing density.

## Timing and handoff

Use the existing absolute-time morph clock. Preserve final positions, IDs, orientations and material ownership across a handoff. Change topology through a declared edit or a designed correspondence rather than randomly replacing the population.

For reduced motion, use a sparse settled arrangement or a small set of resolved states. Keep color meaning and identities stable. Compare the current plan with recent work: more units, different random seeds or a new silhouette alone do not create a product-specific argument.
