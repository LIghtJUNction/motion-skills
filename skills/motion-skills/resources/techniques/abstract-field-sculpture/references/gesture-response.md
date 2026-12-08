# Gesture-driven material previews

Make a visible action explain a material change. Use this mechanism when continuous controls, brush contact or multiple inputs are the subject. A static material portrait needs no pointer. A data-driven field should retain its actual model and measured delay instead of adopting this illustrative response.

## Separate the input, state and appearance

Name the property being changed and its useful outcome before choosing the material. A pressure control can change an authored contact patch; two gestures can leave independently fading light paths. Choose different domain geometry, action topology, camera and ending for each communication problem. Do not repeat a circular glowing trail whenever a brief mentions interaction.

Assign three owners: the UI or capture owns input events, the field owns persistent state, and the renderer owns appearance. Give the camera one owner across all three. Share presentation seconds, but preserve declared response delay. A specular highlight is a lighting consequence; it must not become the input's persistent identity.

| Input | Required contract |
| --- | --- |
| Domain | Axes, bounds and units; dimensionless coordinates are valid for an authored study. |
| Gesture | Unique ID, ordered `{time,x,y,pressure}` samples, active interval and release. |
| Continuous control | Ordered `{time,value}` keys, supported range and the property it changes. |
| Coordinate map | Domain-to-screen transform and its owner; update the inverse when reframing. |
| Response | Delay, deposition cadence, decay, lifetime and how overlapping inputs combine. |
| Appearance | Surface or light mapping, exposure and optical model when transmission is used. |

For an affine view, map the screen pointer through the inverse domain-to-screen matrix. Keep points outside the domain observable, then apply the intended ignore, clip or edge behavior. A perspective view requires the renderer's ray/surface intersection; the bundled affine helper does not perform that operation. Store a deposited point in domain coordinates so later camera motion cannot move it across the material.

## Preserve the action's history

Emit response samples on a fixed model step, independent of export fps. Weight deposition by elapsed model time and pressure, so dense input samples do not create stronger marks. Preserve a sample's ID, position and creation time after the pointer moves or releases. Fade old history without attaching it back to the latest pointer position. Use a declared additive, maximum or compositing rule when histories overlap.

Keep continuous controls continuous at reversal and settlement. Show the corresponding geometric change with the same clock; avoid replacing a numeric value before the surface catches up unless that delay belongs to the model. Stop moving the camera while the audience compares a control and its result. A detail view can follow once the relation is legible.

## Helper API

Import from `scripts/gesture-response.mjs` relative to the skill package. All functions use seconds and finite numbers.

```js
screenToDomain([screenX, screenY], [a, b, c, d, e, f]);
// Canvas-style domain→screen matrix. Returns domain x,y without clamping.

controlAt([{ time: 0, value: 0.2 }, { time: 2, value: 0.8 }], seconds);
// Linear interpolation; first/last values hold outside the track.

const sample = createGestureField({
  gestures: [{ id: 'input-a', points: [
    { time: 0.4, x: 0.2, y: 0.3, pressure: 0.5 },
    { time: 2.0, x: 0.8, y: 0.6, pressure: 1 }
  ] }],
  stepSeconds: 1 / 60,
  decaySeconds: 0.65,
  lifetimeSeconds: 2.4,
  responseDelaySeconds: 0
});
const state = sample(seconds);
const value = fieldValue([domainX, domainY], state.deposits, { radius: 0.08 });
```

The factory copies the inputs and returns a seekable sampler. `pointers` include stable IDs, interpolated position, pressure and `active`; an input is active from its first time through, but excluding, its final time. `deposits` include ID, domain position, creation time, age and weight. Zero-pressure intervals emit no visible mass. Callers can filter by ID before evaluating a field.

Each model-step interval deposits its duration-weighted mass at its midpoint. The first visible response therefore has up to half a step of sampling delay, plus the explicit response delay. Partial final intervals retain their actual duration. Exponential decay is tapered to zero over the last fifth of the lifetime. `fieldValue` adds Gaussian kernels; it is an authored display field, not a fluid or material solver. Choose a smaller step only when the visible path or timing needs it.

## Sound follows the event structure

Publish `gesture-start`, `control-peak`, `gesture-release` and `field-settle` on the shared timeline when those events carry meaning. Continuous contact can own a quiet sustained texture whose energy follows pressure or speed. A discrete action can own a short accent. Keep a long slider drag continuous rather than attaching a click to every frame. The music phrase owns the scene's larger energy and has room to decay while the material settles. Compose new sound; the visual reference supplies no reusable soundtrack rights.

The repository study `studio/gesture-material-study.mjs` exports `render`, `STUDY_DURATION`, `SOUND_EVENTS` and `READING_RESTS`. Sound events contain `{id,at,kind}` with `at` in presentation seconds; reading rests contain `start` and `end`. The study contains a dual-input light field followed by a warm contact-patch workbench. They share the input helper while changing composition, geometry, material, control logic and resolution. These are illustrative scenes, with no performance or physical-material claim.

```bash
node --test skills/abstract-field-sculpture/scripts/gesture-response.test.mjs
node tools/render.mjs --scene studio/gesture-material-study.mjs --duration 12 --fps 30 --output dist/gesture-material-study.mp4
```

For reduced motion, keep the camera static and compare a small number of input/result states; retain IDs and any meaningful residual response. Inspect the first contact, control reversal, one input releasing before another, a surviving tail and the settled ending. Sample the same time after forward and backward seeks. Reject a field that changes because rendering order or output fps changed.
