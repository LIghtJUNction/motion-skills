# Implementation

## Keep visual channels independent

Treat the boundary as context, scalar color as state, and directional marks as transport. Select a palette from the product identity and scalar meaning. Use a sequential palette for one-way magnitude and a diverging palette only when a meaningful center exists. Keep a visible unit/range label when the audience must interpret values. Use an explicit neutral treatment for missing or out-of-domain data.

Normalize with a fixed range:

```text
unit = (value - minimum) / (maximum - minimum)
```

If values exceed the display range, disclose saturation or expand the range consistently for the whole sequence. Do not silently renormalize every frame; that can make an unchanged state appear to improve. A color field and a smooth path do not prove a physical or operational model is correct.

## Advance one model clock

Keep the integration step independent of the output frame rate. Build a deterministic state cache at a declared model step, then render from that cache. Map all layers to the same model time. Never advance a simulator by an assumed frame interval while the actual export skips or duplicates frames.

For a velocity field `v(x, y, t)`, midpoint stepping evaluates direction at the half step:

```text
v0 = v(p, t)
mid = p + dt * v0 / 2
pNext = p + dt * v(mid, t + dt / 2)
```

This is a numerical approximation, not a guarantee of accurate transport. Reduce the step and compare results when fidelity matters. Cache preparation must use the same step and seed for repeatable exports. Velocity uses domain distance per model-time unit; convert to screen pixels only when drawing.

## Respect the domain

Clip the scalar field and traces to valid geometry. Define what happens at solids, entrances, exits, and missing samples. The helper only supports a rectangular outer bound and stops particles that leave it; it does not solve collision, diffusion, pressure, heat, or conservation. Its velocity callback must also cover the midpoint stencil just outside that outer bound. Supply a model-aware boundary handler if the field is undefined there. Clip boundary-crossing trail segments when rendering. For an irregular solid or mask, use a model-aware integrator rather than allowing a midpoint step through the obstacle.

Seed particles once with persistent ids. Respawn only under an explicit inlet/lifetime rule; do not randomize positions each frame. Keep trail length in model time. If changing the seed changes the claim, the scene is relying on incidental visual density rather than adequate evidence.

## Compose evidence

Use the same scalar range, unit scale, elapsed time, and geometry framing across comparative views. Mark the intervention interval and keep observing afterward when delayed or transient effects matter. Readouts and charts must come from the state/data, not independent animation curves. Show both an early effect and a later result if their difference affects the conclusion.

An abstract field can communicate a metaphor when labeled as an illustration. Do not attach real-looking temperature, throughput, speed, or percentage figures to an arbitrary flow animation. For a discrete transfer, explicit paths and event tokens may be a better representation than a continuous field.

## Paired encodings of one field

A plan view and a height surface can answer different questions about the same scalar field. Treat them as linked encodings of one state, not independent experiments. Use both only when the second view clarifies a relationship that one view leaves ambiguous.

Evaluate each domain sample once at the chosen model time and retain its identity, coordinates and value for both views. If their tessellation differs, share the declared interpolant and missing-data policy. Changing projection must not change the field or silently apply another smoothing pass.

Use the existing fixed color normalization and [surface displacement mapping](surface-response.md). State the correspondence between color and height, including baseline, sign and any geometric exaggeration. A saturated color may coexist with an unclipped height only when that distinction is explicit. Keep invalid samples identifiable in both encodings.

When demonstrating a filter or parameter change, compute both views from the resulting field. Independently blurring the image and easing the surface can create a persuasive but numerically inconsistent relationship. Claims about conserved mass, variance or extrema require checks of the underlying values; a smoother appearance establishes none of them.

At an early, transitional and resolved state, trace several domain samples through both views and compare their values with the declared mappings. Check boundaries and clipped values as well as the peak. A scalar-only presentation is sufficient when no transport model exists; adding tracers would introduce another claim.

## Pure module

Import [field-flow.mjs](../scripts/field-flow.mjs) in the renderer or preprocessing step. It has no palette, rendering engine, package imports, current-time lookup, or global random state. Bounds use `{x0, y0, x1, y1}` with increasing finite endpoints.

| Export | Signature and behavior |
| --- | --- |
| `normalizeFieldValue` | `normalizeFieldValue(value, {min, max})` returns `{unit, clipped}`. Require `max > min`. Clamp the unit to `[0, 1]`; the caller must disclose clipped values when relevant. |
| `seedParticles` | `seedParticles({count, bounds, seed = 1})` returns deterministic `{id, x, y, age: 0, active: true}` entries. Require a nonnegative integer count and integer seed. |
| `advectParticles` | `advectParticles(particles, velocity, {time, dt, bounds})` returns new particle objects with midpoint-integrated positions, `previous`, age, and active state. `velocity(x, y, t)` must return finite `[vx, vy]`. Require nonnegative `dt`. Keep ids; do not mutate the input. Mark particles leaving the rectangular bounds inactive. |
| `buildFlowCache` | `buildFlowCache(particles, velocity, {startTime = 0, duration, dt, bounds})` returns snapshots `{time, particles}` including the initial state and exact final time. Require nonnegative duration and positive `dt`; use a shortened final step when necessary. |

```js
import {seedParticles, buildFlowCache} from './scripts/field-flow.mjs';

const particles = seedParticles({count: tracerCount, bounds: domainBounds, seed: shotSeed});
const cache = buildFlowCache(particles, velocityFromModel, {
  startTime: modelStart,
  duration: modelDuration,
  dt: modelStep,
  bounds: domainBounds
});
```

The caller supplies the model and rendering policy. A cache contains all particle snapshots; bound particle count and step count to the production's needs. For long simulations, stream snapshots or cache only the fields needed for drawing. Uniformly resampling cached positions is an approximation; render an exact cached state when validating numerical values.

## Failure checks

| Symptom | Repair |
| --- | --- |
| Beautiful flow with no explanation | Name the scalar/vector meanings or remove the layer. |
| A boundary moves but particles ignore it | Update the field/model boundary; do not cover the mismatch with blur. |
| A field improves while values do not | Freeze normalization; check signs and legends. |
| Export speed changes particle paths | Integrate on a fixed model clock, then render. |
| Dense trails hide the object | Shorten trail history or lower seed density. |
| Transient change is presented as lasting | Keep the observation phase and show its later state. |
