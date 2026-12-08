# Curve, frame and surface

## Own one geometric state

Store curve samples in a declared local coordinate system. Keep camera transforms separate from shape deformation so guides, surfaces and measurements remain aligned. Evaluate animation from an absolute time in seconds; avoid accumulating rotations or integrating frame deltas during offline capture.

Use matching sample counts and corresponding landmarks when interpolating between paths. Equal array length alone does not establish correspondence: align endpoints, bends and orientation before blending. Resample by arc length when equal travel speed matters.

## Carry the width direction

A transported frame has a tangent along the curve, a normal across the ribbon and a binormal perpendicular to both. Start with a deterministic normal perpendicular to the first tangent, then rotate it only as much as the tangent changes. Reproject after each step to control numeric drift.

The helper averages adjacent unit segment directions for interior tangents. It preserves the normal on a straight run, uses a deterministic convention at an exact reversal, and distributes the final orientation mismatch around closed paths. A sharp reversal remains a geometric cusp; smooth or redesign it when a continuous surface is required.

The initial normal uses the coordinate axis least aligned with the first tangent. During animation, keep the starting tangent within the same orientation region, transport a persistent reference frame yourself, or animate the entire object transform. Rebuilding independently while the starting tangent crosses an axis-selection boundary can change the ribbon's initial roll.

## Module interface

| Export | Contract |
| --- | --- |
| `transportFrames(points, closed = false)` | Return copied `points`, `tangents`, `normals`, `binormals`, cumulative `lengths`, `totalLength` and `closed`. Accept arrays of numeric triples, typed triples or objects with `x`, `y`, `z`. Preserve input sample count. Reject adjacent duplicates; accept a repeated endpoint for a closed path. |
| `ribbonBuffers(points, width = 0.3, twist = 0)` | Return `Float32Array` positions and normals with `Uint32Array` triangle indices. Create two edge vertices per sample. Measure width in path units and total twist in radians over cumulative arc length. Detect closed topology only when the last point exactly repeats the first. |
| `sampleCubicBezier(a, b, c, d, segments = 64)` | Return `segments + 1` points at uniform parameter intervals. This is not arc-length sampling. |

Use at least three distinct samples for a closed path. For `ribbonBuffers`, append a copy of the first point to close it. Integer full-turn twists align matching edge vertices at the seam; other twists leave unmatched edges. The helper does not build Möbius seam topology, caps, thickness, UV coordinates or intersection constraints.

The helper rejects non-finite inputs and coordinates that overflow the output position buffer. It does not certify a shape as collision-free. Avoid huge world coordinates or widths too small to survive Float32 precision; work near the origin and choose units appropriate to the object.

## Integrate with Three.js

```js
import * as THREE from 'three';
import { sampleCubicBezier, ribbonBuffers } from './scripts/curve-frames.mjs';

const points = sampleCubicBezier(
  [-2, -0.5, 0], [-0.9, 1.6, 0.4],
  [0.8, -1.2, -0.4], [2, 0.6, 0], 96
);
const buffers = ribbonBuffers(points, 0.28, Math.PI * 0.6);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(buffers.positions, 3));
geometry.setAttribute('normal', new THREE.BufferAttribute(buffers.normals, 3));
geometry.setIndex(new THREE.BufferAttribute(buffers.indices, 1));
const material = new THREE.MeshStandardMaterial({
  color: 0xd8dbde, roughness: 0.38, metalness: 0.15,
  side: THREE.DoubleSide
});
const ribbon = new THREE.Mesh(geometry, material);
scene.add(ribbon);
```

Keep the dependency version pinned in the consuming project. Reuse geometry attributes when the sample count is fixed; update their arrays and set `needsUpdate`. Recompute bounds after significant deformation or disable frustum culling only when the intended capture requires it. Dispose superseded geometry and materials.

## Expose the construction

Derive each guide from the same geometry. Connect actual Bézier handles to their anchors, draw a small subset of transported normals, or separate a surface from its control cage along one shared axis. If displaying curvature, calculate it from the curve; do not label arbitrary oscillating fins as curvature.

Use one primary contour and dimmer secondary geometry. Separate layers enough to show depth while retaining correspondence. Let the camera reveal the separation rather than hiding the subject behind guide planes. Remove guides before switching to a material-focused close-up unless their continued presence explains a specific property.

## Light and edit for readable form

Use a broad source to describe surface curvature and a restrained rim to separate dark edges. Keep bloom below the level that merges adjacent wires. A pale stage, matte study or saturated material may fit better than a dark technical view; choose from the intended subject and sequence.

Alternate whole, detail and spatial construction views only when each advances the explanation. For accelerating edits, shorten selected shot durations while preserving stable movement inside each shot. Give dense anatomy a longer hold than a familiar silhouette and reserve enough time for the final identity.

Check one nearly straight path and one spatially curved path before rendering a full film. Confirm finite buffers, perpendicular unit frames, valid indices and the intended seam. Then inspect actual rendered transitions for crossings, unexpected roll, flickering guides and lost anchors.
