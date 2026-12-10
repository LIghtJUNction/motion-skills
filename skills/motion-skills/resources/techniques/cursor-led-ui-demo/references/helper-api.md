# UI demo helper API

Import from `scripts/ui-demo.mjs`. All functions are deterministic and have no dependencies, I/O, randomness, or UI automation. Times use seconds; points use one caller-selected source coordinate space. Invalid inputs throw.

| Export | Signature and result |
| --- | --- |
| `cursorPoint` | `(time, {start, duration, from, to, control})` → `[x, y]`. Use two-number arrays for points. The optional quadratic Bézier `control` defaults to the midpoint. Smoothstep time eases travel; before/after the interval it returns the respective endpoint. `start` is nonnegative and `duration` positive. |
| `projectPoint` | `(point, {scale = 1, offset = [0, 0]} = {})` → `[x, y]` in final-screen coordinates. Apply this exact scale and offset to the interface and attached graphics. `scale` must be positive. |
| `eventStage` | `(time, {arriveAt, activateAt, resultAt, leaveAt})` → `travel`, `dwell`, `waiting`, `reading`, or `left`. Require `0 ≤ arriveAt ≤ activateAt ≤ resultAt < leaveAt`. The result interval begins at `resultAt`; its end is exclusive. |
| `reactionTicks` | `(time, {motion, motionHz, accentHz = 0, reducedMotion = false})` → `{motionTick, accentTick}`. The first counts complete drawing periods over accumulated movement, the second over elapsed time. Rates are positive Hz with zero allowed to disable the accent. Reduced motion returns zero for both. |

Use nonnegative seconds for `time` and each movement interval `[start, end)`. Supply an array of ordered, disjoint, positive-duration spans. Only the last can be open as `[start]`. An empty array means no movement. See [stepped feedback](stepped-feedback.md) for live use and a pause/resume example.

Use the cursor's **hotspot** as the point. Keep the pointer glyph at a separately chosen screen size, then render it around the projected hotspot. For a cropped source, include the crop in the offset: `offset = screenOrigin - cropOrigin * scale`.

The path is a decorative reconstruction unless it comes from recorded pointer telemetry. The event timeline labels causal phases; it cannot validate that the underlying application actually changed state. Capture or verified interface state remains the evidence.

For a hover-only event, set `activateAt = arriveAt` and treat it as the start of hover activation, with `resultAt` at the disclosure. Do not display a click cue. For keyboard or touch, reuse the stage contract but choose the correct focus or contact graphic instead of a mouse cursor.

## Protect the result between cuts

Use `planFeatureCuts({ fps, marks, shots })` for one constant-frame-rate passage. Supply numeric output fps, such as `30000 / 1001`. Give absolute presentation seconds for every permitted cut in `marks`, including the fixed start and exclusive end. Marks can follow live actions, irregular music or a silent edit. The helper rounds each absolute mark once to the nearest frame. Remove marks that land on the same frame.

Each shot has a unique `id`, a preferred `endMark` (zero-based index into `marks`) and a positive `holdFrames`. Optional `leadFrames` and `tailFrames` reserve time for setup, real response and exit outside the clean view. Use whole frames and round minimum durations up. Preferred indices increase strictly from above zero through the final mark.

```js
import { planFeatureCuts } from './scripts/ui-demo.mjs';

const cuts = planFeatureCuts({
  fps: 25,
  marks: [2, 2.4, 3, 3.6, 4, 4.8],
  shots: [
    { id: 'guide', endMark: 3, leadFrames: 7, holdFrames: 15 },
    { id: 'page', endMark: 5, leadFrames: 8, holdFrames: 32, tailFrames: 3 },
  ],
});
```

The page needs 43 frames. The preferred cut at frame 90 leaves only 30. The helper moves that cut to frame 75, leaving 25 frames for the guide and 45 for the page. The page is unobstructed by design on frames 83 through 116. Inspect the encoded result to verify that assumption.

Each returned record includes `id`, selected `endMark`, signed `shiftFrames` relative to the preferred cut, and half-open frame intervals `[startFrame, endFrame)` and `[readableFrom, readableUntil)`. Divide frame boundaries by fps for production-plan seconds. The helper reserves later holds backwards, then chooses the nearest feasible mark in edit order. It throws if the fixed passage cannot fit. Split at any locked event before planning. Confirm available source handles at each moved cut. The helper never stretches footage or evaluates actual readability.
