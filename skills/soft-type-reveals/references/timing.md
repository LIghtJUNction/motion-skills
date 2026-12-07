# Reveal timing

## Property curves

Use absolute time in seconds. For a reveal starting at `t0`, set `u = (t-t0)/duration` and define `ease(x) = 1-(1-clamp(x,0,1))^3`.

Start with:

- `y = final_y + travel*(1-ease(u))`
- `opacity = ease(u/0.85)`
- `blur = initial_blur*(1-ease(u/0.70))`

These are the bundled helper's entrance curves. Blur resolves first, then opacity, then position. The blur fraction is configurable through `blurFraction`; all three properties reach explicit final values.

Render blur on a sufficiently padded off-screen layer or with an equivalent safe compositor operation. The padding must cover both the blur kernel and the translated text bounds.

## Multi-line blocks

Delay each line by 0.04–0.08 s. Use identical easing and travel so the block reads as one group. Calculate the total entrance as `duration + (line_count-1)*stagger`.

For dense text, reveal by complete phrase or line. Per-glyph animation should be reserved for a specific reading purpose and must still reach a coherent final phrase.

## Reading interval

Measure hold time from the moment the final required line becomes legible. A 1.20–2.50 s sharp hold suits brief titles; longer or unfamiliar text needs more time. Read the actual message aloud or run a timed playback check before finalizing.

If the surrounding geometry remains active, increase reading time or reduce its motion near the text. Keep the baseline stable during the main reading interval.

## Exit

Use a 0.18–0.30 s opacity fade with at most a small upward translation. A modest blur increase can soften the departure, but avoid making every transition feel defocused.

When two messages share a location, allow a short empty interval or a clear geometric transition. Overlapping words must never create an unintended third message.

## Reduced motion

Use a 0.15–0.25 s opacity entrance, no travel, and no blur when reduced motion is required. Preserve the same final hierarchy and reading interval.

## Output checks

Inspect a sharp title, the blur midpoint, the first frame of full opacity, and the exit endpoint. Check fine strokes after encoding. Confirm line breaks, font coverage, and safe margins in the actual exported dimensions.
