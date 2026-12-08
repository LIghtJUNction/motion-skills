# Contour growth and granular edges

Use controlled contour expansion when a mark should swell, merge, erode or recover. Read [field construction](production.md) for target coverage, density and protected negative space. A distance-threshold animation is an authored morphology operation; describe fluid simulation only when a solver actually produces the material.

## Keep the target fixed

Shape the approved text or motif first and keep its original contour. Define a signed distance `d(p)` in source pixels, negative inside the mark. Use a growth offset `g(t)` and bounded, spatially coherent perturbation `n(p,t)`. A possible coverage is `1 - smoothstep(-a, a, d - g - n)`, where `a > 0` is the antialiasing width in the same units.

Positive growth expands the contour; negative growth erodes it. Move this threshold instead of scaling the whole word: expansion changes stroke thickness, gaps and counters while retaining the original placement. A uniformly enlarged text layer produces another geometric behavior.

Compute distance from the original contour, not the previous expanded output. Cache a generated distance field or recompute it from the unchanged source. Support sufficient range and texture padding for the largest growth; an encoded field that clips at its distance limit will flatten the boundary.

## Couple roughness to the action

Anchor noise in source or substrate coordinates and evolve it continuously. Multiply edge variation by the material event envelope, so roughness develops with growth and returns with it. Keep broad contour variation separate from fine granulation. Re-seeding noise every frame produces unrelated flicker.

Confine detached speckles to a bounded band around the moving edge, for example using the distance `abs(d - g)`. Let their density and radius follow the same event state. Keep stable particle IDs or deterministic noise coordinates. A fixed full-screen noise overlay does not describe changing material.

Choose material scale from the intended display size. Inspect fine grains after encoding; subpixel detail that disappears or crawls should be simplified. The grain envelope may trail the contour briefly when an authored residue is intended, but define that timing explicitly.

## Protect reading and permit deliberate abstraction

For required wording, preserve counters, thin gaps and accents throughout its readable interval. Use a protected negative-space mask or reduce local growth where necessary. For an explicitly material phase, temporary counter closure and stroke fusion may be part of the action; mark that phase as non-reading.

At the declared reading state, return growth and perturbation to zero and restore the original coverage. Compare the settled silhouette with the approved source, including internal holes. Avoid crossfading in a separately laid-out word with a different baseline or weight.

An expressive passage may end in another designed state or a declared cut. A product film that needs a final message must supply its own resolved ending and adequate reading time. Do not copy an abruptly ending reference as the delivery plan.

## Transfer and acceptance

Pass the target ID, distance sign convention, source pixel scale, distance range, growth envelope, noise coordinates, protected regions and current seconds. Keep one owner for the final contour and camera.

Inspect original, strongest expansion, narrowest counters, recovery and smallest delivered size. Render the same time after seeking to detect accumulated drift. Review the full passage for sudden topology pops, unstable grains and unintended loss of wording. For reduced motion, use the approved contour with restrained static texture or a simple coverage reveal.
