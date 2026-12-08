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

## Glyph units

### Cellwise marks

A two-dimensional lattice needs no 3D point cloud. Keep its origin fixed and each cell's mark code, orientation or local path parameters separate from its center. Choose an original vocabulary; a finite codebook and a continuously varying path are different constructions. Declare spatial modulation when neighboring cells should form coherent bands or contours; decorative modulation does not establish measured flow.

For discrete selection, define thresholds and boundary behavior. Check near-threshold cells for repeated switching, disappearing connectors and abrupt ink-coverage changes. Choose local rotation, compatible path morphing or deliberate replacement according to the mark's geometry. Keep stroke weight and luminance consistent enough that code changes do not accidentally suggest magnitude changes.

Inspect selected cells, their neighbors and the complete pattern at the smallest encoded delivery size. Reduce unresolved vocabulary or density before adding blur.

### Shaped text runs

Shape and measure complete language runs before placement. Keep `sampleId` separate from `textRunId` and source-cluster mappings. Cache resolved fonts, glyph positions and complete bounds; changing text, font or shaping settings requires an explicit new text state. Do not estimate width from character count or split a shaped cluster to fill a cell.

Declare the [configured shaping scale](https://harfbuzz.github.io/harfbuzzjs/classes/index.Font.html#setScale). Normalize advances, offsets and outlines into a common em coordinate system once, then choose world units per em; raw font units and shaping output are not automatically interchangeable.

Choose a stable surface-tangent frame or an explicit camera-facing policy. Resolve degenerate tangents, seams and backfaces deliberately. Test complete run bounds at near-plane crossings and clip the actual glyph quads or outlines; clamping a sample center's projection denominator does not clip an extended word. Supply a glyph-capable renderer rather than assuming the point/edge helper implements text units.

Separate decorative text material from essential copy. Review incidental meanings and retain required language in an undistorted reading layer or readable surface view using [existing reading guidance](../../soft-type-reveals/references/timing.md). Inspect accents and complete runs, then review encoded playback for crawling or merged strokes. Decorative repetition establishes no corpus distribution or measured quantity.

## Timing and handoff

Use the existing absolute-time morph clock. Preserve final positions, IDs, orientations and material ownership across a handoff. Change topology through a declared edit or a designed correspondence rather than randomly replacing the population.

For reduced motion, use a sparse settled arrangement or a small set of resolved states. Keep color meaning and identities stable. Compare the current plan with recent work: more units, different random seeds or a new silhouette alone do not create a product-specific argument.
