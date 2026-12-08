# Reveal timing

## Message before timing

Decide what must be read, by whom, at what viewing size, and alongside which product action. Choose hierarchy, placement and rhythm for that message. The curves and durations below implement one soft-reveal family; they are not a required entrance for every title. Use a static or different treatment when clearer, and do not call font, color or word replacement a new design.

## Property curves

Use absolute time in seconds. For a reveal starting at `t0`, set `u = (t-t0)/duration` and define `ease(x) = 1-(1-clamp(x,0,1))^3`.

For the bundled soft entrance, the helper evaluates:

- `y = final_y + travel*(1-ease(u))`
- `opacity = ease(u/0.85)`
- `blur = initial_blur*(1-ease(u/0.70))`

These are the bundled helper's entrance curves. Blur resolves first, then opacity, then position. The blur fraction is configurable through `blurFraction`; all three properties reach explicit final values.

Render blur on a sufficiently padded off-screen layer or with an equivalent safe compositor operation. The padding must cover both the blur kernel and the translated text bounds.

## Multi-line blocks

When stagger supports the message, choose its delay and grouping for the actual language. The sample uses 0.04–0.08 s between lines with shared easing and travel. A simultaneous arrival may be clearer; do not stagger every block by habit. For staggered lines, calculate the total entrance as `duration + (line_count-1)*stagger`.

For dense text, reveal by complete phrase or line. Per-glyph animation should be reserved for a specific reading purpose and must still reach a coherent final phrase.

## Reading interval

Measure hold time from the moment the final required line becomes legible. The sample's 1.20–2.50 s sharp hold is a technical example, not evidence that the actual audience can read a given message in that time. Account for language, unfamiliar terms, viewing size and surrounding action; read the message aloud or run a timed playback check before finalizing.

If the surrounding geometry remains active, increase reading time or reduce its motion near the text. Keep the baseline stable during the main reading interval.

## Exit

Choose the exit from the next action and the message's role. The sample uses a 0.18–0.30 s opacity fade with small upward translation. A direct cut, persistent label or other transition may be more suitable. Blur is optional; do not make every departure feel defocused.

When two messages share a location, allow a short empty interval or a clear geometric transition. Overlapping words must never create an unintended third message.

## Reduced motion

Use a 0.15–0.25 s opacity entrance, no travel, and no blur when reduced motion is required. Preserve the same final hierarchy and reading interval.

## Output checks

Inspect a sharp title, the blur midpoint, the first frame of full opacity, and the exit endpoint. Check fine strokes after encoding. Confirm line breaks, font coverage, and safe margins in the actual exported dimensions.

Review the sequence beyond individual titles: does its structure and relationship to the visuals explain the intended product task or result with the name and logo hidden? If unrelated copy could replace it without meaningful changes, revise the narrative, placement and rhythm. Passing timing calculations alone does not establish a distinct design.
