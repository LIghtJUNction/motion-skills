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
