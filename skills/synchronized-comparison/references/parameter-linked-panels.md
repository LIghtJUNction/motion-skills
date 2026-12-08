# Parameter-linked panels

Use small multiples when the viewer needs to compare several responses to the same input. Each panel retains its identity, framing and scale while its formula, geometry and readouts follow one shared state. Choose the number and arrangement of panels from the relationship and the delivery size; a grid is useful only while every essential label remains readable.

## Define the comparison

State the input domain, units and response law for every panel. Distinguish an observed measurement from an authored mathematical model. An exact model demonstrates its stated equations; it supplies no evidence about an unrelated product's performance.

Choose what stays equal before animating. Use common source geometry when comparing operators, or common operators when comparing different source geometries. If both change, explain the separate roles with explicit row and column labels. Omit the grid when a single evolving view communicates the question more clearly.

Label a sweep through steady-state or equilibrium solutions as such. Recomputing a static response at each input value does not model the transient of a system with memory. Use a stateful model or recorded trace when the question concerns settling, delay or history; keep the same input history for all participants.

## Evaluate one state per frame

Compute the input once from absolute presentation time, then evaluate every panel from that input. Bind formula values, transformed vertices, basis arrows and derived quantities to the same panel result. Keep easing in attention and annotation layers; apply an input time warp only when declared and shared by every panel.

For a periodic authored model, use `theta = 2π × seconds / period + phase` and evaluate its wrapped phase. Specify the period in seconds and phase in radians. The [parameter helper](../scripts/parameter-grid.mjs) uses direct evaluation, so seeking and out-of-order frame export do not accumulate integration drift. Read [the API](helper-api.md) for its exact contract. For nonperiodic data, retain the existing shared evidence clock and original sample timestamps.

Keep every panel running while it is dimmed. Evaluate the complete state first and apply opacity during drawing. Attention describes what to inspect; it must not restart, delay or freeze a participant. A reduced-motion version can expose one shared scrubber or a few labeled parameter states, with all views changing together.

## Keep equations attached to geometry

Declare matrix storage, vector convention, axis order, handedness, origin and projection before implementation. For column vectors with `p′ = M p`, the transformed basis vector `M e_j` is column `j` of the matrix. A column-based accent can connect that matrix column to its basis arrow; maintain the same identity in every panel. Supply axis letters and arrowheads so color is not the only cue.

Apply the same transformation to the object's vertices, its surface grid and its basis arrows. For a pivot `o`, use `p′ = o + M(p − o)` consistently. A camera transform follows the object transform; apply the same camera to the origin, geometry, arrows and attached labels. Declare whether a dashed cage shows the undeformed object or the fixed coordinate frame.

Write the response law explicitly. A shear may use `k = a sin(theta)` when a bounded cycle serves the explanation; a displayed coefficient must equal the one used to transform the geometry. A tangent parameter has singularities and needs an explicitly restricted domain. Never replace a diverging coefficient with an invisible clamp or label an arbitrary deformation as a rotation.

Check mathematical invariants appropriate to the claim. A claimed rotation should preserve lengths and angles, with an orthogonal matrix and determinant one. A volume-preserving model should have the stated determinant. Test a basis vector and a non-axis-aligned point at selected parameter states; a matching silhouette alone can conceal a transposed matrix or wrong pivot.

## Preserve a common view

Use the same camera orientation and world-units-to-pixels scale for directly comparable cells. An orthographic projection makes scale comparison straightforward. Perspective is valid when its position, focal length and bounds are shared and its foreshortening serves the explanation. Do not fit each frame or each cell independently: automatic zoom can conceal a true size change.

Choose bounds from the full declared input domain before export. Include displaced geometry, arrowheads, numeric signs and label extents. Use modest static separators or whitespace to retain panel identity. Camera movement belongs in an establishing or later detail shot, after the simultaneous comparison is complete.

## Draw readable structure

Give semantic structure a visible hierarchy: origin and basis arrows, main silhouette, interior grid, then ghost geometry. Use translucent faces only when they clarify planes. Sort overlapping faces by camera depth or use a depth-aware renderer; strengthen front edges and quiet rear edges so a wireframe remains spatially readable.

Choose line widths, grid density and type size at the final playback size. Thin source lines can disappear after scaling and encoding. Reduce interior subdivisions before enlarging the canvas or adding glow. Keep tabular numerals and stable formula slots so changing values do not move their neighbours.

Reserve semantic accents when quantizing a GIF. Small colored arrows and matrix entries may occupy too few pixels for a frequency-based palette to preserve them. Include their full and dimmed shades deliberately, then inspect the encoded colors and labels at viewing size.

Move attention with a slow opacity envelope while preserving the layout. Treat a dim level around one quarter and short smooth fades as adjustable study values. Raise the dim level when the secondary panels carry information needed for comparison. Keep headers and the shared input readout stable; avoid a new entrance animation on every focus change.

## Adapt and inspect

Rebuild the comparison around the new subject. Possible applications include signal responses under one frequency, coordinate bases under one operator, or algorithm states under one common input. Select the actual response laws, source objects, labels, panel order and reading rhythm afresh. Reusing the reference's entire matrix arrangement or relabeling its objects does not establish a new explanation.

Inspect [the neutral vector study](../assets/templates/parameter-grid.svg) for shared input, matched viewports and attention without relocation. It specifies no mandatory palette, camera or number of cells.

Before export, inspect a neutral state, parameter extrema, every focus handoff and the loop seam. Check the encoded result at its intended viewing width. Reject independent clocks, dimmed-state pauses, mismatched equations, per-cell auto-zoom, clipped geometry, illegible formulae and unexplained changes of origin. Keep source observations separate from hypotheses about how another renderer was implemented.
