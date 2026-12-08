# Tethered material layers

Use this treatment when a product's silhouette and material construction can remain recognizable while selected surfaces separate. A tether is a thin curve with one endpoint attached to each surface. The visible relationship is attachment across an opening; an authored tether carries no claim about the object's actual internal structure.

## Choose the mechanism

| Existing method | Ownership in a layered material study |
| --- | --- |
| Fiber Macro Worlds | Strand identity, density, attachment and local material scale |
| Parametric Curve Anatomy | Shared contour samples and layer transforms when exposing construction helps |
| Scientific Macro Cinema | Optical appearance, focus and detail scale when a realistic close view is requested |
| Material Event Cinema | Preparation and closure only when an evolving material event carries the story |
| Mechanical Assembly Choreography | Verified part interfaces when the film must explain real assembly |

Compare a local seam opening, a contour peeling into connected bands, and a bounded separation of paired surfaces. Choose the relationship that exposes this subject's distinguishing features. Keep the model's original thickness and openings readable; a slab stack with duplicated logos usually erases those features.

Omit tethers when they suggest unsupported wiring or fabrication, when a rigid fit needs precise measurement, or when the product's meaningful action is a screen interaction. A conventional intact close view can be the stronger choice.

## Bind the curves

Store each strand's stable ID, two surface IDs, local anchor coordinates, local bow direction, radius and phase. Sample the anchor coordinates once. For frame time `t`, evaluate the two current surface transforms to obtain `A(t)` and `B(t)` in one coordinate system. Apply the same transforms to the visible surfaces and their attachment points.

Choose corresponding anchors from continuous surface patches. Preserve boundaries, holes, seams and ordering. A nearest-neighbor search repeated every frame can swap endpoints; a new random population can boil. Place anchors on actual modeled surfaces and mask out empty regions.

For normalized curve parameter `u`, an authored curve can use:

```text
P(u,t) = (1-u) A(t) + u B(t)
       + 4u(1-u) bow(t)
       + 16u²(1-u)² ripple(t) sin(phase + 2π(f t + u))
```

All vectors use the same world length unit. The endpoints remain attached because the two offsets vanish there. Carry bow and ripple directions with the surface frame. Scale their magnitude down as the gap closes, and omit fully collapsed curves; do not leave a loose halo around the assembled object. Use restrained variation across stable strand IDs.

The zero-dependency [tether sampler](../scripts/tether_curves.py) implements this relation. It consumes already transformed anchors and directions; it does not simulate elasticity, resolve intersections or choose correspondence.

```python
from tether_curves import tether_points

points = tether_points(
    (0, 0, 0), (0, 0, 0.08),
    bow=(0.012, 0, 0), ripple=(0, 0.003, 0),
    phase=0.7, seconds=1.25, frequency_hz=0.25, segments=24,
)
```

Read each returned polyline into the renderer's curve geometry. Use the same strand ID, anchor pair and phase on every frame. Re-evaluate the current anchor transforms before sampling. Keep detail ownership in this one model when camera or appearance skills join the scene.

## Resolve three visible scales

Resolve the intact silhouette first, solid layers second and fine tethers third. Reserve recognizable holes, contact areas, lips or junctions as visual anchors. Some surfaces should remain opaque; uniform transparency washes away material contrast.

As a starting study, separate a selected patch by roughly 2–8% of the object's longest dimension, then reduce the gap until the silhouette stays coherent. Choose the density from the represented patch, not a fixed strand count. A compact patch may need hundreds of fine curves; a larger spacing may communicate discrete connections better. These are design ranges, not measured physical properties.

At the final close-view scale, test strand diameters around 0.7–1.5 delivered pixels. A wide view may merge several strands into a faint surface, while the detail view resolves individual curves. Supersample or filter fine geometry if it shimmers. Inspect the encoded frames: raising strand count alone can produce moire or an opaque curtain.

## Light and photograph the material

For a pale studio direction, use a seamless light neutral field and dark material with broad softbox reflections. Keep the reflection environment distinct from the visible background so a bright field does not illuminate every black face equally. Use a dark flag to retain depth and a narrow secondary reflection to reveal selected edges.

Choose roughness separately for polymer, metal and thin filaments. Preserve broad highlight gradients and deep shadows without clipping every dark feature into one mass. Add physical bevels before increasing bloom. Keep small surface variation fixed in object coordinates.

Use a compressed perspective when the close view needs a product-photography character. A full-frame-equivalent focal length around 75–110 mm is one starting range; choose distance and sensor fit from the actual framing. Set focus on a particular join, edge or opening. Keep enough depth sharp to see both sides of the connection. Shallow focus should guide attention, with one readable focal relationship.

## Edit scale with purpose

Let hard cuts change scale or viewpoint when the brief requests an editorial material study. Keep motion within dense shots limited enough to inspect the attachment. Alternate recognizable identity and meaningful detail according to this subject. A sparse final view can restore the complete form, but no shot count, duration, cut sequence or closing pose is a default.

Separate style grammar from content. Reusing restrained movement, material contrast and scale cuts can honor an explicit style request; the geometry, selected details and event must come from the current product. Avoid turning this relationship into an obligatory dark stage, permanent turntable, floating labels or unrelated particle display.

For reduced motion, hold a small set of intact, separated and detailed states with a fixed camera. Preserve correspondence between states and reduce flutter before removing the meaningful opening.

## Inspect the result

- Inspect the intact model without tethers or depth of field. Its distinguishing outline and proportions must remain legible.
- Follow several individual strands at the first opening, greatest gap and closure. Both endpoints stay on their declared surfaces.
- Inspect cutout boundaries, concave corners and crossing curves. Remove false bridges through empty holes and intersections with solid parts.
- Compare a wide view and a close view at delivery size. The close view must reveal connection or material structure beyond simple enlargement.
- Watch an encoded passage at normal speed and review boundary frames. Check moire, flicker, detached endpoints, focus pumping and accidental motion jumps.
- Make a separate aesthetic decision on silhouette, material contrast, useful negative space and edit rhythm. Record the reviewer and evidence. Passing numeric or render checks does not supply human taste approval.

Use the [neutral layer study](../assets/templates/tethered-shells.svg) to inspect the three scales. Rebuild the actual subject and composition for the brief.
