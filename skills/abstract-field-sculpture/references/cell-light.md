# Draw light with colored cells

Use a surface mosaic when the viewer should discover depth as color gives way to a connected dark shape. A single mark keeps its pigment. Changing how much of its tile it covers lets a whole group describe a moving light.

Start with the subject and a question. Can a narrow band of light describe a bend? Can one surface hide the next until the light clears an edge? Try a fixed view with the light moving. Add camera travel only if it reveals a relationship that the light alone leaves ambiguous.

Use a screen halftone for a backdrop that recedes behind type. Use discrete instances when the pieces themselves separate or assemble. Avoid a mosaic over text, fine evidence or a product finish whose exact appearance matters.

## Build the surface

1. Define the support, receiver, world units, camera and light path. Draw the opaque support in the gap color and keep it in the depth and shadow passes even where every mark disappears. A shared gap color can join the unlit side to the cast shadow. Check that the combined shape reads at thumbnail size.
2. Place sites in surface coordinates. Give each a stable ID and choose pigment by that ID. Keep a small set of distinct colors with enough contrast against the gaps. Test one pigment first. Color variation should help the eye follow returning marks.
3. Build a Voronoi cell around each site by keeping the points closer to it than to any neighbor. For gentle movement, let nearby sites share smooth periodic offsets with phase varying across the surface. Recompute shared boundaries at the current phase. Keep IDs and colors when neighbors change. Turn drift off for a rigid inlay.
4. Compute area in the surface chart, then map every corner onto the support and project with the scene camera. Curvature compresses marks near a silhouette. Subdivide long edges, clip to the visible surface and depth-test against other faces. Across a seam, keep corners close to their site and wrap the surface evaluation. On a finite plane, extend the field by two pitches around the crop before clipping.

## Make light change area

Use the same direction toward the light for surface incidence and cast visibility. For each cell, take the positive dot product of its unit normal and the unit direction to the light. Multiply by exposure, clamp to one and multiply by the fraction of the cell that sees the light and the maximum fill. This gives a design area fraction `A` in the flat chart. Scale corners around the site by `sqrt(A)` because halving both dimensions leaves a quarter of the area. Keep pigment opaque so the solid base color shows between marks.

Measure cast visibility over the full cell before shrinking it. A center-only test flips a whole tile when the shadow edge passes. For a directional light with vector `L` above a plane at `z = 0`, a blocker point `(x,y,z)` projects to `(x,y) - z * L.xy / L.z`. A light moving right casts the shadow left. Clip the footprint against each receiver cell and use its uncovered fraction. For holes, multiple casters, self-shadow or curved receivers, take stable area samples across each cell and test the actual light rays against the whole scene. Increase sampling until the boundary travels smoothly. Keep camera visibility separate.

### Portable implementation

[The module](../scripts/cell-light.mjs) uses no dependencies. Import it relative to the technique package root. This example returns the marks for an illustrative floor under a suspended triangular panel. The caller draws the solid objects and projects the returned polygons.

```js
import { createCellField, lightCell, planeShadow } from './scripts/cell-light.mjs';

const floor = createCellField({ columns: 32, rows: 24, seed: 31, drift: 0.12 });
const panel = [[9, 7, 4], [21, 9, 4], [16, 18, 4]];

export function marks(phase) {
  const angle = 2 * Math.PI * phase;
  const toLight = [Math.cos(angle), Math.sin(angle), 0.9];
  const visible = planeShadow(panel, toLight);
  return floor(phase).map(cell => ({
    id: cell.id,
    polygon: lightCell(cell, {
      normal: [0, 0, 1], toLight, visibility: visible(cell), exposure: 1.5,
    }),
  }));
}
```

- `createCellField` takes positive integer dimensions, an integer seed and drift from 0 to 0.2 cell pitches per axis. Construct once per chart. Call with phase in turns to get `{id, center, polygon}` cells. The rectangular pattern repeats in both axes. Coordinates are in pitches and corners may extend past the chart. When repeating a plane, translate both center and polygon before computing visibility and lighting for each copy. Repeating already shaded marks would duplicate the shadow.
- `lightCell` takes nonzero 3D directions in the same space, a visibility fraction (default 1), nonnegative exposure (1) and full-light area fraction `fill` (0.94). It returns 2D corners or an empty array in darkness. For a wrapped surface use its local normal transformed into the light's coordinate system. The fraction applies before perspective and any corner rounding.
- `planeShadow` takes the 3D vertices of one opaque convex caster at or above the receiver, in receiver pitch units, and a direction with positive z. Rebuild it per light or caster change. Its function returns the unshadowed fraction for a floor cell. It uses the projected convex hull, which fills any openings. Use ray visibility for an arch or lattice.

## Check the movement

Use seconds divided by loop duration for phase. Give the light and local drift whole cycles with independently chosen paths. For N frames render indices 0 through N−1 at phase i/N. Keep a separate sample at phase 1 for comparison. For reduced motion hold a legible oblique light and freeze the drift.

- Freeze the light. Follow neighboring colors through the drift and inspect seams. If the pattern swims across an edge, check the chart and depth ownership.
- Freeze drift. Trace the moving light, the shrinking marks on a bend and the shadow on the receiver. Watch one partly covered cell through darkness and back. It should recover its own pigment.
- Review the darkest silhouette, grazing edges and crop at delivery size. If a key face collapses to a flickering line, change the view or increase pitch. Supersample fine marks before downscaling.
- Compare positions, velocities, light and coverage across the wrap. Compare the last-to-first step with adjacent steps in both raw and decoded frames. If only the encoded boundary jumps, check keyframe quality and filtering before retiming the scene. Play multiple cycles at delivery speed.

Hand off chart dimensions, pigment assignment, seed, phase, camera, light path and visibility model. Choose the subject, palette, spacing, rhythm and sound for the brief. These controls describe illustrative shading and do not measure illumination.
