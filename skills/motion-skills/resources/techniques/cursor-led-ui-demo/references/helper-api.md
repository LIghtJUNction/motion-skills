# UI demo helper API

Import from `scripts/ui-demo.mjs`. All functions are deterministic and have no dependencies, I/O, randomness, or UI automation. Times use seconds; points use one caller-selected source coordinate space. Invalid inputs throw.

| Export | Signature and result |
| --- | --- |
| `cursorPoint` | `(time, {start, duration, from, to, control})` → `[x, y]`. Use two-number arrays for points. The optional quadratic Bézier `control` defaults to the midpoint. Smoothstep time eases travel; before/after the interval it returns the respective endpoint. `start` is nonnegative and `duration` positive. |
| `projectPoint` | `(point, {scale = 1, offset = [0, 0]} = {})` → `[x, y]` in final-screen coordinates. Apply this exact scale and offset to the interface and attached graphics. `scale` must be positive. |
| `eventStage` | `(time, {arriveAt, activateAt, resultAt, leaveAt})` → `travel`, `dwell`, `waiting`, `reading`, or `left`. Require `0 ≤ arriveAt ≤ activateAt ≤ resultAt < leaveAt`. The result interval begins at `resultAt`; its end is exclusive. |

Use the cursor's **hotspot** as the point. Keep the pointer glyph at a separately chosen screen size, then render it around the projected hotspot. For a cropped source, include the crop in the offset: `offset = screenOrigin - cropOrigin * scale`.

The path is a decorative reconstruction unless it comes from recorded pointer telemetry. The event timeline labels causal phases; it cannot validate that the underlying application actually changed state. Capture or verified interface state remains the evidence.

For a hover-only event, set `activateAt = arriveAt` and treat it as the start of hover activation, with `resultAt` at the disclosure. Do not display a click cue. For keyboard or touch, reuse the stage contract but choose the correct focus or contact graphic instead of a mouse cursor.
