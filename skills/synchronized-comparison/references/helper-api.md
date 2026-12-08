# Comparison helper API

Import from `scripts/comparison.mjs`. Functions have no package imports, I/O, randomness, or shared mutable state. All times are seconds. Invalid inputs throw `TypeError` or `RangeError`.

| Export | Signature and result |
| --- | --- |
| `sharedEvidenceTime` | `(presentationTime, {clipStart = 0, evidenceStart = 0, rate = 1} = {})` → evidence seconds, or `null` before the clip begins. Require nonnegative times and positive `rate`. Call it once and give its result to every lane. |
| `sampleStep` | `(samples, evidenceTime)` → `{value, observedAt, age}` for the latest observed sample, or `null` before the first sample. Each sample is `{time, value}` with strictly increasing nonnegative time and finite numeric value. An empty series returns `null`; no measurements are invented. |
| `completionVisual` | `(presentationTime, completedAt, {fadeSeconds = 0.25, dimTo = 0.22} = {})` → `{done, resultOpacity, evidenceOpacity}`. Use the shared mapping to determine `completedAt` in presentation seconds. Only decoration is interpolated. `dimTo` ranges from 0 to 1; `fadeSeconds` is positive. |

`sampleStep` returns the observation timestamp and age so the renderer can reveal stale samples. It deliberately provides no fake counter tween or synthetic comparison result.

`completionVisual` uses smoothstep for a quiet opacity reveal. Its default duration and dimming are tunable design values. Keep source data readable when a dimmed viewport would hide important evidence. A `done` flag at the exact completion boundary does not imply the whole comparison is finished.

To compute a completion's presentation time with the same linear mapping, use:

`completedAt = clipStart + (completionEvidenceTime - evidenceStart) / rate`

Never call a separate mapping with a different rate for each participant. Treat data availability, accuracy, workload equivalence, and simulation validity as upstream responsibilities; this module cannot verify them.

## Periodic parameter panels

Import these functions from `scripts/parameter-grid.mjs`. They have no imports, I/O, random state or frame integration. The helper owns one periodic input; the scene owns response laws, geometry, matrices and projection.

| Export | Signature and result |
| --- | --- |
| `sampleParameterGrid` | `(seconds, {period, phase = 0, panels})` → `{input, panels: [{id, value}]}`. Require nonnegative finite seconds, an explicitly supplied positive period in seconds, a finite phase in radians and a nonempty array of unique `{id, evaluate(input)}` panels. |
| `focusOpacity` | `(seconds, {start, end, fadeSeconds = 0.3, dimTo = 0.25})` → opacity. Require nonnegative times with `end > start`, positive fade seconds and `dimTo` within `[0,1]`. The closed interval `[start,end]` is fully focused; the smooth fades occur immediately before and after it. |

`sampleParameterGrid` calls every evaluator exactly once in the supplied order with the same frozen `input` object: `{seconds, period, theta, sin, cos}`. Its `theta` is the phase in radians wrapped to `[0,2π)`. Output records and arrays are frozen; each evaluator's returned `value` remains owned by the scene and is not recursively frozen. Use pure evaluators so out-of-order rendering remains deterministic.

```js
const frame = sampleParameterGrid(seconds, {
  period: 8,
  panels: [
    { id: 'response-a', evaluate: input => ({ value: input.sin }) },
    { id: 'response-b', evaluate: input => ({ value: input.cos }) },
  ],
});
const opacity = focusOpacity(seconds, { start: 2, end: 5 });
// Draw both evaluated responses; opacity changes emphasis, never model time.
```

The example period and response laws are API illustrations. Author them for the current explanation. Call the parameter helper once per frame, before applying attention, and use the same returned result for a panel's numbers and geometry. For nonperiodic or measured data, retain `sharedEvidenceTime` and `sampleStep` instead.

For several fully focused intervals, take the maximum of their focus opacities. Overlapping fades may keep two panels bright during a handoff; they never stop either panel. A default dim level is a design starting value, not a readability guarantee.
