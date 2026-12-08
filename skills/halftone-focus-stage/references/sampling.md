# Sampling and delivery

## Separate content from the screen material

The backdrop sampler defines the content. It receives `(u, v, seconds)` and returns RGB channels. The lattice samples that content at fixed positions in delivery-pixel space. A changing sampled color can suggest a flowing field while every dot center stays stationary.

Use a pure function or a deterministic source-frame lookup. A request for time `t` must return the same backdrop after rendering earlier or later frames. Supply source-media decoding separately when required. The helper neither loads images nor decodes video.

Draw foreground text and geometry afterward. The helper saves and restores Canvas state, clips its drawing to the delivery rectangle and never receives foreground pixels. A caller should still use an identity transform for the background pass; scaled contexts change the meaning of pixel parameters.

## Choose the lattice for the final screen

Start with a pitch of 6–10 output pixels for a 1080p delivery and assess the actual viewing size. The helper permits 4–64 px to cover small previews and intentionally coarse graphics. Its minimum is an implementation bound, not a universal guarantee against moiré.

If a 1920-pixel-wide export will be displayed at 640 pixels, a 6-pixel cell becomes 2 display pixels. Consider rendering a separate smaller version with a larger effective cell spacing, increasing the source pitch, reducing dot opacity or omitting the treatment. Avoid arbitrary resampling during the production pass. Inspect the encoded version because compression can introduce crawling that the source canvas did not show.

Keep `origin` fixed for the shot. The layout extends beyond the canvas and clips partial cells at its edges, avoiding a blank strip for non-divisible dimensions. Subpixel origins are supported, but whole-pixel origins simplify stable delivery.

## Hand attention to the foreground

`focus` ranges from zero to one. Three changes use the same value:

1. A nine-tap tent kernel samples a broader neighborhood of the backdrop.
2. The result mixes toward `paper` by `focus * quietMix`.
3. Dot opacity decreases to ten percent of its initial value at full focus.

This is a bounded low-pass approximation and contrast handoff. It does not simulate a lens, perform depth-dependent bokeh or blur arbitrary rendered layers. The dots themselves retain stable centers and soften perceptually through reduced contrast. Smooth models work well; hard edges and high-frequency source detail can still alias.

| Parameter | Starting range | Purpose |
| --- | --- | --- |
| `pitch` | 6–10 output px | Preserve a visible but subordinate lattice |
| `blurRadius` | 12–36 output px at 1080p | Suppress backdrop detail at full focus |
| `quietMix` | 0.45–0.8 | Move the background toward the paper color |
| `dotOpacity` | 0.25–0.55 | Establish texture without dominating the composition |
| Enter/leave interval | 0.6–1.4 seconds | Give attention changes room to resolve |
| Reading hold | 1.5–3 seconds or longer | Allow the actual content to be read |

Choose the paper color for sufficient foreground contrast, and inspect both focus endpoints. A dark design may use a dark paper and a light foreground. Do not assume that making a background lighter always improves readability.

`focusEnvelope` accepts ordered intervals such as `{enter:[1,2], leave:[6,7]}`. It holds focus at one between them. Use `focus:1` directly for a shot that should stay quiet; the helper does not require a return animation.

## Useful adaptations

For a relief illustration, place the dominant height changes below the reading area and use gentle model-time drift. For a flat map, hold the background model still and let a separate, crisp boundary become the focus. The shared operation is background attention management; the two subjects need different geometry and composition.

For an actual data map, keep its legend, selected boundary and essential labels outside the halftone pass. If the field's fine detail is evidence, show a clean view before using this decorative treatment or omit it entirely. Do not infer physical elevation or uncertainty from an arbitrary aesthetic palette.

## Limits and review

This implementation uses one sample per lattice cell plus eight additional taps during a focus handoff. Large canvases or small pitch values increase cost. Benchmark the chosen delivery size; no real-time or cross-device performance claim is implied. It uses RGB interpolation for illustration, not calibrated color or scientific resampling.

A still study establishes layer separation, not motion comfort. Review complete playback and the reduced-motion mode at the target size. Scrub across both interval boundaries and rerender them in a different order. If a moving background continues to compete during the reading hold, lower its model speed or freeze it independently of the screen treatment.
