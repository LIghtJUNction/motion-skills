# Sample a spring at any time

Evaluate position and velocity from a fixed initial state and elapsed time. Use
this helper for repeatable seeks, frame rendering, and playback at changing
frame rates. It solves a damped spring with a constant target during each motion
segment; it does not integrate one frame into the next.

Use the dependency-free [spring sampler](../scripts/spring.mjs). Resolve its actual package root through the director; standalone and bundled installations can live at different paths.

## Parameters

| Parameter | Meaning |
| --- | --- |
| `time` | Elapsed seconds since this segment began; negative values sample its initial state. |
| `frequency` | Positive natural frequency in cycles per second. Angular frequency is `2 * Math.PI * frequency`. |
| `dampingRatio` | Nonnegative damping ratio: `0` preserves oscillation, values below `1` oscillate with decay, `1` is critical, and values above `1` have two decaying modes. |
| `initial`, `target` | Initial position and constant target, in the same chosen units. |
| `velocity` | Initial velocity in those units per second; defaults to `0`. |

The return value contains `position` and `velocity`. Use finite numbers. The
helper rejects invalid inputs and states outside JavaScript's numeric range.
The natural frequency is not a prescribed number of visible bounces. Damping,
initial momentum, the observed interval, and contact rules all affect what is
seen. Even a critically damped spring can cross its target when given enough
initial velocity. Below critical damping, the oscillation frequency is
`frequency * Math.sqrt(1 - dampingRatio * dampingRatio)`.

Replace the import path with the resolved package's script before running this example.

```js
import { sampleSpring } from '/absolute/resolved-package-root/scripts/spring.mjs';

const state = sampleSpring({
  time: 0.24,
  frequency: 2,
  dampingRatio: 0.55,
  initial: 0,
  target: 1,
  velocity: 0,
});
// Map state.position to one chosen object property.
```

## Coordinate and event rules

Choose the coordinate convention before assigning velocity. In a world with
upward-positive height, a downward impulse has negative velocity. A canvas
usually places downward motion on positive screen y. Convert both position and
velocity at the rendering boundary, for example `screenY = floorY - height`
and `screenVelocityY = -heightVelocity`.

When the target changes, sample the old segment at the event time. Start a new
segment with that position and velocity, the new target, and elapsed time zero.
Store these event states so seeking backward resolves the correct segment.
Changing the original target on every frame changes the entire trajectory.

Treat ground contact as a separate constraint. A spring targeting the floor
can pass through it. Resolve contact at the collision time, apply the chosen
normal-velocity response, and start the next segment from the resolved state.
Use analytic contact events or a fixed simulation timeline when contact must
remain repeatable under arbitrary seeking.

## Squash without changing volume

For a three-dimensional object, keep scale factors positive and enforce
`scaleX * scaleY * scaleZ = 1`. Given vertical scale `scaleY`, set
`scaleX = scaleZ = 1 / Math.sqrt(scaleY)` when both lateral axes should expand
equally. Clamp the compression to a positive minimum before applying the
reciprocal. For a flat shape, preserve area with `scaleX * scaleY = 1` instead.
Keep the ground-facing pivot fixed during contact so squash does not move the
surface into the floor.

## Check the motion

- Compare the sampled velocity with a small central difference of position.
- Seek timestamps in different orders and verify identical states.
- Inspect the transition through damping ratio `1` and retain initial momentum.
- Inspect position and velocity against the chosen settling tolerance before applying any final clamp; preserve continuity at the clamp.
- Check collision and squash constraints separately from the spring response.

The helper uses cardinal sine near critical damping, and separated exponential
modes with `Math.expm1` for overdamping. These forms avoid cancellation around
critical damping and preserve slow relaxation at large damping ratios.
