---
name: soft-type-reveals
description: Create restrained typographic motion with brief blur-to-sharp reveals, small vertical travel, deliberate line staggering, and readable holds. Use as a supporting treatment when the product's message benefits from a quiet readable arrival; vary its rhythm and omit it where direct text or real UI is clearer.
---

# Soft Type Reveals

Reveal typography by resolving a small amount of blur and motion into a crisp, stable line. Treat the readable pose as the destination of every entrance.

## Product-specific direction

Choose this technique only when it helps explain the product or expresses an intentional visual identity. Derive geometry, framing, palette, pacing and transitions from the actual brief. The neutral templates and parameter tables are study aids; compose a new scene for the product. Reject a result that works unchanged after replacing the product name. Avoid repeating an earlier film's opening, scene order or motion pattern without a product-specific reason.

## Workflow

1. Set the final copy, font, maximum line width, alignment, and safe margins before animating.
2. Break text into meaningful lines. Use line-level animation by default; keep words and glyphs intact for readability.
3. Fit the final sharp layout to the canvas. Then add opacity, vertical translation, and blur as independent properties.
4. Apply the recipes in [references/timing.md](references/timing.md).
5. Coordinate text with the surrounding motion: allow a focal geometric move to settle before a dense message arrives.
6. Inspect the fully sharp frame and watch the complete reading interval at delivery speed.

## Visual contract

Recommended values use a 1080 px canvas height and scale proportionally.

| Property | Starting value |
| --- | --- |
| Stage | `#171717` or another quiet, high-contrast surface |
| Text | Near white with a neutral sans-serif |
| Short title | 80–110 px |
| Supporting line | 40–46 px |
| Vertical travel | 6–16 px |
| Initial blur radius | 8–16 px |
| Entrance | 0.25–0.45 s |
| Line stagger | 0.04–0.08 s |
| Sharp hold | At least 1.20–2.50 s; extend for actual reading load |
| Exit | 0.18–0.30 s |

Keep blur brief. The final pose must be fully sharp, opaque, and stationary apart from a deliberately designed parent movement.

## Hierarchy

Give each shot one primary message. Use size, spacing, and position to distinguish supporting text. Keep letter spacing restrained and review the actual script; wide tracking can reduce legibility in compact text.

Use optical alignment where letter shapes make mathematical centering look uneven. Reserve enough surrounding space for the initial blur and travel so neither is clipped by the layout box.

## Motion rules

- Start text slightly below its final baseline and ease into place.
- Resolve blur earlier than the end of the position animation so the arrival feels precise.
- Use short line staggering for a multi-line block, with shared direction and easing.
- Avoid per-letter random delays, large spring bounce, or repeated blur pulses during a readable hold.
- Give the exit a clear end time before the next primary message occupies the same region.

## Reference assets

Use the neutral [text composition](assets/templates/reference.svg) and [timing template](assets/templates/timing.svg) to guide spacing, hierarchy, and motion. Replace slots with the requested copy, then refit the final layout before animating.

## Reusable module

[scripts/type-motion.mjs](scripts/type-motion.mjs) exports pure timing and Canvas2D text helpers. It has no package imports.

| Function | Inputs and result |
| --- | --- |
| `revealState(time, options = {})` | Returns `{opacity, y, blur}`. Timing options are `start`, `end`, `enter`, and `exit` in seconds; `offset` and `blur` use pixels; `blurFraction` sets the portion of the entrance used to resolve blur. |
| `drawText(ctx, text, x, y, time, options = {})` | Draws one line with the reveal state. Text options include `size`, `weight`, `color`, `align`, `family`, `opacity`, and `letterSpacing`, plus the timing options. |
| `drawWords(ctx, text, x, y, time, options = {})` | Centers a space-delimited phrase and offsets each word's `start` by `stagger` seconds. Other text and timing options pass through. |

`revealState` defaults to a 0.42 s entrance, 0.28 s exit, 14 px travel, and 9 px blur. Blur resolves in the first 70% of the entrance, opacity reaches its target in 85%, and position finishes at 100%. `end` marks completion of the exit. Keep the interval long enough for the entrance, reading hold, and exit. For scripts without spaces, use `drawText` per complete line or a caller-defined phrase segmentation.

The default font family is DejaVu Sans with common sans-serif fallbacks. Load an appropriate font before drawing. Blur uses the Canvas2D `filter` property; verify that the chosen rendering context implements it. Coordinates use the caller's current context transform.

## Acceptance

- The complete message reaches a fully sharp pose.
- Reading time begins after the last required line becomes legible.
- No glyph, accent, or script-specific mark is cropped.
- Text stays readable against both quiet and moving backgrounds.
- A reduced-motion variant can use an opacity-only entrance when the delivery context requires it.
