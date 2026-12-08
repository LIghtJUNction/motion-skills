# Localized distortion with a crisp text handoff

Use a brief spatial disturbance only when it serves the message. Keep essential instructions, controls and measured results readable. Reuse [timing and sentence continuity](timing.md) for script-aware grouping, sharp reading intervals and stable context.

## Keep the final text authoritative

Shape the complete final text with its actual font, width, script and line breaks before adding distortion. Preserve that layout as the authoritative state. The effect may change sampled appearance; it must not independently rearrange the final baseline or paragraph.

For an interactive interface, keep one semantic text representation. A raster or GPU overlay supplies visual effects, not a second accessible copy. Load the final font before capturing its appearance. Refresh bounds when copy, font, layout or viewport changes. A reference's selectable-looking text does not establish its accessibility implementation.

## Bound the sampling operation

Declare text-local coordinates, affected region, displacement units, clipping bounds and the transform into the delivered canvas. Parameterize layout, scrolling and disturbance separately, with one owner for their composed transform.

Sample the temporary text visual at displaced coordinates within the chosen region. Bring displacement smoothly to zero at the region boundary to avoid a seam. Reserve texture padding for the maximum displacement and blur together. Inspect narrow stems, accents, punctuation and neighboring lines for cropping or unintended overlap. Keep any deliberate folding or mirroring brief enough to avoid an unintended readable word.

This is an authored sampling construction. It does not establish a physical lens, material property or the method used to produce a reference. Choose the renderer for the needed operation; the existing opacity, translation and blur helper does not implement displacement.

## Resolve into the crisp layer

Drive displacement, temporary blur and effect visibility from one event-local state. Resolve to exactly zero displacement, zero blur and the intended opacity. Before transferring visibility, match font metrics, crop, baseline and scale between the effect and authoritative layers.

An export can resolve within one renderer. An interface overlay can yield to semantic text. In both cases, prevent duplicate strokes, an opacity jump or a one-frame layout reset. Check the actual output rather than assuming two renderers produce identical pixels.

Start the reading interval only after every required line is legible. Keep the disturbance finished throughout that interval. Attribute an interaction trigger only when its behavior is verified.

Inspect first disturbance, strongest deformation, boundary, resolution and the first crisp frame. Check supported scripts and changed line breaks, plus both light and dark backgrounds. Review playback separately. For reduced motion, show the final text or use a brief opacity entrance. Rebuild the treatment around the product's copy and reading task.

For an executable WebGL2 implementation, use the [local text fields contract](local-text-fields.md) and its [text-field helper](../scripts/local-text-field.mjs). Select `refract` for bounded image displacement; choose a real optical renderer when the subject requires actual light transport. Keep the region, smooth boundary, source padding and exact endpoint checks explicit.
