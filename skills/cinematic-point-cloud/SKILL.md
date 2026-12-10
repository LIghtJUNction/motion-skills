---
name: cinematic-point-cloud
description: Design product-specific point-cloud motion when sampled forms or continuous transformations help explain the supplied subject. Derive geometry, composition, color, camera and pacing from the product or visual brief; reject template reskins and omit point clouds when they add no meaning. Use for justified point-based identities, technical sequences, character-density or shared dot fields, minimal particle motion, or original abstract motion studies.
---

# Cinematic Point Cloud

Start from what the viewer needs to understand. Use points only when their form, relationship or transformation communicates that meaning. Preserve each point's identity during a continuous morph so the viewer can follow the change.

## Product-specific design — required

Apply these rules even when this skill is invoked directly, without the collection's entry point.

1. Identify the audience, the product task, the actual objects or states involved, and the evidence for the promised result. Read supplied product material before designing. Separate verified behavior from assumptions; do not invent functionality or measurements to justify a visual.
2. Decide whether a point representation makes the product easier to understand. If it would only provide a generic technology atmosphere, omit it and choose a more suitable representation. For a purely abstract study, define the visual question and intended progression instead of inventing a product story.
3. Consider materially different ways to tell the story before choosing one. Change the narrative emphasis, object relationships and composition, not only the palette or built-in shape name. Record why the selected direction fits the brief and why a plausible alternative does not.
4. Derive the target forms, their correspondence, framing, contrast, camera behavior and rhythm from that direction. State what each major transformation means. Do not force every sequence into a centered rotating object, a succession of standard shapes, or a final logo morph.
5. Compare the plan with the bundled examples and any accessible recent work. Explain concrete differences in story, subject, composition and timing. Do not claim to have checked work that is unavailable. Reusing interpolation or projection code is allowed; copying the shot structure and replacing labels is not.

Do not directly reuse a template's composition, shot order or timing with new copy, colors, logos, shape names or random seeds. Do not add arbitrary motion or effects merely to look different. A design choice must serve the product, the audience or the explicitly requested visual study. Preserve supplied brand constraints without letting them determine every film's structure.

## Workflow

1. Complete the product-specific design above, then define the canvas, duration, required messages, and final delivery frame rate. Use seconds for animation timing and normalize layout to canvas height.
2. Compose around the chosen subject and relationships. Reserve reading space and establish a clear focal hierarchy; do not inherit the sample's centered hero or text positions.
3. Build deterministic samples with the same count and stable indices for every target form. Store position, depth, opacity, material identity and optional connectivity separately.
4. Design motion and pauses around the information being revealed. Use [references/motion.md](references/motion.md) to implement the chosen behavior, not to impose the same phase sequence on every shot.
5. Choose point and line contrast for the product's palette and destination. Use [references/style.md](references/style.md) for projection and legibility checks. Review the silhouette at small size before adding detail.
6. Render the beginning, the middle of each morph, each settled pose, and the ending. Then play the complete sequence at delivery speed.

## Technical sample values

The following values describe one restrained technical study. They are not a collection-wide identity, a required palette, or a ready-to-use product design. Choose the actual layout, material and timing from the brief and explain the choices. Scale design-pixel values by `canvas_height / 1080`.

| Property | Sample value |
| --- | --- |
| Stage | `#171717`, flat and neutral |
| Primary points | Near white, `#E8E8E5` to `#F6F6F2` |
| Point diameter | 2–4 px, with restrained depth variation |
| Hero diameter | 0.42–0.56 of canvas height |
| Mesh line | 0.6–1 px, low contrast |
| Accent | Optional muted blue, below 2% of the visible composition |
| Safe margin | At least 0.07 of the shorter canvas dimension |
| Settled hold | 1.2–2.5 s, adjusted for text reading time |

Keep edges legible. Do not add bloom, flares, bright fog, or a glowing halo by habit. Make material and lighting choices deliberately; use position, occlusion, scale and contrast to establish depth.

## Point identity

Use one identity set `i = 0 … N-1` throughout a continuous morph. Generate all target positions once. Animate each identity between its target positions; do not regenerate random positions every frame or replace the identity set at a transition.

For each point, compute `p_i(t) = mix(A_i, B_i, e(t))`, optionally adding a shallow shared-direction arc. Use a stable correspondence between the two forms. If trajectories collapse into a bright central knot, change correspondence or add a coherent arc before increasing blur.

Render dense regions with alpha-aware accumulation. Reduce point count, diameter, or opacity when the silhouette loses its internal structure.

## Composition and rhythm

- Schedule reading intervals around the actual message and its visual evidence.
- When a morph carries the meaning, keep competing camera or typography motion subordinate.
- Use a rotation during a hold only when it reveals relevant structure; stillness is a valid choice.
- Use shared geometry or direction for continuity when the story benefits from it. Do not turn this into a mandatory transition between every shot.
- Resolve the final action and leave essential information readable. Choose the ending from the brief; a fade or logo morph is optional.

An optional raster material pass may use dots or stable row bands without changing geometric point identity; see [surface treatment](references/style.md). A separate spatial visibility field can reveal fixed geometry without morphing it; see [visibility passes](references/motion.md). Keep both treatments subordinate to the product and preserve a clean reading layer.

For a group that reads as one gesture, [shape the negative space](references/discrete-samples.md#shape-a-group-through-negative-space). Keep individual identities and check what the viewer sees as the gaps change. Test the silhouette in a fixed view before adding camera movement.

For colored sample scenes, finite repeated units or glyph material, read [discrete samples and instances](references/discrete-samples.md). Its cellwise marks can use a two-dimensional lattice; shaped text needs a glyph-capable renderer. Its depth-staging branch separates foreground scale cues, a readable middle focus and a sparse distant field, including declared scale cuts and near-plane checks. Preserve the same point identities while choosing world samples, camera-facing splats or bounded meshes deliberately. Use the pixel-world skill when the intended mechanism is a discrete screen grid and staged pixel scene rather than sampled spatial geometry.

For character-density images, persistent dot-grid lettering or granular density with a designed void, read [sampled graphic fields](references/sampled-graphic-fields.md). Keep source coverage and stable cell identities distinct; choose a two-dimensional field when depth adds no meaning.

## Reference assets

Inspect the neutral [composition](assets/templates/reference.svg) and [morph stages](assets/templates/morph-stages.svg) to understand silhouette, contrast and correspondence. They demonstrate principles, not layouts to fill in. Rebuild the product's geometry, composition and sequence; replacing their content slots is not an acceptable final design.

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

Treat the drawing helper as a technical implementation of the bundled study. Its white/blue colors, projection constants and travelling-onset behavior include hardcoded choices; they are not all exposed as options. Use the geometry functions with a project-specific drawing layer, or another renderer, when the brief requires different material or motion. Do not pretend an undocumented option changes the helper, and do not constrain the product to its defaults.

The drawing helper uses a 1920 × 1080 design space. Scale and position the Canvas2D context to fit the delivery canvas before calling it. Use a uniform scale with padding when preserving the composition across aspect ratios.

For optional deformation, [rest-deformation.mjs](scripts/rest-deformation.mjs) evaluates `axialDeform(rest, options)` or `localControlDeform(rest, {controls, pinned})` directly from rest coordinates. The latter blends overlapping authored displacements with bounded nonnegative weights. Read the [rest-pose and periodic export rules](references/motion.md) before choosing controls, constraints and a time envelope; neither helper is a physical solver.

## Acceptance

- With product names and logos hidden, the main forms and actions still communicate the intended product task or result. If the same sequence could be relabeled as an unrelated product without meaningful changes, redesign the story and geometry before final export.
- Every major morph has a clear communicative purpose; changing a built-in shape, color or random seed alone does not count as a new direction.
- The chosen composition and rhythm have product-specific reasons, and their differences from inspected examples are stated honestly. For an abstract study, evaluate the stated visual question and progression instead.
- Point identities remain stable through every continuous transformation.
- The focal forms stay legible at quarter-size preview.
- Mesh edges support the surface without turning it into a wire cage.
- The busiest animation does not overlap the shortest text reading interval.
- The complete clip has no accidental flash, clipped edge, duplicate terminal frame, or unresolved end motion.

Passing geometry or rendering checks does not establish originality. If the product fit or anti-template checks fail, revise the concept and affected shots, then inspect the new preview before exporting again.
