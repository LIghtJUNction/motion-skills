# Construction and light control

## Surface mapping

Attach every curve to a local surface before lighting it. A shell needs coherent continuity even when it is irregular. Preserve each curve's ID, path coordinate and deformation frame; random points floating in a volume do not provide these relationships.

The helper uses approximately even plane directions, a closed circle in each plane and three periodic changes along its normal. It normalizes the result onto a unit sphere and applies the ellipsoid's three axis scales. The three frequencies are 3, 7 and 13 cycles per curve. Small high-frequency displacement adds variation while the lower-frequency component controls the path.

The curves cross freely. They do not encode over-under weaving, collision or strand thickness. For woven structures, supply explicit strand order through `fiber-macro-worlds`. For other topologies, replace the mapping while retaining stable IDs and sampling.

## Helper contract

```js
buildFiberShell({ seed = 41, strands = 192, samples = 96,
  radius = 1, elongation = 1.35 })
phaseOffsetPulse(time, delay = 0, duration = 1)
```

| Field | Meaning |
| --- | --- |
| `seed` | Safe integer, normalized to unsigned 32 bits; equal arguments give equal buffers |
| `strands` | Integer from 1 to 4096; the number of closed curves |
| `samples` | Integer from 32 to 2048; segments per curve |
| `radius` | Positive base radius in caller-defined world units |
| `elongation` | Positive Y multiplier or positive `[X, Y, Z]` multipliers |
| `positions` | `Float32Array` of XYZ endpoint coordinates for non-indexed line segments |
| `colors` | Matching neutral linear RGB weights; apply a project-specific tint in the renderer |
| `strandIds` | `Uint32Array` with one curve ID per vertex |
| `sampleU` | `Float32Array` with each endpoint's normalized curve coordinate, from 0 to 1 |
| `axes`, `bounds` | Ellipsoid radii and measured output bounds |
| `segmentCount`, `vertexCount` | `strands * samples` and twice that value |

The helper rejects more than 500,000 segments and axes outside `1e-20` to `1e20` world units. These limits prevent invalid or disproportionate allocations; choose much smaller counts for a normal film. Increase curve sampling for close views instead of adding more fibers indiscriminately.

For strand `i`, segment `j` and endpoint `e` in `{0,1}`, the vertex index is `(i * samples + j) * 2 + e`. Its path coordinate is `(j + e) / samples`; its XYZ starts at three times that vertex index. Adjacent segment endpoints coincide. The final endpoint reuses the first position, so each curve closes exactly in the returned Float32 buffer.

Changing `strands` changes the distribution of plane directions. Hold the full configuration constant during a shot; do not use fiber-count changes as a continuous animation. Reveal existing segments or build an explicit transition between two populations.

## Two geometry examples

```js
const orb = buildFiberShell({ seed: 41, strands: 160, samples: 120,
  radius: 1.5, elongation: 1 });
const disc = buildFiberShell({ seed: 73, strands: 144, samples: 120,
  radius: 1.5, elongation: [1.3, 0.45, 0.9] });
```

Use the round form when enclosing a center explains the relationship. Use a compressed form when a layer, membrane or directional structure is meaningful. Treat both as geometry studies, not preset scenes.

For a Three.js adapter, attach `positions` and `colors` as three-component buffer attributes and use `LineSegments` with vertex colors. Set object transforms on a common parent. Line widths are renderer-dependent; use a tube or a screen-space line implementation for selected hero fibers when one-pixel lines are inadequate.

For a planar-to-volume transition, derive the planar point from `sampleU` and `strandIds`, then interpolate it with the stored shell endpoint. Keep the same arrays and vertex count. Repeated endpoints must receive the same deformation. Avoid a freshly generated random source at each frame.

## Emission and illumination

Separate three controls: visible core brightness, shell shading and light falling onto nearby surfaces. Ordinary emissive materials do not by themselves establish believable scene illumination. Pair the core with selected local lights or a documented authored lighting response. Limit the number of shadow-casting lights and let secondary bodies share simpler lighting.

Use different gains for the core and its environment light. A brighter inner body should reveal relevant nearby edges without turning every fiber white. Retain dark fibers, partly lit fibers and fine silhouette strands. Inspect a representative bright frame before applying bloom; then increase the halo only until it supports the luminous material.

`phaseOffsetPulse` returns `sin(πu)²` for `u = (time - delay) / duration` within the open interval `(0,1)`, and zero elsewhere. Its value and first derivative meet zero at both ends. It does not repeat, conserve energy or simulate propagation. Supply explicit delays to compose a light handoff; use an additional held state if the final light should remain on.

## Transparency, scale and camera

Prefer a small number of clearly separated layers over many overlapping transparent surfaces. Inspect near and far fibers through rotation; if sorting produces discontinuities, revise the representation, render order or material strategy. A depth-sorting defect is not a lighting effect.

Render a draft at the final output size. Fibers thinner than a pixel can shimmer as they move. Reduce density, emphasize selected thicker curves, increase capture resolution before downsampling or use an appropriate line renderer. Do not hide unstable detail with excessive blur.

Carry a recognizable seam, crossing or opening between whole-object and close views. Keep at least the relevant connected area in focus. Give the viewer an orienting view after an extreme detail when the spatial relationship becomes unclear.

For the final review, inspect equal timestamps for determinism, the brightest frame for material loss and full playback for temporal artifacts. Record the actual rendering method and review performed; a geometry check does not establish film quality.
