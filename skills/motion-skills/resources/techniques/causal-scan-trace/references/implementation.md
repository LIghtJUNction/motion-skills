# Implementation

## Coordinate and clock rules

Use domain coordinates for the operation and screen coordinates only for drawing. Let `q(t)` be the current domain position, `a` the fixed probe's screen x, and `s` the number of pixels per domain unit:

```text
x(u, t) = a + s * (u - q(t))
outputHead(t) = [a, mapOutput(result(q(t)))]
```

Keep the input row and output history on the same `q(t)`. For a recorded time series, `q(t)` must come from its timestamps. For an explanatory spatial sweep, a constant domain speed is usually clearer than easing. For a travelling-probe variant, keep `x(u)` fixed and move the probe to `x(q(t))`; do not move both the probe and world accidentally.

Choose the actual operation. A weighted local total, a discrete count, and a boolean detection have different result rules. The included integral helper approximates a continuous unweighted total; it is not a general model of the product. Define the model before selecting a helper. Divide by the window width only when the desired quantity is an average.

## Preserve data behavior

Use linear interpolation only for values for which a straight transition between samples is defensible. Use step interpolation for state changes or event counts. Keep missing intervals as visible gaps; split the input sample array at each gap before calling the helper. Never interpolate across missing evidence, discontinuities, or a change of units merely to keep a line smooth.

Reveal only the trace up to the current position. Do not show a future result unless explicitly presenting a forecast. Clip history at the panel boundary, keep the newest head prominent, and derive highlights from the same local state as the result. A graphic may illustrate a dependency; it does not establish real-world causation without an appropriate model or experiment.

## Change modes without resetting attention

Carry the probe identity and alignment into the next mode. Bring the next input domain into view, update its label at the point it becomes active, and retain or deliberately clear history according to the domain meaning. Crossfade an explanatory caption after the changed behavior is visible. Do not morph one measured series into another and imply that the intermediate values were observed.

A phase boundary can be quick while the result remains readable. Treat an orientation interval, a sweep, and a result hold as adjustable allocations, not mandatory scenes. If a product is understood better by one event than a sweep, end after that event.

## Derive several outputs from one state

When one operation has several meaningful outputs, evaluate the shared domain state once and derive each output from it. For state `z(q)`, define each value as `y_j(q) = f_j(z(q))` and map it into its display space with an explicit transform `T_j`. Bind every output head, connector and revealed history to the same `q`; do not animate the channels with independent tweens.

Declare each channel's identity, units, evaluator, bounds and evidence status. A shared color or line pattern may connect an input component to its output; reserve that encoding for the relationship. Use separate scales when the quantities differ. Different projections or derived quantities must not appear to be independent measurements.

Reveal each channel only through the current domain position, preserving discontinuities and missing values. At a pause, boundary or mode change, check all channels against the same source state. Keep the camera settled while the viewer learns the coupling. Choose output count, geometry and explanation order from the product; no particular driver shape, projection plane, color pair or simultaneous entrance is required.

## Pure module

Import [scan-trace.mjs](../scripts/scan-trace.mjs) into any JavaScript renderer. All coordinates and units belong to the caller. The module has no palette, canvas size, clock source, random source, or hidden mutable state.

| Export | Signature and behavior |
| --- | --- |
| `scanState` | `scanState({time, start = 0, duration, from, to})` returns `{progress, position, done}`. Clamp progress to `[0, 1]`; require a positive duration and finite values. Use the caller's clock. |
| `probeX` | `probeX(domainX, {position, anchor, scale})` returns `anchor + scale * (domainX - position)`. Require a positive scale. Use pixels consistently or use normalized coordinates consistently. |
| `traceUntil` | `traceUntil(samples, position, {mode = 'linear'} = {})` returns new `{x, y}` points up to the position. Require finite, strictly increasing sample x values. Use `'step'` to insert vertical jump segments. Never extrapolate before or after the supplied domain. |
| `integrateWindow` | `integrateWindow(sample, position, width, steps = 64)` returns a trapezoidal approximation over `[position - width/2, position + width/2]`. Require a finite callback result, nonnegative width, and positive integer steps. Increase resolution and check convergence when quantitative accuracy matters. |

```js
import {scanState, probeX, traceUntil} from './scripts/scan-trace.mjs';

const state = scanState({time: elapsed, duration, from: domainStart, to: domainEnd});
const visible = traceUntil(recordedSamples, state.position, {mode: 'step'});
const projected = visible.map(p => ({
  x: probeX(p.x, {position: state.position, anchor: probePixelX, scale: pixelsPerUnit}),
  y: mapOutputToPixels(p.y)
}));
```

Supply the variables from the production's data and geometry. This is a wiring example, not a ready-made storyboard.

## Failure checks

| Symptom | Repair |
| --- | --- |
| Input and result drift apart | Derive both from one domain position; remove independent tweens. |
| Motion looks smooth but values are wrong | Preserve sample semantics; remove easing from evidence. |
| Viewer chases two moving targets | Fix the probe/head or use one travelling anchor. |
| Formula dominates the message | Show the local operation first; retain only terms needed to understand it. |
| Timeline jumps on a mode change | Declare the new domain or preserve continuous world coordinates. |
| A trace continues after the data ends | Stop at the final observation; label any continuation as a model. |
