---
name: halftone-focus-stage
description: Author a stable screen-space halftone backdrop and hand attention to a crisp foreground by filtering and reducing background detail. Use when an illustrated surface, contour map or other authored backdrop needs to remain visually continuous while a title, glyph or explanatory line becomes readable. Choose composition and focus timing for the subject; keep geometric sampling, world travel and real data interpretation with their respective skills.
---

# Halftone Focus Stage

Give the background a recognizable material, then let it recede when the foreground needs attention. Keep the halftone lattice anchored to the screen and composite the foreground after the background pass.

## Choose a useful handoff

State which foreground object must become easier to read and what continuity the background provides. Declare the backdrop as authored illustration, simulated output or measured imagery. Use an illustrative backdrop for a visual study without inventing a physical quantity.

Compare a fixed overview, a spatial journey and a background focus handoff. Select this skill when the camera can remain still and the change in attention carries the message. Design the backdrop, clear area, foreground geometry and holds for the subject. A landscape is optional; a map, flat pattern or material study can use the same screen treatment.

Omit the treatment when the viewer must inspect exact texture or small labels in the background. Omit it when camera parallax, changing visibility or motion of individual samples is the relationship being explained. A plain background is preferable when the dots contribute no useful material or continuity.

## Define the contract

| Input | Decision |
| --- | --- |
| Backdrop | Pure `sample(u, v, seconds) => [r, g, b]`, with normalized screen coordinates and finite RGB channels from 0–255 |
| Delivery | Width and height in output pixels, final viewing size and encoding |
| Lattice | Pitch in output pixels and a fixed screen origin; never animate either during a handoff |
| Focus | Time intervals for entering and leaving the reading state; an adequate reading hold between them |
| Foreground | Stable focal identity, bounds, contrast and its own rendering pass |
| Entry/exit | Backdrop phase, focus amount, lattice origin and active foreground object |

Yield the background state and preserve the foreground identity for the next shot. Let another skill own camera travel, point correspondence, typography or data interpretation when needed. Keep one owner for each of those responsibilities.

## Build the stage

1. Author the backdrop sampler before applying the screen treatment. Keep its spatial and temporal variation smooth enough for the intended cell pitch.
2. Use [scripts/halftone-stage.mjs](scripts/halftone-stage.mjs) in identity output-pixel coordinates. Set a constant lattice origin and delivery-appropriate pitch; do not tie dot locations to time or random per-frame samples.
3. Start with enough background contrast to establish its form. Increase `focus` to filter the sampled backdrop, mix it toward the paper color and reduce dot opacity. Keep essential foreground lines outside this operation.
4. Draw the title, glyph, card or explanatory boundary after the background helper. Give it a clear reading interval. A background return may follow, but it is optional; determine the ending from the brief.
5. Recompose for another subject. Change spatial organization, foreground relationship and timing, alongside the backdrop. Replacing labels or changing a palette does not establish reuse.

## Reusable helper

| Export | Contract |
| --- | --- |
| `screenLattice(width, height, pitch, origin)` | Returns a fixed cell layout that covers the canvas, including cropped edge cells. |
| `focusEnvelope(t, {enter, leave, reducedMotion})` | Returns a smooth normalized focus amount from ordered second intervals; reduced motion returns a settled reading state. |
| `sampleBackdrop(sample, u, v, t, radius, width, height)` | Applies a bounded nine-sample tent filter in screen space. Radius uses output pixels. |
| `drawHalftoneStage(ctx, options)` | Draws the backdrop and returns lattice/focus metadata. Restores Canvas state before returning. |

Pass `width`, `height`, `sample`, `time`, `pitch`, `origin`, `focus`, `paper`, `ink`, `blurRadius`, `quietMix`, `dotOpacity` and `reducedMotion` as needed. The helper imports no packages. Its sampler contract accepts analytic models; decoding or sampling external media requires an adapter owned by that production.

Read [sampling and delivery](references/sampling.md) for practical ranges, implementation limits and checks. Inspect the [neutral study](assets/templates/reference.svg) for layer separation; author the actual composition from the brief.

## Reduced motion

Use `reducedMotion: true` to hold backdrop time at zero and select a quiet reading state. Draw the foreground in its settled position with no entrance travel. For live use, expose a user control or respect the platform preference; the Canvas helper does not query browser settings.

## Acceptance

- Inspect the opening, focus transition, complete reading interval and ending at actual delivery size.
- Ensure dot centers remain stationary while backdrop content changes.
- Confirm the foreground is equally sharp before and after the background handoff.
- Render times out of order to check that the result has no dependence on prior frames.
- Check the encoded output at the smallest intended display size for dot crawl, moiré or ringing. Increase pitch, reduce dot contrast or remove the treatment if necessary.
- Verify that the reduced-motion result stays visually constant and retains the foreground message.
- Describe the actual filter as an illustrative screen treatment. Do not claim optical depth of field, physical terrain, measured topography or a particle simulation from this helper.
