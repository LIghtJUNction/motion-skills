# Correspondence and aggregation

## Keep identity separate from drawing

An item has a domain identity and one or more drawings. A record can be a text row and a plotted dot; a geometric sample can be a point and a chart mark. One-to-one transformations can reuse the same ID in the source and target arrays. The helper resolves links by ID, so a different array order cannot silently pair unrelated items.

For expansion, give each output field its own target ID and connect it to its source. For reduction, give the aggregate its own ID and list every contributing source. Preserve those memberships in the production record. A split creates new drawing units; a merge reduces their number. Neither operation grants permission to invent domain values.

## Helper inputs

`sources` and `targets` are nonempty arrays of `{id, x, y}`. IDs must be unique within each array; coordinates must be finite in the same caller-owned basis. `links` is an array of `{sourceId, targetId}`. All supplied nodes need at least one link; a pair may occur only once. Pass the complete visible subset after making any filtering explicit.

`start` is absolute presentation time. `duration` is positive; `stagger` is a nonnegative departure interval. Each link can override its relative `delay`, positive `duration`, and signed `bend`. A bend displaces a quadratic control point perpendicular to the direct path, in the same units as the coordinates. For coincident endpoints, no perpendicular displacement is applied. Choose arcs from collisions and readability, not from an arbitrary common curve.

The plan snapshots all positions. Sampling clamps progress to the source and target endpoints, with a smooth cubic time curve. It returns:

- `transfers`: source/target IDs, position, progress, phase (`waiting`, `moving`, `arrived`), carrier visibility and complementary source/target drawing weights.
- `sources`: unique source nodes, outgoing-link counts and released-link counts.
- `targets`: unique destination nodes, incoming-link counts, arrived-link counts and completion status.
- `complete`: whether the last planned arrival has occurred.

Draw endpoints from the unique node lists. Draw each carrier only while `carrierVisible` is true. For a split, retain one source as context while field carriers depart. For a merge, mark incomplete targets as provisional and reveal the final statistic when `complete` is true. Do not draw one full aggregate for every incoming edge.

In reduced motion, carriers are suppressed and transfer positions use exact source/target poses. Arrival and completion times stay unchanged. The caller keeps a readable source view and swaps or reveals settled target views at the declared boundary; it must not hide the explanation during the nominal travel interval.

## Compute statistics before animation

`groupValues(items, groups, metric)` accepts items with unique IDs and optional numeric `value`, and groups shaped as `{id, members: [itemId, ...]}`. The groups form a complete disjoint partition. It returns `{id, members, count, value, metric}`. `sum` and `mean` require finite values; `count` does not. An explicitly empty bin retains count and sum zero; its mean is `null`. Render that undefined mean as missing, not as a zero observation. Empty bins have no transfers, so keep their settled zero/missing marks outside the transfer plan.

Define bin membership upstream. For numerical bins, use an explicit interval rule such as `[lower, upper)`, with a stated last-bin endpoint policy. Never let the moving screen position decide membership. Missing values and filtered observations need a stated treatment before grouping. The helper rejects unknown, duplicated and ungrouped members rather than quietly changing the population.

Check conservation with the statistic's own rule: counts sum to the population; sums preserve the total; means recover the total through `sum(group.mean × group.count)`. Averaging subgroup means without their counts is incorrect when group sizes differ. Normalize paired diagrams from one scale, and show the encoded quantity. A marker whose area represents count needs radius proportional to the square root of count.

For a matrix-to-plot change, map each known matrix-cell ID to its declared coordinates. If the mapping is absent, show a captioned switch between final views. For a dot-to-bin change, retain memberships and show a real aggregate; a growing decorative patch does not establish a density statistic.

## Two independent neutral briefs

**Contour to radial signature.** Author an irregular closed contour and take stable samples at stated angles. Show one sample's radius, then place each sample at its angle and radial distance on a chart. Keep the source locator and final chart mark linked by identity. Use a slow first transfer, a compact batch, and a quiet final hold. The soundtrack can use a sustained tone and one soft representative arrival; it should not count every point audibly.

**Records to temporal pattern.** Author a small illustrative table with stable record IDs, timestamps and categories. Transform each row into a dot on fixed time/category axes. Hold the pattern, then assign dots to explicitly bounded time bins and reveal counts. Use a stacked composition and cluster-based pacing instead of the contour's spatial unfolding. A dry sparse cue can mark a representative record, followed by reduced musical activity during the count comparison.

These briefs use different subjects, encodings, layouts and rhythms. The repository study `studio/representation-study.mjs` implements both with original illustrative data and exports `render(ctx, seconds, width, height)`, duration, semantic sound events and reading rests. Render with the repository tool and a separately authored soundtrack; the study itself does not synthesize audio. It is a mechanism study, not a default product storyboard.

## Frame and audio checks

Inspect the frames immediately before/after departures, the first settle, the final contribution to a group and the final reading hold. Confirm finite positions and a continuous handoff. Test at the real export resolution; a technically correct path can still be too small or crowded to follow.

Use arrival events to place sound cues, then consolidate dense events into a musical gesture. A cue cannot move an evidence timestamp. Review the audible mix separately from geometry, including narration clarity, clipped peaks and the decay of the final cue. Silence in the score can preserve a demanding reading interval.
