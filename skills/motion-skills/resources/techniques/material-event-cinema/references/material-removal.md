# Remove stock while protecting the final part

Use `material-removal.mjs` for an authored transition from removable stock to a retained shape. It schedules sample ownership and fragment motion. It does not cut a watertight mesh, solve machining, conserve volume or validate a real manufacturing process.

## Prepare one material partition

Classify every stock sample once. `retained: true` denotes material belonging to the final part; `retained: false` denotes waste. Give each sample a unique ID and a position in the same model coordinate system. Sample density should follow visible detail at the delivery size, not an arbitrary particle quota.

```js
import { compileMaterialRemoval, sampleMaterialRemoval, removalEvents } from './material-removal.mjs';

const removal = compileMaterialRemoval({
  id: 'recess', start: 1, duration: 3, lifetime: 1.2, fade: 0.3,
  acceleration: [0, -0.5, 0],
  samples: [
    { id: 'wall', position: [1, 0, 0], retained: true },
    { id: 'waste-a', position: [0, 0, 0], retained: false, remove: 0.4,
      impulse: [0.2, 0.1, 0] },
  ],
});
const state = sampleMaterialRemoval(removal, 2.2);
const cues = removalEvents(removal);
```

`start`, `duration`, `lifetime` and `fade` use seconds. Start is nonnegative; duration and lifetime are positive. Fade lies between zero and lifetime. The shared acceleration uses the renderer's world units per second squared. Zero acceleration is the default.

For waste, `remove` is a progress in `[0, 1]`; compilation produces `removeAt = start + duration * remove`. Retained samples reject a removal progress or nonzero impulse. Keep the final-part classification separate from the authored removal front so changing the cut speed cannot erode the finished geometry.

Choose removal progress from a purposeful processing field: distance to a tool path, an exposed edge, a layer depth or another declared cause. Fixed per-sample irregularity may soften the boundary. Do not generate a new noise pattern each frame.

## Share the same handoff with solid geometry

`sampleMaterialRemoval(plan, seconds, sourceAt)` returns `{id, seconds, progress, samples}`. Each sample has one state:

| State | Render ownership |
| --- | --- |
| `retained` | Final solid; remains visible at every time |
| `attached` | Waste still belongs to stock; `seconds < removeAt` |
| `debris` | Detached fragment; `seconds >= removeAt` and age is below lifetime |
| `expired` | Draw nothing; opacity is zero |

Drive the solid mask from the identical removal-time field. At equality, stop drawing that waste region on the solid and start its fragment at the same position. A separate opacity wipe with unrelated timing can produce duplicate matter or a gap. The helper cannot inspect or correct a renderer's mask.

`progress` clamps the operation interval to `[0, 1]`; sample motion continues after its end until its lifetime expires. Every sample retains its ID. Its output includes `removeAt`, `age`, `position`, `velocity` and `opacity`. Fade uses a smooth curve over the final fade interval; expired samples hold their final position with zero velocity and opacity.

## Inherit the source motion

The optional pure callback `sourceAt(modelPosition, seconds, sampleId)` returns finite 3D `position` and `velocity` in world space. Its default is a stationary identity transform. Retained and attached material follows the source at the requested time. A fragment samples the source only at its own `removeAt`, even when rendering a later frame directly.

Give velocity in world units per second, including rotation and any time remapping. At release, fragment velocity is the source velocity plus the authored impulse. Thereafter use the declared constant acceleration. Position is continuous at release; nonzero impulse intentionally changes velocity. Keep texture coordinates and initial shape attached to the same material sample in the renderer.

The plan owns copied, frozen input vectors. Callbacks must not mutate them or rely on previously rendered frames. Render and scrub in arbitrary order with the same plan and callback.

## Derive sound from the operation

`removalEvents(plan)` returns waste-only landmarks sorted by `at`, then sample ID. Each entry has a unique `id`, `type: 'material-remove'`, `subjectId`, `sampleId` and absolute `at`. Recompute them from the plan after retiming.

For dense removal, group these landmarks into one continuous friction or granular passage. Use the rate or fraction of removed samples to shape intensity; sample count is an authoring representation, not physical mass or a loudness law. Reserve distinct accents for meaningful contacts or completions. Do not trigger a loud click for every visible grain.

## Inspect the result

- Check before the first removal, at release equality, during the densest interval and after the final residue fades.
- Compare the protected final silhouette before and after processing.
- Inspect the solid mask and fragments together for gaps or duplicate material.
- Verify arbitrary-time rendering against sequential sampling.
- Check the source transform, inherited velocity and declared impulse at a moving release.
- Review encoded sound separately from numerical event alignment.
