# Temporal coherence

Make the chosen representation behave as one continuous object through time. Define the clock, coordinate system and ownership of state before increasing visual complexity.

## Time and source correspondence

Use output frame index `n` and frame rate `f` to define local time `t = n/f`. Record its mapping to source presentation time. Keep source offsets, time remapping and audio alignment explicit. Normalize variable-frame-rate input once for a sequential harness; retain a timestamp-aware path when exact source timing matters. Do not silently stretch a short source to satisfy a requested duration.

The [runtime](runtime.md) can read a plate, an insert and a visibility mask sequentially on the same output clock. For reordering, reversal, independent source timing or nonlocal sampling, author a renderer with the required source cache and time mapping.

## Coordinates and registration

Distinguish source pixels, normalized image coordinates, output pixels and tracked subject coordinates. Compose rotation, pixel-aspect correction, crop, scale and stabilization in a known order. Verify attachment at several times, especially after occlusion and near frame boundaries.

A fixed sampling lattice is appropriate for a screen-based graphic treatment. A lattice meant to follow a moving subject needs an estimated transform or tracked coordinates. State which one the work uses; unexplained sliding across the subject weakens its material continuity.

## Stable state

- Give samples, strokes and particles persistent identities. Derive randomness from fixed seeds and those identities, not a fresh seed every frame.
- Smooth a noisy signal only within a shot and only enough to remove unintended chatter. Keep intentional action timing observable.
- Reset motion histories, segmentation carryover and temporal accumulations at verified cuts, unless a designed cross-shot transition explicitly owns them.
- Bound history by duration and resolution. Reinitialize it deterministically at the beginning of an excerpt and at cuts; define how missing past samples are filled.
- Detect or inspect tracking failure and occlusion. Fade, hold a deliberate state, reinitialize or choose another representation; do not draw arbitrary connections to fill gaps.

The harness exposes explicit cut boundaries and fresh per-shot state. Provide inspected cut times in output-local seconds. Automatic cut candidates are starting evidence and require judgment before use.

## Movement and resolution

Use density, line spacing and temporal filtering that survive the actual delivery resolution. Thin moving lines can shimmer after downsampling and encoding; inspect the encoded file at its intended size. Render line fields with adequate spatial sampling or reduce density before strengthening contrast.

Give a strong transformation an observable stable state when the design needs one. Avoid a perpetual maximum of deformation, flashing, scale change and texture. Choose quiet passages and an ending from the source's behavior rather than a stock reveal cadence.

For reduced motion, retain the chosen spatial relationship with slower, continuous changes and stable framing. Remove abrupt brightness inversion, rapid full-frame alternation and unnecessary zoom. Record the chosen adaptation in the production decision.

## Check concrete failures

Inspect adjacent encoded frames at starts, cuts, peak motion, occlusion and the ending. Look for ghost histories from the previous shot, mask-edge crawling, identity swaps, frozen samples, discontinuous source time and disappearing features. Inspect complete normal-speed motion separately; a set of good stills does not cover those failures.
