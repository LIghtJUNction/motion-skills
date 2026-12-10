# Smooth control with stepped drawing

Use a held drawing when the surface should feel handmade and the control must stay precise. First try the interaction with a static surface. Keep a redraw only if it adds a useful sensation, such as friction while a printing guide moves.

## Separate position from appearance

| State | Update rule |
| --- | --- |
| Pointer contact, dragged object, hit region, camera transform | Use the current interaction state on every presented frame. Preserve capture timing in a recording. |
| Selected ID, value, accessible name, focus | Use the authoritative event immediately. Switch the visible label as a unit. Reserve its width so a change cannot move the target. |
| Local texture or mask | Redraw on a slower clock while the object moves. Apply the current transform even when reusing an old drawing. |
| Optional independent accent | Advance on presentation time only when continuing activity has a purpose. Default to stillness. |

For example, a print sampler can cross a boundary between two drawing changes. Its value and swatch change together at the crossing. The paper edge can keep the previous drawing and travel with the sampler. A stylized outline must leave a stable, accessible focus indicator visible.

Derive movement from the object's travel, including inertia and settling. A held pointer can be still. A released object can keep moving. Use the interaction model's rest signal or thresholds in display units with separate start and stop tolerances. Ignore measurement noise. Reversing direction preserves drawing phase. On interruption, continue from the displayed pose and retain the fractional time left in the current drawing.

## Sample the drawings

Use [reactionTicks](../scripts/ui-demo.mjs) from a render callback or a seekable film. Time is in seconds from the scene origin. Choose drawing rates in changes per second from the material and display. The example uses independent rates to make the two clocks easy to test.

```js
import { reactionTicks } from './scripts/ui-demo.mjs';

const motion = [[0, 0.16], [0.5, 0.88]];
const sample = t => reactionTicks(t, { motion, motionHz: 10, accentHz: 4 });
sample(0.20); // { motionTick: 1, accentTick: 0 }
sample(0.49); // { motionTick: 1, accentTick: 1 }
sample(0.55); // { motionTick: 2, accentTick: 2 }
```

Each movement interval adds elapsed travel time. On a live start append `[start]`, then close it with the stop time. For long live sessions, keep the accumulated duration of completed moves as one interval starting at zero. Keep the original intervals for replay. Supply ordered, non-overlapping intervals. Index the local drawing by stable object ID and `motionTick`. Cache the drawing until that key changes. Keep its attachment and hit test current. A missed frame jumps to the current sample. Avoid rounding a drawing period to a fixed number of refreshes.

## Check the interaction

- Cross a value boundary inside a single drawing exposure. The correct item, visible value and focus should agree even when the surface stays identical. Hard-cut a secondary caption if a short fade breaks into distracting steps.
- Reverse mid-drag, coast after release, pause between ticks and grab again. Check that no idle flicker, jump to the first drawing or queued redraw occurs. Inspect both ordinary and high refresh rates.
- Try keyboard, touch and reduced motion. Freeze decorative redrawing and preserve immediate control, focus and labels. Omit the treatment for precision details it would obscure.
- Test responsiveness in the working interface. An animation or screen recording can demonstrate visual timing. It cannot measure input latency on its own.
