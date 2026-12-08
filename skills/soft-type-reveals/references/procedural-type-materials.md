# Procedural type as material

Use this method when shaped lettering, code or a vector mark is itself the visual subject. Choose each operation from what the current subject should express. A short graphic study can explore the behavior of a mark; a product film still needs actual product content and a meaningful action.

## Assign ownership before applying an effect

Keep the approved text layout or vector contour as the source of truth. Render it to a padded coverage or color texture after loading the actual font and shaping the complete language run. Preserve its original coordinates. Read [localized distortion](localized-warp.md) for the crisp-layer handoff and [timing](timing.md) for required reading.

Declare which text is material and which text the viewer must read. Material may temporarily fold, fragment or merge. Essential wording needs a protected layer or a fully restored interval. Do not force a continuous artistic study to repeatedly stop for nonexistent captions; do not count distorted frames toward a required reading hold.

Choose one coordinate owner for the original source, the control field and its final projection. Use isotropic source pixels or height-normalized units, seconds for time and radians for angles. Apply aspect correction once. Keep field amplitude separate from camera movement, texture scale and opacity.

| Operation | Reusable construction | What to inspect |
| --- | --- | --- |
| Delayed outlines | Sample the same authored pose at earlier times; draw older outlines first and the filled present last | The tail follows changes of direction; current strokes remain distinct |
| Local lens | Displace source lookup coordinates within a bounded lens field | Background content really bends or magnifies; the boundary rejoins the unchanged source |
| Local twist | Rotate lookup coordinates by a radius-dependent angle | Center remains finite; the outer field has no seam; the original layout returns |
| Horizontal strip displacement | Give each stable row band a coherent horizontal offset | Whole strips move together; quiet intervals restore the original word |
| Vertical ribbed lens | Modulate horizontal lookup inside a feathered moving window | Only the window changes the source; ribs distort content rather than merely draw lines |
| Character or dot field | Sample a coverage/density field on persistent cells | Read [sampled graphic fields](../../cinematic-point-cloud/references/sampled-graphic-fields.md) |
| Growing ink contour | Move a glyph-distance threshold with correlated edge variation | Read [contour growth](../../ink-fluid-type/references/contour-growth.md) |

These operations describe reproducible constructions. An observed effect does not identify its original software, physical solver or hidden implementation.

## Sample the original source

For inverse mapping, evaluate source coordinates `q = F(p, t)` for every output point `p`, then sample the unchanged original image at `q`. Do not repeatedly resample last frame's deformed output unless feedback is the intended, cached mechanism. This keeps seeking, time reversal and final restoration reproducible.

Keep the stage background separate from the displaced source so the field cannot drag the stage edges. Keep outside-source samples transparent rather than stretching edge texels into long bars. Reserve padding for the maximum displacement and reconstruction filter. For premultiplied input, filter and composite consistently; inspect both dark-on-light and light-on-dark edges. A scalar mask can avoid color fringes when only coverage matters.

Use an actual shader or displacement compositor for pixelwise optics. WebGL/GLSL, a Three.js shader material or [p5.js createShader](https://p5js.org/reference/p5/createShader/) can host this operation; the host owns texture upload, coordinates and compositing. The existing blur/translation helper does not perform texture displacement. Scripts can author and drive these tools without replacing them with a low-detail imitation.

## Delayed outlines

Let `pose(t)` describe the current mark's position, scale and rotation. Draw historical states at `t - k * delaySeconds`, not at fixed offsets from the current pose. Use thin outlines and decreasing contrast for history; keep the present filled and strongest. Derive perspective separately when true depth is needed. This is temporal sampling, not a claim of extruded 3D geometry.

Use [type-field.mjs](../scripts/type-field.mjs) `outlineEchoes(seconds, poseAt, options)`. It returns oldest-first layers with `time`, `age`, `outline`, `opacity` and the caller's `pose`. `count` is the number of historical layers, `delay` is seconds between samples, `decay` is the opacity multiplier per age and `since` excludes history before a cut. Before since, it returns no layers. At or after since, it adds one solid current layer. The helper does not shape, outline or draw glyphs.

Provide a pure `poseAt` function or an inspected cache. Do not freeze older geometry at a cut or clamp every earlier sample to the same first pose. A static path legitimately produces coincident history; reduce or omit it rather than calling static offsets a time trail.

## Bounded optical fields

For a standalone token resolve or one moving lens in an interface, use the complete [local text field renderer](local-text-fields.md), which owns texture upload and alpha handling. Use the functions below when a scene already owns its shader or needs custom twist, rib or strip behavior. Keep one renderer responsible for each effect surface.

The bundled `TYPE_FIELD_GLSL` string contains renderer-independent inverse coordinate maps. Inject it before the fragment shader's main function and supply a padded source texture. It has no uniforms, sampling calls, lights or frame history.

| Function | Coordinate contract |
| --- | --- |
| `mtTwist(p, center, radius, angle)` | Radius uses source units, angle uses radians; positive angle rotates lookup coordinates, so visible rotation is opposite |
| `mtLens(p, center, radius, strength)` | Strength is dimensionless; positive values reduce lookup radius and magnify the source near the center |
| `mtRibs(p, origin, size, feather, pitch, amplitude, phase)` | Origin is the rectangle's minimum corner, size its extent; feather/pitch/amplitude use source units and phase uses radians |
| `mtBands(p, originY, pitch, amplitude, seconds, angularSpeed, seed)` | Pitch and amplitude use source units; angularSpeed is radians per second; seed selects a stable band phase |

Use positive radii, pitches, rectangle extents and feather widths. Keep feather at most half the smaller rectangle extent when a fully active interior is wanted. Start the simple lens with strength between 0 and 0.8, then inspect the actual text; these are exploration values, not a measured material model. Multiple irregular droplets need a combined field and normal construction. The circular helper supplies a bounded lens primitive, not a fluid simulation or a complete glass shader.

Sample the displaced background before adding any glass rim, highlight or small channel offset. Derive highlights and any chromatic separation from the same field and limit their strength at the delivered size. Transparent circles over unchanged text do not demonstrate refraction. Leave unaffected text as a spatial reference.

For ribs, move the window or its phase deliberately. Use a smooth mapping for compression/expansion; use piecewise remapping only when repeated or broken images are intended. The sinusoidal helper implements bounded continuous refraction, not arbitrary repeated-image prisms. It does not draw decorative rib lines.

## Restore through an event envelope

Use `disturbanceEnvelope(seconds, { start, attackEnd, releaseStart, end })` to rise smoothly from zero, optionally hold, then return exactly to zero. Times are seconds and must satisfy `start < attackEnd <= releaseStart < end`. Multiply lens strength, twist angle or band/rib amplitude by that envelope. A continuous passage may keep a field active; a required reading interval starts after its complete restoration.

At a restored frame, sample the original layout at unchanged coordinates with the intended opacity. If another renderer takes over, check baseline, crop, scale and alpha before the switch. Render the same time after arbitrary seeks to check deterministic state.

## Direct the passage

Choose the subject, scale, density, focal position and camera for this brief. Code is useful when it shows a real configuration, transformation or state; arbitrary source-like strings do not establish product behavior. Keep literals and incidental words from supplied references out of reusable material.

For a montage, let each shot show one governing behavior clearly. A clean cut between two internally continuous passages is valid. Use palette-led-montage to direct the actual passage set; do not append a dissolve, glitch or particle explosion to every join. Repeated local optics can vary scale and field shape without prescribing a fixed sequence.

Judge originality by the new input, controlling relationship and sequence, not by a changed word, font, random seed or monochrome palette. Select only the operations that support the subject. Dense contact grids, sparse central code, black/white alternation and a particular ending are optional. Design a complete final action for the actual film.

## Acceptance

- Inspect the source layout, peak disturbance, field boundary, first restored frame and required reading interval at delivery size.
- For echoes, inspect a direction change and verify that history follows earlier poses while the current mark stays dominant.
- For optics, compare with the field disabled; displaced content must account for the visible material effect.
- For stripes, compare neighbors within one band and adjacent bands; reject framewise random jitter.
- Check narrow strokes, counters, accents, padding, negative space and compression flicker. Reduce unresolved detail before adding blur.
- Check repeated-time output and the actual encoded frames. Shader compilation and pixel checks do not replace complete playback.
- For reduced motion, keep a sparse resolved state or a short gentle coverage transition; omit rapid strip displacement and strong optical warping.
