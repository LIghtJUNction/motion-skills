---
name: context-detail-handoff
description: Promote one meaningful fragment from its exact location in a larger composition into a readable detail stage, then return it or hand it onward without changing its identity or data. Use for interface explanations, code inspection, diagram details and evidence-led editorial sequences. Derive the selected fragment, explanation, framing and timing from the subject; reject generic floating metric cards and copied extraction sequences.
---

# Context Detail Handoff

Let the viewer follow one object from its surrounding context into a closer explanation. Preserve its identity, content and source location throughout the move.

## Choose the detail

1. Identify the viewer's question and the smallest fragment that answers it. Inspect the real source before choosing the fragment. Mark a constructed example as illustrative; do not invent product metrics or imply that editorial movement is an available interface interaction.
2. Compare a static crop, a tracked annotation and a moving extraction. Choose extraction when the viewer benefits from knowing both where the detail belongs and how it works. Use a static crop for unrelated views, and use a tracked overlay when the subject must keep moving in its original context.
3. Author the surrounding composition, selected object, explanation and timing for the current subject. A code block, map region and instrument plot need different framing and reading intervals. Do not reuse a metric-card storyboard by substituting names or colors.
4. Compare accessible examples and recent work. Require a meaningful change in the explanatory argument, spatial relationship or rhythm when the subject changes. Keep brand consistency and readable typography.

## Establish one identity and one drawing owner

Assign a stable `id` and freeze the detail's content state for the handoff. A chart retains its values, a code fragment retains its text, and a live capture uses one explicitly chosen source frame or shared playback clock. Do not restart a chart at zero to decorate the move.

Measure the fragment's rectangle **after** the parent crop and transform have been applied. Record the destination region in the same screen coordinate system. Fit the original aspect ratio inside that region; do not stretch the fragment to fill an unrelated shape.

Draw the selected fragment exactly once. Let the parent renderer omit that fragment from the beginning, then render the same content above it at the helper's current rectangle. The parent may retain a quiet source outline during extraction. When a capture already contains the fragment, use an explicit exclusion mask or a clean parent plate; a second visible copy breaks the handoff.

## Stage the explanation

1. Establish enough context for the source location to be recognizable.
2. Move the existing fragment into its detail region while reducing competing context. Give the moving fragment and the context separate focus ownership; keep the extracted content sharp.
3. Wait until the fragment settles before revealing essential annotations. Attach each annotation to a declared local anchor and map that anchor through the same rectangle transform.
4. Hold the final content and explanation for their actual reading load. A numerical result must keep its units and provenance. Optional highlights may reveal an existing value without changing it.
5. Return to the recorded source rectangle, or explicitly pass the stable identity and final rectangle to the next shot. If the original layout changes, acquire a new return target before animating. Do not return to a stale location.

Read [continuity and evidence](references/continuity.md) for rectangle fitting, transform ownership, live content and failure checks. The [neutral SVG study](assets/templates/reference.svg) illustrates a relationship, not a film layout to refill.

## Inputs and outputs

| Input | Contract |
| --- | --- |
| Identity | Nonempty stable object ID and one authoritative content state |
| Source | Positive-width/height rectangle in the caller's screen coordinates |
| Destination | Positive-width/height region in the same coordinates |
| Timing | Absolute `start`, positive `lift`, nonnegative `hold`, positive `returnDuration`, all in seconds |
| Explanation | Local anchors normalized to the source rectangle, verified values and required reading time |
| Output | Current rectangle, phase, progress, context opacity, annotation opacity and unchanged object ID |

## Helper

Use [scripts/handoff.mjs](scripts/handoff.mjs), a dependency-free ES module:

- `fitRect(source, region)` preserves the source aspect ratio and centers it within the region.
- `handoffState(seconds, options)` returns deterministic state for context → lift → detail → return → context. Options are `id`, `source`, `destination`, `start`, `lift`, `hold`, `returnDuration`, optional `contextFloor` (default `0.18`), and optional `reducedMotion` (default `false`).
- `mapAnchor(rect, {u, v})` maps a normalized local anchor to screen coordinates. Both coordinates must be between zero and one.

The helper controls rectangular 2D placement, not tracking, perspective, masking, content rendering or text layout. Map a transformed parent into screen coordinates before calling it. Use a mesh or verified crop transform for a nonrectangular or perspective detail.

In reduced motion, the helper keeps the source pose during the nominal lift interval and cuts directly to the static detail pose at its end. It cuts back when the return begins. There is no translational travel. Keep the same readable hold; use a static region marker to preserve orientation.

## Tunable starting points

For a short, low-density explanation, try a 0.35–0.70 s lift, a 1.5–3.5 s detail hold and a 0.35–0.70 s return. These are suggested starting ranges, not constraints or measured source values. Dense code and small-screen viewing usually need longer holds or less content. Keep the settled detail entirely inside the delivery-safe region.

## Acceptance

- Inspect consecutive frames at lift start, settle, return start and final placement. There must be no duplicate object, scale pop, changed value or lost identity.
- Check that the source pose matches its parent before motion and that all local anchors follow the selected content.
- Verify that the fitted destination preserves aspect ratio and lies within its declared region.
- Count reading time only after the object and essential annotations are stable and readable.
- Check the smallest intended display size and the reduced-motion treatment.
- Hide product branding and assess whether the selected detail and explanation still make sense for this subject. Rework interchangeable floating-card scenes.
- Report rendered-frame review, playback review, and audio review separately. A successful helper test establishes geometry and state behavior, not creative quality or human approval.
