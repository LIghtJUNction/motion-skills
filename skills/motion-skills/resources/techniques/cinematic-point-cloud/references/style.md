# Stage and geometry

## Design before parameters

Use these notes after deciding why points express the current product or visual brief. Derive the subject, composition, palette and material from that decision. The bundled dark, centered study and the numerical ranges below illustrate implementation principles; they are not a style that every product must inherit. Do not create a finished design by replacing its labels or standard shapes.

## Coordinate system

For the bundled helper, use a design canvas with height `H = 1080` and convert final sizes by `output_height / H`. Choose the geometric center and framing from the product composition rather than automatically centering a hero. Keep essential content inside a safe rectangle; the sample's inset of `0.07 × min(width, height)` is a starting check, to be adjusted for the destination's actual safe areas.

Use object coordinates with positive `z` toward the viewer and positive `y` upward. For perspective projection, use `s = f / (f - z)`, `screen_x = cx + x*radius*s`, and `screen_y = cy - y*radius*s`, where `radius` converts object units into design pixels. Moderate perspective preserves the shape while still showing depth.

Keep a positive near-plane guard on the projection denominator. The bundled helper uses `f = 4.6` and `s = 4.6 / max(0.5, 4.6 - z)`. Constrain the geometry and camera so visible surfaces stay within a stable projection range throughout the shot.

## Density and hierarchy

For a half-height technical study, 700–1800 prominent foreground points is an illustrative range, with other samples contributing to interior and rear surfaces. Choose density from the actual geometry and information being shown, not that count. Inspect at the destination size: density depends on projected area and point diameter. Preserve the gaps and silhouette needed to understand the subject.

Aim for three perceptual contrast bands: crisp foreground points, dimmer interior and rear points, and very quiet connecting edges. A smooth depth-to-brightness curve can produce these bands without visible thresholds. The bundled helper maps normalized depth through a power curve from about 0.04 to 1.0 brightness, retaining a quiet rear surface while emphasizing the foreground.

For optional triangulation, connect a small local neighborhood in object space. Limit the number and maximum length of edges. Clip or fade edges that would cut across an otherwise empty interior. Keep the topology stable during a shot unless its change is deliberately animated.

## Surface language

The bundled study uses precise points on a flat stage. Choose the actual material and background for the brief; do not infer a required dark palette from the sample. A fine film grain layer may help banding, but it should disappear at normal viewing distance. Use shadows only where they explain a solid surface or spatial relationship.

Establish a clear focal hierarchy among the forms the product story needs. Choose their relative scales from those relationships, not a mandatory single-hero layout. Remove decorative particles that do not explain the subject or serve the stated visual objective.

## Typography relationship

Protect text with sufficient contrast and a suitable motion level. Choose the font, weight and placement for the brand, language and message. The sample's neutral sans-serif title of 80–110 px and supporting text of 40–46 px at 1080 px height illustrate one hierarchy only. Fit the actual text to its role and width, then verify the exported frame.

Keep the title's visual center aligned with the hero's composition, not necessarily the mathematical center of its bounding box. A point cloud with a long tail may need optical compensation.

## Output treatment

Preserve the chosen stage and material after encoding. Preview a compressed export, because low-contrast edges and near-black gradients can vanish or block up. Adjust local contrast where the subject needs support rather than imposing the sample's colors on the whole composition.

## Raster texture and bounded breakup

Keep image-space texture separate from geometric point identity. A visible dot pattern may be a finishing treatment rather than sampled geometry. If a raster or halftone finish supports the brief, choose its cell size at the final delivery scale and declare whether the pattern is anchored to the object or the screen. Keep that origin stable through motion; avoid per-frame random resampling and inspect for crawling edges or moire after encoding.

Preserve enough value structure for the form to remain legible. Tune texture strength separately from silhouette, projection and lighting. Keep text outside the material pass, or provide an unmodified reading layer. Do not apply the same dark stage, centered form or two-color lighting to unrelated subjects.

Use breakup or displacement only as a bounded, meaningful event. Record its affected region, onset, maximum displacement and explicit return to the unmodified geometry. Use stable seeds and one presentation clock so direct-seek renders reproduce the same state. Inspect the last clean frame, peak breakup and first fully restored frame. Omit the event when it hides a feature or suggests unverified physical damage, signal loss or performance behavior. A reduced-motion version can retain the raster material and a steady contour.

### Row-band variant

For a scanline or row-band finish, assign stable band IDs and sample the intended surface in a declared object- or screen-space grid. Keep the grid origin fixed during a shot. Treat short line length, spacing, color and visibility as rendering attributes of the sampled form, rather than regenerating unrelated geometry every frame.

A temporary row displacement should use one declared event envelope and bounded offsets per stable band. Return the offsets to zero, or to another explicitly intended settled geometry, at the handoff. Keep masks, material sampling and affected geometry in compatible coordinates so displaced fragments do not reveal unintended content outside their bounds. Place essential captions and controls outside the disturbed material pass unless the story specifically changes them.

Inspect the undisturbed silhouette, maximum band offset and exact settled endpoint. Preserve enough line density to read the form at delivery size; remove the disturbance when it makes the explanation harder. An illustrated scanline texture does not establish a physical scan, calibrated field or signal measurement.
