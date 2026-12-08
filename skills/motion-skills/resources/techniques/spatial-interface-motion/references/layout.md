# Spatial layout

## Relationships before layout

Derive the number and arrangement of planes from the current product's real objects and relationships. Verify what the scene claims to show. The card field and layer stack are optional technical studies, not mandatory formats for interface videos. If depth does not clarify the content, use a flat view or another representation instead. Do not preserve the sample composition and merely replace its labels.

## Camera convention

Pick an axis convention and rotation order before composing the shot. For a perspective scene, apply local rotation, world translation, and camera projection in a consistent order. Keep projected geometry in front of the near plane.

For parallel tilted layers, an affine 2.5D transform is sufficient: rotate the local plane, compress its vertical axis by the cosine of its tilt, then translate it into the composition. The bundled `planeMatrix` helper follows this affine approach. Its roll and tilt angles are expressed in radians.

Sort translucent planes consistently by depth, or use a renderer with reliable depth handling. If two planes occupy nearly the same depth, separate them slightly rather than allowing flicker.

## Card field

For a curved layout, parameterize a card center by angle `a`, radius `r`, and vertical offset `y`:

`x = r*sin(a)`, `z = r*cos(a)`, `y = row_offset`

Orient each plane toward the center of curvature or toward the camera, depending on the desired surface. Choose one convention for a shot. Preserve a stable angular order.

A sparse study might use 12–28 planes, but determine the actual count from relevant content and readable projected size. That range is not a requirement or the helper's default. Remove irrelevant planes instead of filling them with generic interface slots. Place the focal opening according to the chosen composition; increase spacing before shrinking essential content.

## Layer stack

When the product contains a meaningful stack, represent its planes in a shared coordinate system with deliberate depth offsets. Choose their count and outlines from that hierarchy, not a fixed three-panel demonstration. Simplify or sequence complex relationships when simultaneous layers would obscure them. Establish a clear focal hierarchy.

At a design height of 1080 px, a world-space separation of about 130–215 px is a useful starting range before perspective projection. Inspect the projected gap: the final screen-space difference depends on tilt and camera distance.

Choose fills from the brief's palette and keep each necessary silhouette distinct from its background. Edges should clarify overlap without becoming decorative borders. A dark stage is one possibility, not a requirement.

## Product content and reading space

Use consistent internal margins and only the content the message needs. The reference assets' title, line and control slots explain spacing; they are not instructions to fabricate a generic dashboard. Use verified interface content for a product demonstration and clearly identify any simplified schematic. In distant planes, simplify incidental detail to avoid shimmer, while keeping essential evidence close enough to read.

During a strong tilt, use a separate screen-aligned title if text must remain readable. Attach labels to moving planes only when their relation to the plane matters.

## Light and shadow

Use a broad, quiet light response for solid panels. Keep highlights neutral, broad, and low contrast. A soft contact shadow can explain separation; avoid heavy drop shadows or neon outlines.

Keep the background from obscuring the intended depth relationship. Choose any accent from the product's design and information hierarchy; the helper's blue indicators are technical sample colors, not a universal branding rule.

Before final rendering, hide names and logos and check whether the content relationships still communicate the intended product task. If only the labels distinguish it from an unrelated product, rebuild the arrangement and content.
