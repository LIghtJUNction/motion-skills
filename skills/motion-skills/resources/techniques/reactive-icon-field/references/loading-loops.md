# Cyclic loading and state feedback

Use a compact repeating motion while a real operation remains active, or in an explicitly illustrative state model. Choose the motion from the operation's meaning and the available space. Omit it on idle controls, beside an already sufficient progress display, or where persistent motion competes with reading.

## Contents

- [Declare the state and its lifetime](#declare-the-state-and-its-lifetime)
- [Choose a mechanism](#choose-a-mechanism)
- [Build a shared motion state](#build-a-shared-motion-state)
- [Keep geometry connected](#keep-geometry-connected)
- [Make the repeat continuous](#make-the-repeat-continuous)
- [Use the portable helpers](#use-the-portable-helpers)
- [Review the actual size and lifecycle](#review-the-actual-size-and-lifecycle)
- [Adapt to a different subject](#adapt-to-a-different-subject)

## Declare the state and its lifetime

Name the target, start event, pending condition and supported terminal events before choosing a loop. Keep the process state authoritative. A cycle counts elapsed animation time; it supplies no completion fraction, audio measurement, physical simulation or proof of success.

Use `loading-feedback` or the existing `interaction-feedback` routing goal with inspected `feedback-events`. Include the observed or explicitly illustrative event contract, target identity and coordinate mapping in that asset. Keep planned events marked as planned until the contract is actually available.

Write these production inputs:

| Input | Meaning |
| --- | --- |
| `targetId`, `anchor`, `space` | Stable subject identity, attachment point and local coordinate system. |
| `state`, `start`, terminal events | When activity begins, remains visible and ends. |
| `period`, `offset` | Duration in seconds and phase offset in turns; choose them for the current task. |
| `path`, constraints | Where the subject travels and which relationships remain fixed. |
| trail history, sample count, extent | A bounded account of recent movement, sized for delivery. |
| accessibility mode | The static status and retained controls that replace travel. |

On completion, error or cancellation, stop the activity and display the actual result. A short handoff may sample the current pose and settle it into the result; do not reset to an arbitrary first frame or wait for another whole cycle before acknowledging the event. On interruption or retargeting, preserve the current state long enough to define a continuous handoff. Keep selection or result lifetime separate from decorative motion.

For reduced motion, retain a static status icon and readable text. A moving highlight is optional in normal mode; state meaning must survive its removal.

## Choose a mechanism

First explain the action in one sentence: which part moves, which path or constraint it follows, and which other part responds. Select one primary mechanism per compact indicator; combine mechanisms only when their relationship remains readable at the actual display size.

| Communication need | Motion construction | Constraint to inspect |
| --- | --- | --- |
| Ongoing circulation or repeated traversal | Move a head along a closed curve; add a quiet guide and a short time-sampled trail. For an open curve, declare an eased return or an invisible recycle. | Keep the head and trail on the same path. Uniform curve parameters do not necessarily give uniform distance per second. |
| Ordered work or a moving focus | Offset the activity of points, bars or contour segments by spatial order. Use cumulative path distance for outline travel. | Preserve a clear active region; do not present phase as measured task progress. |
| A signal spreading through a medium | Give position a phase delay: use a traveling wave for propagation or a standing wave for fixed endpoints. | Keep phase coherent across position, height and brightness; a synthetic wave must not imply recorded audio or telemetry. |
| A supported or elastic response | Swing around a fixed pivot, compress a spring with its endpoint, or rebound at a declared contact surface. | Preserve rod length, spring attachment and contact clearance. Use a periodic drive for a sustained loop. |
| A spatial relationship becoming visible | Rotate connected points or faces through one model transform, then project and depth-order them. | Draw edges from the transformed endpoints; preserve front/back order and perspective. |
| Reconfiguration of a structure | Fold around a shared edge, twist a connected strip, or change spacing between layers. | Keep the hinge and shared vertices identical; coordinate face orientation, overlap and shading. |
| Expansion or a response returning | Expand radial contours or alternate two response centers with staggered envelopes. | Recycle a ring only when invisible; keep the source anchor and phase relationship stable. |
| Parts joining, separating or changing outline | Couple separation with the visible bridge or envelope; interpolate outlines with stable point correspondence. | Sample outlines with consistent winding and correspondence. Avoid switching integer side counts or introducing a new contour at full opacity. |
| Local influence on a surface | Displace a mesh around a moving influence and smoothly reduce the effect with distance. | Keep distant geometry stable, bound displacement and derive the influence from the same state as its visible marker. |
| Search, scan or attention | Sweep a narrow region over a declared domain and let encountered marks respond to that same phase. | Keep decorative scanning distinct from verified detections; stop it when the underlying task ends. |
| Coupled motion or alignment | Derive several trajectories from a shared clock with deliberate ratios and offsets. | Keep links attached to their computed nodes. Repetition of one element does not establish a full-group repeat. |
| Visibility or directional light | Move an occluder over an intact silhouette, or update a directional ray construction from its geometry. | Use clipping or masks for occlusion; only claim optical accuracy when the actual model supports it. |

These are construction choices, not a required lineup, color scheme or page layout. A single small indicator can be sufficient. A comparison grid belongs to an explicit comparison brief; it is not the default product scene.

## Build a shared motion state

Use the production clock in seconds. For a period `T > 0`, phase origin `t0` and offset `o` in turns, compute:

```text
u(t) = mod((t - t0) / T + o, 1)
p(t) = path(u(t))
tail(j, t) = path(u(t - lag(j)))
```

Use a positive modulo, including for negative history times. Compute position, heading, attached geometry and trail samples from that state. Keep the camera and target transform shared by every attached layer. A clock origin is not a visibility gate: show this motion only when the real state is active. For a newly started operation, draw the head alone at zero age, then bound trail history by the elapsed active time. Repeated pending notifications for the same operation must not restart its clock.

Assign separate visual jobs to the layers. A low-contrast guide explains the spatial relationship; the active head or edge locates the present action; a tapering and fading trail explains the recent direction. Derive palette and contrast from the current design system. Keep essential edges crisp and apply any glow only to a bounded secondary layer.

Sample trails by elapsed time when they should show actual recent motion. If constant travel speed matters, parameterize the path by cumulative distance, or construct an arc-length lookup for a smooth curve. Record a deliberate acceleration profile when speed variation conveys an action. Equal phase increments on an ellipse or arbitrary spline do not imply equal distance increments.

For a wave, use `A * sin(2*pi*(u(t) - d / wavelength))` to travel in the positive distance direction. State the distance units and propagation direction. For endpoints fixed at `x = 0` and `x = L`, multiply an oscillation by a spatial envelope such as `sin(pi*x/L)`. Derive connected marks from this field rather than animating them independently.

## Keep geometry connected

Compute constraints before drawing the parts. For a pendulum in screen coordinates with positive y downward, use `x = pivot.x + length*sin(angle)` and `y = pivot.y + length*cos(angle)`. Draw the rod to that computed point. A periodically varying angle supplies illustrative motion; it does not establish a gravitational simulation.

Reuse a folding edge's endpoints for both neighboring faces. Compute a spring's end from its length and place the attached mass there. For no-slip rolling, couple traveled distance and rotation through `distance = radius * angle`, with the sign chosen for the coordinate system. Calculate link endpoints from node positions, never a second set of keyframes.

For projected geometry, transform shared vertices once. Sort or otherwise resolve depth before drawing, then apply the same occlusion rule to heads and trails. Verify a near/far crossing at close inspection: dimming a rear line alone does not prevent it from drawing through an opaque front face.

For shape changes, establish a shared contour parameterization before interpolation. Resample both outlines, align winding and choose correspondence from meaningful features. A mask that reveals an unchanged shape and a deformation that moves its surface communicate different actions; choose the construction that fits the intended state.

## Make the repeat continuous

Check the interval around every relevant wrap, including trails and delayed elements. A smooth closed path should match both position and velocity across its seam. Match opacity, scale, rotation, layer order and deformation as well. A polygon corner has an intentional directional break; round the geometry or slow the arrival when a smooth turn is required.

Use periodic functions or a repeating drive for sustained oscillation. A single damped spring restarted before it settles creates a discontinuity. For particle or ring recycling, make the instance invisible at the reset and keep the visible population bounded. For an open path, choose a continuous return trajectory or turn invisibly at a declared boundary.

Inspect finite differences on each side of a smooth seam. At a small time step `h`, compare the displacement before the wrap with the displacement after it. Use position and velocity tolerances appropriate to the actual display scale. A central difference at the seam can conceal a cusp; inspect the two sides separately. The helper samples paths but does not repair discontinuous paths or validate an entire rendered loop.

If several elements have different periods, inspect each local seam and the export boundary. A whole composition repeats only when all its time-dependent components return consistently. Do not infer a common period from one repeating element. Render a continuous export over `[0, duration)` so a duplicated endpoint does not add a hold at playback wrap.

## Use the portable helpers

Use [cycle-motion.mjs](../scripts/cycle-motion.mjs) for pure sampling without timers, browser dependencies or hidden integration state. Read the function comments for units and defaults. Keep state visibility, renderer choice and terminal transitions in the calling application.

| Function | Contract |
| --- | --- |
| `cyclePhase(time, clock)` | Return a phase in `[0, 1)`; `clock` contains `period`, `start` and `offset`. |
| `cycleSample(path, time, clock)` | Return `phase`, `position`, estimated `velocity`, `speed` and unit `tangent`. A stationary path has a zero tangent. |
| `cycleTrail(path, time, options)` | Add `history` in seconds and `samples` to the clock; return oldest-to-head samples with position, age, opacity and width scale. |
| `closedPolyline(points, phase)` | Traverse a closed polyline by cumulative distance. Preserve its authored corners. |
| `travelingWave(distance, time, options)` | Add `wavelength` and `amplitude` to the clock; return a traveling sine displacement. |
| `pendulumPoint(angle, options)` | Use radians, `pivot` and positive `length`; return the attached point in screen coordinates. |

These utilities calculate geometry. They do not supply a complete indicator design, physical simulation, task progress or visual acceptance. A `path` is a deterministic function from normalized phase to `{ x, y }`.

```js
import { cycleSample, cycleTrail } from '../scripts/cycle-motion.mjs';

// Values come from the current operation and authored geometry.
const clock = { period, start: pendingSince, offset: 0 };
const path = u => ({
  x: anchor.x + radiusX * Math.cos(2 * Math.PI * u),
  y: anchor.y + radiusY * Math.sin(2 * Math.PI * u),
});
if (state === 'pending' && !reducedMotion) {
  const head = cycleSample(path, seconds, clock);
  const age = Math.min(history, Math.max(0, seconds - pendingSince));
  const trail = age > 0
    ? cycleTrail(path, seconds, { ...clock, history: age, samples })
    : [];
  // Draw the guide, then the trail, then the head in this local space.
  // The caller retains a readable status and owns terminal handoff.
}
```

Keep drawing order, clipping, text, event ownership and reduced-motion behavior explicit in the caller. Use the same clock configuration for the head and its trail. Give trails a fixed sample budget and clamp their visible extent to the target region.

## Review the actual size and lifecycle

Review the complete encoded motion or running UI at its intended size, then inspect enlarged critical frames. Numerical checks cover sampling and geometry; complete playback, state changes and product fit require their own observation.

- At entry, confirm that the correct target acknowledges the actual start event.
- Across local turns, inspect connection endpoints, corners, fold hinges, front/back crossings and trail direction.
- Around loop joins, inspect several adjacent frames and one-sided velocities; include delayed elements and opacity resets.
- During terminal or interrupt events, verify an immediate truthful status and a bounded handoff from the current pose.
- At the actual display size, retain a single readable action, crisp essential geometry and text clearance.
- In reduced-motion mode, verify that status, keyboard focus and cancellation remain understandable without travel.
- On the target device, measure the chosen instance count and drawing cost. Share a frame clock, bound history samples, stop unnecessary offscreen work and release resources on removal. A source video's frame rate supplies no runtime performance evidence.

Keep authored motion parameters distinct from inferred source settings. A rendered reference exposes appearance; it does not identify the creator's software, rig or equations. For a methods update, publish only independently written methods and code. Keep source media, extracted frames, identifying observations and source timing records private.

## Adapt to a different subject

For a background file verification task, attach a restrained activity marker to the actual file row and keep the filename stable. Use the real pending and terminal events. Display a percentage only if the verifier exposes a meaningful measured fraction. Stop the loop when the verified result arrives, including when it arrives mid-cycle.

For a device connection task, choose a relationship between the actual endpoints. Use a bounded traveling response only while the connection is pending; retain a static state for connected, failed or cancelled outcomes. Derive the distance, direction and path from that interface rather than reusing a previous indicator's composition.

Write a production prompt with variables for `{operation}`, `{target}`, `{state-events}`, `{geometry}`, `{motion-mechanism}`, `{period}`, `{terminal-handoff}` and `{reduced-motion-state}`. Require a visible causal relationship and review at the intended display size. Decide the layout, subjects and palette for this product.
