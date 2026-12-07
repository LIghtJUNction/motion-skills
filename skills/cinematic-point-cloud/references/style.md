# Stage and geometry

## Coordinate system

Use a design canvas with height `H = 1080`. Convert every final size by `output_height / H`. Set the main geometric center near the canvas center, then move it only as far as required to protect text. Keep the silhouette within a safe rectangle inset by at least `0.07 × min(width, height)`.

Use object coordinates with positive `z` toward the viewer and positive `y` upward. For perspective projection, use `s = f / (f - z)`, `screen_x = cx + x*radius*s`, and `screen_y = cy - y*radius*s`, where `radius` converts object units into design pixels. Moderate perspective preserves the shape while still showing depth.

Keep a positive near-plane guard on the projection denominator. The bundled helper uses `f = 4.6` and `s = 4.6 / max(0.5, 4.6 - z)`. Constrain the geometry and camera so visible surfaces stay within a stable projection range throughout the shot.

## Density and hierarchy

Start with roughly 700–1800 prominent foreground points for a half-height hero form. The complete lattice may contain more samples, with the remaining points contributing quietly to interior and rear surfaces. Inspect the output at its actual display size: density depends on projected area and point diameter, not just point count. Prefer a clean silhouette and visible internal gaps.

Aim for three perceptual contrast bands: crisp foreground points, dimmer interior and rear points, and very quiet connecting edges. A smooth depth-to-brightness curve can produce these bands without visible thresholds. The bundled helper maps normalized depth through a power curve from about 0.04 to 1.0 brightness, retaining a quiet rear surface while emphasizing the foreground.

For optional triangulation, connect a small local neighborhood in object space. Limit the number and maximum length of edges. Clip or fade edges that would cut across an otherwise empty interior. Keep the topology stable during a shot unless its change is deliberately animated.

## Surface language

The default material is a field of precise points on a flat stage. A fine film grain layer may be added at low amplitude if banding appears, but it should disappear at normal viewing distance. Use soft shadows only for solid objects or interface panels.

Keep one dominant scale of geometry. A second smaller form may establish depth, provided it stays subordinate in area, motion, and contrast. Remove decorative particles that do not explain the main shape.

## Typography relationship

Place text in a low-motion region. Use a neutral sans-serif with measured spacing and restrained weight. At 1080 px canvas height, a short title can begin around 80–110 px; supporting text around 40–46 px. Fit to the available width and actual script, then verify on the exported frame.

Keep the title's visual center aligned with the hero's composition, not necessarily the mathematical center of its bounding box. A point cloud with a long tail may need optical compensation.

## Output treatment

Keep the stage neutral after encoding. Preview a compressed export, because low-contrast edges and near-black gradients can vanish or block up. Increase local edge contrast only where the form needs support; avoid brightening the entire stage.
