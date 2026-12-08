# Staggered folding swarms

Use this method when a family of thin forms should open, close, travel and remain recognizable as a coordinated group. Let a shared geometric action carry the passage: needles spread into fans, delimiters open around a payload, folded marks expose a surface, or a sparse field becomes a canopy. Choose the actual subject and its meaning from the brief.

## Separate observation from the proposed mechanism

Record the reference's silhouette, attachment points, depth ordering, direction changes and opening phases before choosing software. Long diagonal tethers, phase-shifted unfolding and coordinated sway are observable relationships. A particular solver, physical material or production application needs separate evidence. Keep added language substitutions, cuts and formulas identified as the new film's design.

Preserve the relationship that made the reference effective while inventing the subject. A shared blue palette alone does not transfer opening, attachment or group rhythm. Conversely, a different palette may retain the complete motion idea. Do not make an inspected continuous scene into a claimed reference for fast cutting.

## Give every instance stable state

Assign a stable ID, local hub, rib order, rest transform and phase delay to each object. Compute each frame from absolute seconds. Keep object-scale fold state, group drift, camera projection and text layout independent; a fold should remain identifiable while the group changes direction.

Attach each tether to the transformed hub using the same current world transform. Give its other endpoint a declared moving or fixed world anchor. Draw the line behind the object when the projection requires that relationship. Avoid independently animated screen endpoints: the attachment becomes visibly detached when the object turns.

Use a shared low-frequency drift or sway with bounded per-object deviations. Preserve some coordinated change of direction. A constant conveyor can serve a different brief, but it loses the reference's suspension and collective breathing. Assign depth through scale, overlap and a limited contrast hierarchy; keep the primary silhouette stronger than the distant instances.

## Construct one fold, then phase the group

Use [folded-swarm.mjs](../scripts/folded-swarm.mjs) for a pure thin-fan primitive and a periodic phase envelope. The helper does not simulate cloth, choose a camera, attach tethers or draw text.

```js
import { phaseState, canopyGeometry } from '../scripts/folded-swarm.mjs';

const state = phaseState(seconds, {
  delay: instance.phaseDelay,
  openAt: 0.2, openFor: 0.8, holdFor: 1.2, closeFor: 0.8, cycle: 4,
});
const geometry = canopyGeometry(state.open, {
  radius: 1, ribs: 12, sweep: Math.PI * 1.05, depth: 0.3,
});
```

Treat these values as a unit study. Choose the production times and dimensions from the shot. Delays change phase; they do not require additional copies of a timeline. Choose a nonrepeating end state in the scene when the film must refold, clear or hold open instead of looping.

| Function or field | Contract |
| --- | --- |
| `phaseState(time, options)` | Seconds throughout; returns `{open, phase, localTime}`. `open` stays in `[0,1]`; phases are `waiting`, `closed`, `opening`, `open`, `closing`. |
| `delay` | Global onset for this instance. Before it, the instance remains closed. |
| `openAt`, `openFor`, `holdFor`, `closeFor`, `cycle` | Local closed lead, opening duration, open hold, closing duration and repeat period. The sequence must fit the period. Cubic easing gives zero endpoint velocity. |
| `canopyGeometry(open, options)` | Clamp a finite opening value to `[0,1]`. Return `{hub, points, ribs, vertices, triangles}` in caller-selected distance units. |
| `radius`, `sweep`, `depth` | Positive radial extent; total sector angle in radians; nonnegative bulge divided by radius. `depth` is a shape ratio. |
| `ribs` option | Integer number of ordered rib polylines; each has nine samples, including the shared hub. |
| `points` | Ordered rim positions, one per rib; each position is `[x,y,z]`. |
| `vertices`, `triangles` | Shared hub plus sampled rib vertices and stable triangle indices. Coordinates use local `+x` right and `+y` down. |

At zero opening, all ribs collapse along local `+y` into a needle. The faces have zero area at that endpoint. Render a line or closed silhouette there; omit a surface-normal calculation until the area is useful. At full opening, the fan spreads through the requested sweep and bows along `z`. This is an authored thin surface; call it a curved fan unless the production adds the geometry and evidence needed for another material claim.

Keep rib and vertex counts unchanged across a fold. Use the same coordinates for filled sectors, contours, attached marks and projected guide lines. Map any text surface from its authoritative layout and restore an undistorted reading pose before its content becomes necessary.

## Stage the group as a composition

Choose a density hierarchy: a readable foreground form, a small related group and a quieter distant field. Leave space along the direction of travel so the next opening has room. Let phase variation reveal structure through overlap; do not assign independent random motion to every property.

Alternate concentrated opening with sparse recovery. Change scale or viewpoint when it reveals a different relationship, such as a fan becoming a bracket pair around a literal. Preserve a hub, focal position or motion vector at the join. Let object identities persist through a continuous transformation; declare a cut when the incoming content is a different object.

For code or formula material, read the text package's [polyglot output method](../../soft-type-reveals/references/polyglot-output.md). Give the geometry ownership of folds and the text package ownership of exact glyphs. Keep a stable output payload through language substitutions.

## Acceptance

- Inspect the first opening, widest form, strongest overlap, direction reversal, refold and exit at delivery size.
- Check hub/tether coincidence after all transforms and the same rib identity across adjacent states.
- Check the closed endpoint separately from the thin surface; zero-area faces must not create invalid normals or flashes.
- Compare foreground and background at mobile viewing size. Remove unresolved ribs before adding glow or blur.
- Inspect the group's whole movement and at least one individual object. Stable geometry alone does not establish visible continuity.
- For reduced motion, hold a sparse open composition and use one gentle coverage reveal; omit rapid camera turns and repeated folding.

Omit this method when the subject needs an inflexible mechanical part or a dense code explanation with uninterrupted reading. A flock of folding copies can obscure both tasks.
