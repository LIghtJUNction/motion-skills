# Character contact helper

Use [the dependency-free helper](../scripts/character-contact.mjs) to carry hand or foot targets with a moving support, change a prop's owner without a pose jump, solve a two-segment limb, and measure contact error. It supplies geometry for an authored scene. It does not solve forces, skinning, collisions, friction, joint-angle limits or character identity.

## Coordinates and time

Represent a rigid pose as `{ position: [x, y, z], rotation: [x, y, z, w] }`. The quaternion maps local directions to the parent frame; `compose(parent, local)` applies the local transform first. Use a right-handed frame and document the scene's up and forward axes. The helper assumes neither a global up direction nor a unit scale. Its contact-measurement default normal is local positive Y; pass another normal explicitly when needed.

Use one length unit throughout a scene and seconds for sample times. Quaternions are normalized on input. Scale and shear are unsupported: bake a character's dimensions before solving contacts, or convert points through the renderer's full transform system. Reflected or nonuniformly scaled frames need that renderer's geometry and normal transformations.

## API

| Function | Input | Result |
| --- | --- | --- |
| `rigid(position?, rotation?)` | Translation and quaternion | Validated pose; defaults to identity |
| `compose(parent, local)` | Two rigid poses | Combined pose |
| `inverse(pose)` | Rigid pose | Inverse mapping |
| `transformPoint(pose, point)` | Pose and local 3-vector | Parent-space point |
| `supportTarget(supportAt, localPoint, seconds)` | Pure pose function and a locked local anchor | Current world target |
| `captureAttachment(worldPose, parentPose)` | Both world poses at the binding event | Parent-local binding pose |
| `attachedPose(parentPose, binding)` | Current parent world pose and captured binding | Prop world pose |
| `twoBoneIK(options)` | Root, target, pole and two positive lengths | Joint/end positions and reach diagnostics |
| `measureContact(samples, options?)` | Actual and target positions over one contact interval | Per-frame residuals, summary and explicit tolerance checks |

All functions return new values. No frame history, random seed, external package or repository-root lookup is required. Use the same event time and captured binding when evaluating frames in any order.

## Carry a planted foot

```js
import { rigid, supportTarget } from '../scripts/character-contact.mjs';

const supportAt = t => rigid(
  [0.15 * t, 0, 0],
  [0, Math.sin(0.08 * t / 2), 0, Math.cos(0.08 * t / 2)],
);
const footAnchor = [0.2, 0, -0.1];
const targetWorld = supportTarget(supportAt, footAnchor, 1.25);
```

Capture `footAnchor` in the support frame at touchdown. Keep it fixed through the planted interval, then author a separate swing trajectory after release. Solve pelvis balance and the limb toward `targetWorld`; do not freeze the foot in world space while its support moves. A contact target is a desired position. Measure the rendered rig's actual sole or fingertip separately.

## Transfer a prop between owners

```js
import { captureAttachment, attachedPose } from '../scripts/character-contact.mjs';

const binding = captureAttachment(propAt(grabTime), handAt(grabTime));
const heldWorld = attachedPose(handAt(time), binding);
const releaseWorld = attachedPose(handAt(releaseTime), binding);
```

Evaluate both poses at the declared `grabTime`; store the binding as event data. Do not recompute it from each current frame. At release, use `releaseWorld` as the new free-motion or support-motion initial pose. To place the prop onto another moving surface, capture a new binding using `releaseWorld` and that surface's pose at the same time. Exactly one owner drives the prop per interval. Blend reach and grasp poses before attachment; this helper's pose continuity does not supply correct finger contact or velocity continuity. For a moving release, pass the actual linear and angular velocity to the next motion model.

## Solve a two-segment limb

```js
const pose = twoBoneIK({
  root: [0, 1.5, 0], target: [0.6, 0.7, 0.1],
  pole: [0, 1, 1], upper: 0.55, lower: 0.50,
  bendHint: [0, 0, 1], aimHint: [1, 0, 0],
});
```

`pole` is a world-space point on the intended elbow or knee side. `bendHint` and `aimHint` are world-space directions used only when a pole or target is degenerate. The result provides `joint`, `end`, `reachable`, `targetDistance`, `reachedDistance`, `error`, `bendDirection`, `bendNormal` and `usedFallback`. Targets outside the limb's reach are clamped to its geometric reach interval and retain a nonzero error. Equal-length limbs may fold back to the root. Zero bone lengths, zero hints and invalid numbers are rejected.

Choose the pole from the character's anatomical frame and animate it continuously with the body. Keep it away from the shoulder-to-target line. The deterministic fallback prevents invalid coordinates; it is not an artistic solution for a pole crossing that line. Reposition the pole or adjust the body when the result flips or reports `usedFallback`. Inspect joint limits, elbow/knee silhouette, twist and mesh deformation in the actual renderer. Reposition the root, shorten the reach or use another grip when `reachable` is false.

## Measure a contact interval

Supply samples with strictly increasing times:

```js
const samples = times.map(time => ({
  time,
  support: supportAt(time),
  targetLocal: footAnchor,
  actualWorld: rigAt(time).leftSole,
}));
const report = measureContact(samples, {
  normalLocal: [0, 1, 0],
  maxPositionError: 0.003,
  maxGap: 0.002,
  maxPenetration: 0.001,
  maxSlip: 0.004,
});
```

These values illustrate a scene measured in metres; select tolerances from its scale, intended material and delivery framing. Transform the actual point back into the current support frame, then compare it with the declared local target. A world-frozen foot on a moving floor therefore produces error. `gap` is positive separation along the local normal; `penetration` is separation in the opposite direction. `positionError` includes all axes. `tangentError` measures lateral offset; `stepSlip` measures tangential residual change since the previous sample. `totalSlip` accumulates that travel, and `slipSpeed` divides each step by its sample interval. Changing the intended target is subtracted from this measurement; use one fixed anchor for a locked contact and inspect any authored target movement separately.

The result contains `frames`, `summary`, `checks` and `withinTolerances`. No supplied limits yields `withinTolerances: null`. Supplied limits check only their named quantities. Include `maxPositionError` to catch a constant lateral offset, and `maxPenetration` to catch sinking below a surface. Start a new interval at a contact release or rebind. Dense samples around touchdown and release detect errors that sparse samples miss; the result covers sampled frames only. Check foot orientation, sole area, collision surfaces and contact shadows separately.

Run the geometric regression checks with:

```bash
node --test path/to/package/scripts/character-contact.test.mjs
```

Numeric success concerns the declared points and intervals. Review the final encoded character, skin, prop and scene to judge visible contact and performance.
