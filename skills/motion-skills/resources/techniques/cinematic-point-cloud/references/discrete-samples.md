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

## Shape a group through negative space

Start with the outline the viewer should follow. Many pieces can read as one gesture when they respond to the same change. Choose what moves and what stays fixed. A closing aperture can hold its outside diameter while the hole shrinks. A comb can bend around a spine while the gaps widen along one edge.

For an aperture study, place identical slats on fixed pivots. Rotate each from its local tangent toward the center by the same authored angle. Keep the camera and slat lengths fixed. The open area supplies the timing cue. Adjust the angle curve by watching the last visible gap, which can close well before the rotation ends. Inspect the center at delivery resolution for an unintended pinhole. Overlapping silhouettes are sufficient for a graphic study. Physical blades need a depth and clearance model.

For a changing population, keep stable IDs and give each member an active interval. Choose an entry or departure the viewer can track. Distinguish removal from occlusion, compression and camera scale. Lock the view and compare the group's occupied area, the scale of one member and the remaining gaps. A late arrival, a slow release or a quiet empty frame may finish the action. Keep only the beats that change the reading.

Compare the full composition with the secondary motion muted. If a simpler version preserves the intended tension and release, keep it. For reduced motion, use the clearest still or compare settled states.

## Depth and scale editing

Give finite geometry a hierarchy before increasing instance count. Assign a near layer to scale or occlusion, a middle layer to the recognizable subject, and a far layer to spatial context. These are editorial roles rather than mandatory equal-sized depth bins. A few bounded shapes may communicate depth more clearly than a uniformly dense cloud.

Make projected extent, movement and focus different for a reason. Near units can extend beyond the frame or become soft while a middle contour stays readable. Far units should not compete through excessive contrast or flicker. Derive positions and rotations from stable IDs; evaluate them from absolute time instead of reseeding at each cut.

Choose a real depth-of-field pass when continuous depth relationships matter. For a graphic approximation, composite separately rendered depth groups with declared blur and occlusion order. A blurred sprite is not physical depth of field. Inspect edges where near and far groups overlap; bright blurred foregrounds can obscure the intended focal contour.

Plan a scale jump as a camera move, an editorial cut or a registered crop. Declare which one it is. A whole field followed by a close view of one silhouette can share a contour family without preserving the same instance. If it is the same instance, retain its ID, orientation and source bounds across the change.

At each transition, give one camera or compositor ownership of the framing. Keep subject deformation secondary when a rapid distance change carries the moment. Check extended mesh bounds against the near plane; moving a center behind the camera must not create a stretched screen-filling artifact. Retain recognizable middle-distance poses between close passes.

For a montage handoff, pass focal screen position, projected extent, dominant direction and the identity relationship to the next passage. Use [graphic relay](../../palette-led-montage/references/graphic-relay.md) for a short image treatment. Do not automatically convert every edit into a particle explosion. For reduced motion, use resolved views and restrained cuts while preserving scale differences.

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
