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
