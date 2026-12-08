# Propagation and state

## Separate three lifetimes

Keep logical state, local acknowledgement, and ambient response independent. A selected control may remain selected long after its surroundings stop moving. A short decorative pulse must not deselect it, and ambient motion must not falsely indicate that an unfinished operation succeeded.

Record the event's shared-clock time `eventTime` and target ID. Drive all visuals from that time and verified state. If a result arrives later, show pending state first and emit success feedback only at the actual result time.

## Spatial response

For a symbol at `point` and event `origin`, compute distance `d`. With speed `v`, its response begins after `d / v` seconds. Evaluate a finite rise-and-decay envelope at `time - eventTime - d/v`. This produces a traveling band rather than a simultaneous global fade.

Use a directed path instead when the product has a real route. Do not make Euclidean distance imply causal connectivity where none exists. Reuse the product's coordinates and semantic colors. Use a deterministic seed if arranging decorative symbols; preserve their positions through the event.

Keep the target readable first. Use a small local shape/state change as acknowledgement, then let the environment react. Tune a sparse field before adding particles. A traveling marker can use ordinary position and scale curves; a fluid simulation is unnecessary unless physical fluid behavior is actually part of the story.

## Concurrent events

Choose one policy and record it in the shot plan:

| Policy | Suitable behavior |
| --- | --- |
| Replace | A new mutually exclusive selection settles the previous one. |
| Queue | Each action needs its own visible acknowledgement in order. |
| Bounded blend | Independent events may overlap, with limits on brightness and active event count. |

The helper's `fieldAt` supports bounded blend. Replacement and queuing belong to the product event model. Never silently replay queued events as if they were live input. When events are frequent, omit the ambient field and retain direct feedback.

## Helper API

Import from `../scripts/reactive-field.mjs`. Every time and duration is in seconds. Points are `{x,y}` in one shared coordinate space. `speed` uses those coordinate units per second. The module is pure, has no package imports, and keeps no hidden clock or random state.

| Function | Contract |
| --- | --- |
| `selectionAt(time, options)` | Options: finite `eventTime`, `selectedUntil` (default `Infinity`), nonnegative `settleDuration` (default `0.12`), and `reducedMotion` (default `false`). Returns `{selected,fill,settled}`. Logical selection begins at the event; fill eases to one. At `selectedUntil`, deselection is immediate. Design a separate release if the product requires it. |
| `waveAt(point, time, event)` | Event: `origin`, finite `eventTime`, positive `speed`, nonnegative `attack` (default `0.06`), positive `decay` (default `0.35`), `amplitude` in `[0,1]` (default `0.35`), and `reducedMotion`. Returns a finite intensity in `[0,amplitude]`, zero before arrival and after decay. Reduced motion returns zero ambient intensity. |
| `fieldAt(points, time, events, options = {})` | Sum at most the newest `maxEvents` already-triggered events (default `4`) and cap each point at `limit` (default `0.4`). Options may set `reducedMotion`. Returns an intensity array in input point order. Future events cannot evict active ones. |

`attack` and `decay` determine a wave band's duration at each point; combined with `speed` they determine its spatial width. No fixed canvas size or symbol count is embedded. Invalid coordinates, negative durations, invalid speeds, and invalid intensity limits throw errors.

```js
const feedback = selectionAt(globalTime, {
  eventTime: action.confirmedAt,
  selectedUntil: action.replacedAt ?? Infinity,
  reducedMotion,
});
const intensity = waveAt(symbol.position, globalTime, {
  origin: control.position,
  eventTime: action.confirmedAt,
  speed: scene.waveSpeed,
  reducedMotion,
});
```

Use `feedback.selected` to drive a shape or label as well as color. Use `intensity` only for a restrained decorative response. Neither helper establishes that a real action succeeded; the caller must supply verified event times.

## Clean handoff

Compute the latest wave end as `eventTime + farthestDistance/speed + attack + decay`. For multiple retained events, use the maximum. End the scene after that time, or explicitly fade and remove the ambient layer before handing off. Retain the selected ID, coordinate mapping, and state. Do not cut while a decorative wave is still implying a new event unless that continuation is intentional.

For reduced motion, omit the field and settle local feedback immediately or with a short fade. Check that selection remains visible through shape/label and that the quiet state conveys the same meaning.

## Optional deformable local response

When material deformation helps communicate a press, selection or release, attach it to a stable semantic target and the verified event state. Keep the logical state and interaction bounds independent of the decorative silhouette. A stretched edge or soft highlight must not make the active target ambiguous.

Drive translation, deformation and shading from one local response state. Bound the displacement and preserve the target's readable anchor. Keyed shapes or a lightweight spring are sufficient when the story does not require physical material accuracy. Keep glow, reflections and color subordinate to a persistent shape, position or label that conveys the state without color.

On a repeated or reversed event, continue from the current pose under the declared replacement or queuing policy; avoid snapping to an old rest pose. Settle the material before handoff while retaining the correct selected state. A local squash or wobble must not extend a success cue beyond its actual lifetime or report a pending action as complete.

Choose material, shape and motion from the product. No liquid knob, switch track, glow palette or repeated activation cycle is required. For reduced motion, keep the same immediate state cue and omit deformation.
