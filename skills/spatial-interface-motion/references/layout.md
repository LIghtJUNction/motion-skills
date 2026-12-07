# Spatial layout

## Camera convention

Pick an axis convention and rotation order before composing the shot. For a perspective scene, apply local rotation, world translation, and camera projection in a consistent order. Keep projected geometry in front of the near plane.

For parallel tilted layers, an affine 2.5D transform is sufficient: rotate the local plane, compress its vertical axis by the cosine of its tilt, then translate it into the composition. The bundled `planeMatrix` helper follows this affine approach. Its roll and tilt angles are expressed in radians.

Sort translucent planes consistently by depth, or use a renderer with reliable depth handling. If two planes occupy nearly the same depth, separate them slightly rather than allowing flicker.

## Card field

For a curved layout, parameterize a card center by angle `a`, radius `r`, and vertical offset `y`:

`x = r*sin(a)`, `z = r*cos(a)`, `y = row_offset`

Orient each plane toward the center of curvature or toward the camera, depending on the desired surface. Choose one convention for a shot. Preserve a stable angular order.

Use roughly 12–28 planes for a sparse field, with content reduced to neutral slots at the periphery. Leave an opening around the focal region. Increase spacing before shrinking every card.

## Layer stack

Represent each plane with the same local outline and a different depth offset. Use 3–5 visible layers when the viewer needs to understand separation at a glance. Establish one dominant face and progressively quieter supporting layers.

At a design height of 1080 px, a world-space separation of about 130–215 px is a useful starting range before perspective projection. Inspect the projected gap: the final screen-space difference depends on tilt and camera distance.

Keep the face's fill dark enough to belong to the stage, but distinct enough to show its silhouette. Thin edges should clarify the plane, especially where it overlaps another plane.

## Content slots

Use consistent margins within every panel. Arrange a short title slot, a few line slots, and optional simple geometric controls. Do not fill all available space. In distant cards, replace small text with quiet rules or blocks to avoid unreadable shimmer.

During a strong tilt, use a separate screen-aligned title if text must remain readable. Attach labels to moving planes only when their relation to the plane matters.

## Light and shadow

Use a broad, quiet light response for solid panels. Keep highlights neutral, broad, and low contrast. A soft contact shadow can explain separation; avoid heavy drop shadows or neon outlines.

Keep the stage flat enough that the plane geometry supplies the depth. Optional blue accents should appear as a few small indicators or a brief local pulse.
