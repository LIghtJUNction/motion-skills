# Ratio-driven montage

## Define the relation before its contour

Use a proportion as the invariant when the subject is division, growth, scale or recursion. State the relationship in its own coordinates, then choose visible landmarks that let the eye follow it through cuts. A constant ratio can survive a change of contour, topology, material and framing. Give that change a visible cause or a clear editorial handoff.

For a golden division, define `φ = (1 + √5) / 2`, a larger part `a`, and a smaller part `b`. Require `(a + b) / a = a / b = φ`. One split then determines both the whole and its parts. Establish the relation in a readable shot before using short material changes that depend on recognition.

Keep the mathematical model and screen composition separate. Uniform scale and rotation preserve a length ratio. A perspective projection or a nonuniform stretch can change the ratio seen on screen. Record whether the relation lives in world coordinates, a flat diagram or the screen layout; inspect it in that space.

## Change the construction

Make each visual world contribute a distinct interpretation of the relation. Change the construction or spatial argument as well as the surface. Use this table to assess possible differences; invent the actual scene order from the brief.

| Variable | Product-specific question | Evidence in the frame |
| --- | --- | --- |
| Contour and topology | Does the relation divide a length, open a boundary or organize a surface? | Distinct parts, openings or attachments |
| Composition | Can the same relation organize the subject and the surrounding space? | Viewport boundaries or a deliberate negative-space division |
| Material | What physical response would reveal this construction? | Folding, occlusion, relief, thread tension or an explicitly synthetic surface |
| Scale | What remains identifiable when the structure repeats? | A child region whose correspondence with the parent stays visible |
| Encoding | Can the relation move between a diagram, a mark and a field? | An explicit mapping between the outgoing and incoming representations |

Treat a fixed silhouette with only new colors as one construction. Keep it when that repetition has an editorial job; add another construction when the film promises a new interpretation. Avoid using a style count as a substitute for this judgment.

## Register the handoff

Choose an ordered pair of endpoints and a division point, a shared tangent, or a corresponding region boundary. State which of these survives each cut. Align the outgoing and incoming landmarks in normalized screen coordinates when a match cut is intended. Let a deliberately changed composition establish its new relationship before accelerating again.

When changing topology, preserve a readable correspondence through one retained point, edge, direction or parent region. Show the change before its shortest cut. An outline may become filled, one region may become many, and an opening may become a mark; keep the viewer's attention on the declared relationship.

Assign absolute integer frame boundaries to the edit. Protect text holds independently of the cut rhythm. Use the fastest passage for already established shapes and remove new labels from it. Shape acceleration through shorter holds and more varied constructions; keep full-frame brightness stable through dense cuts and reserve quiet intervals for recognition or release.

## Use precise geometric primitives

Import [ratio-geometry.mjs](../scripts/ratio-geometry.mjs) as a plain JavaScript module. It supplies coordinates and constants without a renderer, film layout, palette, clock or soundtrack.

| API | Contract |
| --- | --- |
| `PHI` | `(1 + Math.sqrt(5)) / 2` |
| `GOLDEN_ANGLE` | `2π / φ²` radians, approximately `137.507764°` |
| `ratioSplit(length, ratio = PHI)` | Return `{larger, smaller}` with nonnegative parts summing to `length`; require finite `length ≥ 0` and finite `ratio ≥ 1`. For positive length, `larger / smaller = ratio`, up to floating-point precision. |
| `goldenSpiralPoint(angle, options)` | Return `[x, y]` on `r(angle) = radius × exp(2 × ln(φ) × angle / π)`, oriented at `angle + phase` around `center`. Defaults: `radius = 1`, `phase = 0`, `center = [0, 0]`. Angles are radians; radius is positive. |
| `phyllotaxisPoint(index, options)` | Return a stable zero-based point with radius `spacing × √index` and angle `index × GOLDEN_ANGLE + phase`. Defaults: `spacing = 1`, `phase = 0`, `center = [0, 0]`. Require a nonnegative safe-integer index and positive spacing. |

The spiral radius increases by `φ` each positive quarter-turn. Its phase rotates the result without changing growth. Canvas coordinates increase downward, so increasing angle appears clockwise in an untransformed Canvas scene. Choose a mirrored transform explicitly when the composition needs the opposite orientation.

The disk arrangement uses a constant increment in squared radius, which assigns equal area to successive radial annuli. Treat it as an authored geometric construction. Make claims about a measured biological object only from evidence for that object.

Label a chain of quarter-circle arcs in recursively sized squares as that construction. A smooth golden logarithmic spiral follows the exponential radius law above. Select the construction that serves the argument and keep its name consistent with the rendered geometry. Present the golden ratio as the subject's chosen relationship; make no claim that it guarantees beauty or explains every natural form.

## Inspect the result

Run `node --test skills/fable-promo/scripts/ratio-geometry.test.mjs` from the repository root to check length conservation, the golden-division identity, quarter-turn growth, angular increments and invalid inputs. The tests establish the helper's mathematical behavior; review the rendered film separately.

Inspect the exact frames on both sides of every cut for landmark correspondence, a recognizable relation and enough material contrast. Sample the busiest construction at the delivery size. Compare the opening, topology changes, framing, rhythm and resolution with accessible prior work. Keep encoded-frame inspection, full-speed playback and listening as separate review scopes and record only what was performed.
