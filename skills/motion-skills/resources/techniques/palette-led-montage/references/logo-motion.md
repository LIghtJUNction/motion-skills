# Motion from the shape of a logo

Begin with a still that works at delivery size. A lockup is the intended arrangement of the symbol, name and any required line of text. Inspect the approved artwork or draw an original study, then record the outline, internal gaps, spacing, baseline, clear space and allowed changes. A single mark can supply the whole cast.

Use this method when the viewer should recognize how a mark works. For a sponsor credit with strict display rules, place the approved still. For a control that reports progress, follow the actual operation. A logo reveal cannot establish completion.

## Find the gesture in the drawing

Point to a feature that can take on a second meaning. Sketch the moment just before recognition and the finished mark. What remains in the same place when the interpretation changes? If another symbol could play through unchanged, try a different action.

| Feature | Action to try | Detail to protect |
| --- | --- | --- |
| An open contour | A moving contact point leaves the permanent stroke behind. Its arrival closes a useful gap. | The contact point stays on the advancing edge, including tight turns. |
| An internal opening | Two edges approach until the space between them reads as a second figure. | Keep that space intact at the smallest size. |
| Repeated parts | A local operation passes between parts. The spacing or alignment it leaves behind forms the name. | Retain each part's identity and the final optical spacing. |

For a music engraver, a stem could become a letter when the adjoining beam lifts. For a sailmaker, the gap between two folds could become the hull. The first depends on a fixed join, the second on the changing area between edges. Choose the relationship the drawing actually supports.

Shape a word as a whole before moving its parts. Preserve connected scripts, ligatures, combining marks and custom outlines. Give related parts a shared pivot or contact. Resolve to the master geometry and compare an overlay at the same scale. Protect the complete name through the reading interval. Remove a follow-up flourish if it makes the viewer read twice.

## Keep a tool on the stroke

Use [traceStroke](../scripts/logo-motion.mjs) for a single continuous centerline. Supply ordered local `[x, y]` points and progress in `[0,1]`. The returned `prefix` covers that fraction of path length. `tip` is its endpoint and `angle` is the tangent in radians in the same axes. Attach the tool by its contact point. Apply the same parent transform to ink and tool.

```js
import { traceStroke } from './scripts/logo-motion.mjs';

const { prefix, tip, angle } = traceStroke([[0, 0], [0, 6], [8, 6]], 0.5);
// Travel seven units. The tip is [1, 6] and the tangent points right.
```

Skip drawing the single starting point at zero. Repeated neighbors contribute no length. At a corner the incoming segment owns the angle. The start uses the first outgoing segment. A collapsed stroke is invalid. Sample curves finely enough for the final projection. Start a separate path at each pen lift. For variable widths, reveal the approved filled shape through a local mask, isolating crossings so later strokes stay hidden.

## Time the reading

Mark the first frame at which the entire lockup is correct and the first frame disturbed by exit or occlusion. Inspect that uninterrupted interval at playback size. Compare with the still. For reduced motion, hold the final artwork or cut directly to it.

When several identities belong together, compare their gestures in sequence before choosing simultaneous views. Give each enough space and an independent rhythm. Check for later collisions between accents, including a new entrance beside a name that just settled. Shift the entrance or remove the accent before shrinking either mark.

For a repeating element with period `P` frames and first onset `s`, use `((frame - s) % P + P) % P` for local time. This assumes the element is already cycling. Gate a genuine first entrance separately. For a seamless export of `N` frames, check every repeating phase at `N` against frame zero, then inspect the actual transition from `N - 1` to zero. Encode frames zero through `N - 1` once. Independent repeats may suit an ordinary edit with a clean cut.
