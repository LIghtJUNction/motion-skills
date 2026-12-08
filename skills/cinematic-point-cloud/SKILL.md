---
name: cinematic-point-cloud
description: Create restrained cinematic motion graphics with coherent point-cloud morphs, sparse mesh geometry, dark negative space, and deliberate pacing. Use when product-specific geometry or a point-based identity carries the idea; do not use as a generic opening for every promotional film.
---

# Cinematic Point Cloud

Build a quiet charcoal stage around one sharply defined moving form. Preserve the identity of every point as geometry changes so the viewer can follow a continuous transformation.

## Product-specific direction

Choose this technique only when it helps explain the product or expresses an intentional visual identity. Derive geometry, framing, palette, pacing and transitions from the actual brief. The neutral templates and parameter tables are study aids; compose a new scene for the product. Reject a result that works unchanged after replacing the product name. Avoid repeating an earlier film's opening, scene order or motion pattern without a product-specific reason.

## Workflow

1. Define the canvas, duration, required text slots, and final delivery frame rate. Use seconds for animation timing and normalize layout to canvas height.
2. Reserve negative space before placing geometry. Give one form visual priority; arrange supporting text outside its busiest silhouette.
3. Build deterministic point arrays with the same count and stable indices for every target form. Store position, depth, opacity, and optional connectivity separately.
4. Design a sequence of anticipation, travel, settling, and readable hold. Use the motion recipes in [references/motion.md](references/motion.md).
5. Set point and line contrast with [references/style.md](references/style.md). Review the silhouette at small size before adding detail.
6. Render the beginning, the middle of each morph, each settled pose, and the ending. Then play the complete sequence at delivery speed.

## Visual contract

All values below are recommended production recipes. Scale pixel values by `canvas_height / 1080`.

| Property | Starting value |
| --- | --- |
| Stage | `#171717`, flat and neutral |
| Primary points | Near white, `#E8E8E5` to `#F6F6F2` |
| Point diameter | 2–4 px, with restrained depth variation |
| Hero diameter | 0.42–0.56 of canvas height |
| Mesh line | 0.6–1 px, low contrast |
| Accent | Optional muted blue, below 2% of the visible composition |
| Safe margin | At least 0.07 of the shorter canvas dimension |
| Settled hold | 1.2–2.5 s, adjusted for text reading time |

Keep edges clean. Do not add bloom, flares, bright fog, or a glowing halo as a default. Depth should come from position, occlusion, scale, and restrained contrast.

## Point identity

Use one identity set `i = 0 … N-1` throughout a continuous morph. Generate all target positions once. Animate each identity between its target positions; do not regenerate random positions every frame or replace the identity set at a transition.

For each point, compute `p_i(t) = mix(A_i, B_i, e(t))`, optionally adding a shallow shared-direction arc. Use a stable correspondence between the two forms. If trajectories collapse into a bright central knot, change correspondence or add a coherent arc before increasing blur.

Render dense regions with alpha-aware accumulation. Reduce point count, diameter, or opacity when the silhouette loses its internal structure.

## Composition and rhythm

- Give geometry time to settle before introducing a new primary message.
- Use a strong morph as the focal event; keep camera and typography quieter during that event.
- Let small rotations continue through a hold at a low angular speed.
- Reuse the current shape, direction, or center of mass as the next shot's anchor.
- Finish with a stable, readable pose and a controlled fade.

## Reference assets

Use the neutral [composition](assets/templates/reference.svg) and [morph stages](assets/templates/morph-stages.svg) as layout and contrast guides. Replace content slots with the requested material while preserving the hierarchy and spatial balance.

## Reusable module

[scripts/point-cloud.mjs](scripts/point-cloud.mjs) exports deterministic geometry and a Canvas2D drawing helper. It has no package imports.

| Function | Inputs and result |
| --- | --- |
| `makeLattice(rows = 46, columns = 80)` | Returns `rows × columns` samples with stable `id`, `u`, `v`, row, column, and seed fields. Build it once per sequence. |
| `shapePoint(shape, u, v, time = 0)` | Returns `[x, y, z]` for `sphere`, `torus`, `ribbon`, `wave`, or `cube`. A custom `(u, v, time) => [x, y, z]` callback is also accepted. |
| `rotatePoint(point, yaw = 0, pitch = 0, roll = 0)` | Rotates a coordinate; angles are radians. |
| `interpolatePoint(sample, from, to, progress, time, turbulence = 0.18)` | Returns a morph position with a travelling sweep and a coherent deformation envelope. Progress 0 and 1 reach the exact endpoints. |
| `drawPointCloud(ctx, lattice, options = {})` | Draws points and optional short mesh edges; returns projected points in stable lattice order. |

Drawing options include `time` in seconds; `from`, `to`, and normalized `progress`; center `x`, `y`; `radius`; `yaw`, `pitch`, `roll`; and `opacity`, `mesh`, `pointSize`, `turbulence`, `dispersion`, `accent`, `streaks`. `pointSize` is a radius in design pixels. `streaks` controls short motion traces during a morph. Custom geometry callbacks should return finite coordinates with a scale comparable to the built-in forms.

The drawing helper uses a 1920 × 1080 design space. Scale and position the Canvas2D context to fit the delivery canvas before calling it. Use a uniform scale with padding when preserving the composition across aspect ratios.

## Acceptance

- Point identities remain stable through every continuous transformation.
- The hero form stays legible at quarter-size preview.
- Mesh edges support the surface without turning it into a wire cage.
- The busiest animation does not overlap the shortest text reading interval.
- The complete clip has no accidental flash, clipped edge, duplicate terminal frame, or unresolved end motion.
