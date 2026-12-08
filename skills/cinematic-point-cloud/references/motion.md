# Coherent morph recipes

## Purpose before choreography

Choose the states and the reason for their transformation from the current product or visual brief. Stable correspondence is a technical requirement for a continuous morph; a sphere-to-torus sequence, slow orbit or recurring travel-and-hold pattern is not. Reuse the mathematics below while designing a distinct progression. Omit a morph that explains nothing, and do not use random deformation as a substitute for product-specific design.

## Time model

Evaluate animation from absolute time in seconds. For a segment starting at `t0` with duration `d`, use `u = clamp((t - t0) / d, 0, 1)`. This gives the same composition at a given time for different output frame rates.

For a soft start and end, use quintic easing:

`e(u) = 6*u^5 - 15*u^4 + 10*u^3`

For a quicker arrival with a quiet finish, use cubic ease-out:

`e(u) = 1 - (1-u)^3`

Choose the curve by the intended speed profile. Keep a single primary motion curve within a transformation.

## Shape correspondence

Generate each target with a stable normalized coordinate such as `q = i / (N-1)`. Keep angular ordering consistent across curved targets. For surface samples, store a two-dimensional parameterization or a deterministic nearest-neighbor assignment once, then reuse it during rendering.

The bundled module parameterizes both surfaces with the lattice's stable `u` and `v`. A 0.47-column offset between rows creates a gently helical sampling order while retaining stable identities. Its main transition travels across the starting form: each point receives a delay based on its initial vertical position, then follows a quintic local interpolation. A sinusoidal deformation envelope is zero at both endpoints and creates controlled complexity during travel.

Where interpolation folds too much geometry through the same region, add an arc:

`p_i(u) = mix(A_i, B_i, e(u)) + h_i * sin(pi*e(u)) * n_i`

Choose `n_i` from a coherent field and keep `h_i` modest. The arc vanishes at both endpoints. It should clarify the transformation rather than introduce unrelated turbulence.

## Timing recipes

This table describes phases available to one motion study. Choose only the phases needed for the intended action and derive their duration from distance, meaning and reading load. Do not repeat this rhythm as the structure of every shot.

| Phase | Suggested duration | Purpose |
| --- | --- | --- |
| Anticipation | 0.10–0.18 s | Small coordinated rotation or compression |
| Primary morph | 0.70–1.00 s | Transfer the silhouette with a visible travelling sweep |
| Settling | 0.12–0.25 s | Resolve remaining rotation or displacement |
| Stable hold | 1.20–2.50 s | Let the geometry and text register |

Phases may overlap, be omitted, or use different durations when the action calls for it. Protect longer text with sufficient reading time rather than assuming every pose fits the sample hold.

For a wave-like morph, allocate 30–60% of the whole morph interval to the travelling onset and the remaining 70–40% to each point's local movement. The bundled implementation uses a maximum delay of `0.60 × morph_duration` and a local movement lasting `0.40 × morph_duration`. Both are fractions of the same interval, rather than additional seconds after it.

For a subtler wave, reduce the delay fraction and increase the local movement fraction so they still sum to one. Compute each delay from stable identities or initial positions, and keep the final target time common and explicit. The default fractions live inside `interpolatePoint`; adjusting them requires editing that helper.

## Camera and continuity

Use a slow orbit or slight push only when it reveals relevant structure; a fixed camera is valid. A drift of 3–8 degrees per second is one study value, not a default requirement. Maintain the camera relationship through a continuous morph; choose cuts and axis changes deliberately for the story.

Avoid simultaneously accelerating the camera, rotating the object, changing the point layout, and revealing text. Give the viewer one dominant motion to track.

## Frame checks

Inspect endpoint frames and evenly spaced frames across the morph. Track several point identities through the full interval. Look for sudden changes in speed, excessive midpoint density, depth-order popping, and cropped silhouettes.

Also review the complete storyboard with names and logos hidden. If the forms and progression remain interchangeable with an unrelated product, redesign the subject and choreography; correct interpolation alone does not make the sequence specific or original.

Use temporal supersampling only when fast motion produces visible strobing. Average a small number of subframe evaluations within a short shutter interval; retain sharp settled poses. Render a lower-motion alternative when required by the delivery context.

## Spatial visibility passes

Use a visibility pass when the object should stay in place while attention travels through it. Keep sample identities and geometry fixed, then evaluate opacity or brightness from a separately defined field in object space or the declared screen space. For example, a band can depend on distance to a moving plane or path. A circular sweep is optional; choose the field from the structure being explained.

Drive the field and any visible guide from the same position and presentation clock. Keep the guide registered through camera movement. Define the width, falloff, maximum intensity and visibility left behind the pass. Do not erase a feature before its reading interval is complete or brighten overlapping passes without a bound. Keep text in a separate stable reading layer.

Distinguish revelation from transformation: a feature becoming visible has not changed shape, completed work or passed a test. Label an illustrative diagnostic-like sweep when it could be read as measured evidence. Verify leading edge, maximum overlap, trailing edge and settled endpoint; track several identities to confirm that the material pass did not recreate the geometry. Do not prescribe a central emblem, radial ring, pseudo-code backdrop or repeated scan cadence for every product.

## Optional deformation from a rest pose

A spatially varying rotation can make subregions move differently while preserving one recognizable form. Use it only when the axis and affected region serve the current explanation or visual brief. It does not require a particular subject, voxel material, band count, or fixed choreography.

Store each sample's immutable rest position `p0` and stable ID. Choose an origin `c` and a unit axis `n`. Derive its axial coordinate `s = dot(p0-c, n)` and radial component `r = p0-c-s*n` once. Evaluate `p(t) = c + s*n + rotateAroundAxis(r, n, envelope(t)*profile(s))` from absolute time. The profile may be smooth or piecewise; its boundaries follow the intended structure. A temporary effect uses a bounded envelope that reaches zero at the declared rest endpoints.

Use [axialDeform](../scripts/rest-deformation.mjs) with the immutable `[x, y, z]`, `origin`, `axis`, an `angle` in radians, and a pure `profile(s)`. The helper normalizes a nonzero axis and returns a new coordinate. Supply `angle = amplitude * envelope(time)` from absolute time; retain IDs alongside the coordinates. It does not transform normals or solve elasticity.

Derive band membership from rest coordinates. Do not assign a sample to a new band from its deformed position or apply each frame's rotation on top of the previous frame. Those choices can create drift, seam changes and frame-rate dependence. If two regions need different pivots or translations, declare them explicitly and retain ownership through the transition.

Keep geometry identity separate from cell size, raster grain and lighting. Update normals consistently with the deformation when the renderer uses them. Inspect the axis, seams, silhouette, depth ordering and return pose; a striking midpoint is insufficient if the shape fails to recover. Use restrained deformation or settled states when continuous twisting would obscure the meaning or violate the delivery's motion preferences.

### Overlapping local controls

For localized displacement, reuse the rest coordinates, identities, clock and normal-handling rules above. Give each control a persistent ID, a center in rest space, a positive influence radius and a displacement evaluated at the current absolute time. An authored control does not establish a physical force or a recovered source algorithm.

One bounded blend uses nonnegative weights:

```text
q[i,j] = clamp(1 - distance(P0[i], C[j]) / R[j], 0, 1)
g[i,j] = q[i,j]^2 * (3 - 2*q[i,j])
w[i,j] = g[i,j] / max(1, sum_k(g[i,k]))
P_i(t) = P0[i] + sum_j(w[i,j] * D_j(t))
```

Use `localControlDeform(rest, {controls, pinned})` from [rest-deformation.mjs](../scripts/rest-deformation.mjs). Each control supplies `center`, `radius` and `displacement`; retain IDs outside the coordinate helper. A pinned point returns its rest coordinate. Evaluate weights from the rest pose, not the preceding frame or deformed position. Changing the influence centers requires an explicit authoring decision.

Because the weights are nonnegative and sum to at most one, displacement cannot exceed the largest supplied control-displacement magnitude. This bounds movement only. It does not preserve topology, prevent intersections, conserve volume or keep an opening visible. Inspect required gaps and contacts separately; a dark patch does not establish a geometric hole.

Check overlapping influences, the support boundary, pinned points, maximum displacement and the exit. Return the evaluated control state with the existing geometry handoff. Use another model or reduce excursion when the intended constraints fail.

## Periodic motion and export

Choose a loop only when recurrence serves the subject. Declare a start time `t0` and positive period `T`, then derive phase from absolute time: `phi = 2*pi*fract((t-t0)/T)`. Construct every participating motion as a periodic function of that phase. Wrapping an arbitrary timeline does not establish continuity.

Compare the complete state at `t0` and `t0+T`: sample identities and correspondence, positions, orientations, material colors, opacity, visibility fields, lighting, camera and attached graphics. Match their time derivatives where continuous motion crosses the boundary. Returning to the same pose with a different velocity produces a visible change in motion. Keep random attributes deterministic and make any evolving noise periodic. Evaluate trails and shutter samples across the same wrapped period.

The bundled renderer defaults to `yaw = time * 0.13`. A closed morph therefore does not automatically close the camera-relative orientation. Override that drift with a compatible periodic orientation, or choose and verify a period that closes every participating state.

For export, choose an integer frame count `N` and frame rate `fps`, with `T = N/fps`. Render the half-open interval using `t_k = t0 + k/fps` for `k = 0..N-1`. Keep the diagnostic endpoint at `t0+T` out of the exported sequence; duplicating it adds a hold at the seam.

Inspect consecutive frames across the repeated boundary and play the actual encoded delivery repeatedly, including audio if present. Check position, velocity, visibility, trails and compression artifacts at the join. Report the seam checks actually performed; a sampled reference does not establish that its original video loops seamlessly.
