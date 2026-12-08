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
