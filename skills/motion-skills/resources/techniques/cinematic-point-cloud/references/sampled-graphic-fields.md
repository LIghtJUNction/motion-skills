# Sampled graphic fields

Use persistent cells or samples when the relationship between a continuous image and discrete marks is the visual subject. Read [discrete samples](discrete-samples.md) for identity and text shaping. A two-dimensional field needs no invented depth or point-cloud camera.

## Character coverage

Evaluate an inspected source mask or luminance field at stable cell locations. Decide whether the input controls mark choice, ink coverage, size or opacity. State the polarity: on a light surface, more ink usually makes a darker cell; on a dark surface, more light coverage makes a brighter cell. Avoid silently inverting a measured value.

Measure each candidate glyph's coverage in the actual font, weight and cell bounds before ordering a character ramp. Character count and character code are not coverage estimates. Average the source over the cell footprint when high frequencies would alias. Preserve the lattice origin and use stable cell IDs; resizing changes sampling only through a declared layout state.

Choose whether the glyph represents a contour, an interior fill or a continuous tone. A moving outline can remain sparse with generous negative space. A full-frame field can use changing coverage to form broad waves. These are alternative compositions, not a mandatory sparse-to-dense opening.

Use a deterministic continuous mapping or cached threshold/hysteresis decisions. Do not choose fresh random characters every output frame. Stateful hysteresis requires a fixed-step cache for reproducible seeks; a smooth coverage mix can be evaluated directly from absolute time.

## Shared dot lattice

Keep the background and subject on the same grid when their connection is the mechanism. Let a source mask `M_i(t)` modulate dot radius or luminance at stable cell `i`. One radius model is `r_i = rBackground + M_i * (rSubject - rBackground)`; authored field modulation can further change that radius within explicit bounds.

Keep a small nonzero background radius only when the persistent field matters. Disabling all non-subject cells changes the effect into an isolated dot silhouette; choose that deliberately. Express radius in source units and inspect projected diameter and spacing after the camera transform. Use instancing or a fragment shader for dense fields; do not create thousands of independent DOM elements.

Apply an intended sheet bend or perspective to the shared positions once. Glyph coverage, background points and deformation must refer to the same coordinates. A camera tilt must not turn thin dots into unstable one-pixel flashes at export size.

## Density and negative space

For a granular cloud, define a continuous nonnegative density `rho(p,t)` and a separate exclusion field `H(p,t)`. Evaluate effective density as `rho * (1 - H)`, with both factors bounded. An off-center void and a directional density gradient can preserve a meaningful asymmetry; a uniform torus is a different subject.

Generate stable sample positions or IDs once, then vary their weight, size or deterministic trajectories. If density controls visibility, use a smooth threshold or cached decisions to prevent boiling. Particle brightness is illustrative unless it has a declared calibrated meaning. Do not infer scientific lensing or a physical simulation from a bright cloud around a dark region.

Use [procedural type material](../../soft-type-reveals/references/procedural-type-materials.md) when a shaped text texture drives these fields or hands off to optical deformation. Use representation-flow only when the story includes a real source-to-target identity correspondence.

## Inspect the delivered scale

Compare a crop containing individual cells with the full image at its intended viewing size. The near view should show coherent marks; the far view should preserve the intended contour or density structure. Check frame sequences for crawling, glyph switching and compression loss.

Keep required copy outside decorative glyph material or provide a complete readable interval. For reduced motion, retain the source meaning in a sparse settled field. Change the sampling rule, subject and spatial organization for a new brief; a new word or random seed does not create a new visual argument.
