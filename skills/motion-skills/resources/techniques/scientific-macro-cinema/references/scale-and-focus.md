# Scale and focus

## Calibrate the image before annotating it

Declare a physical unit only when the geometry has one. For a perspective camera, a segment parallel to the image plane at depth `z` projects approximately as:

```text
projectedPixels = focalLengthPixels * physicalLength / z
```

This relation assumes a pinhole camera, positive camera-space depth and a segment lying at effectively one depth. It does not calibrate a tilted segment, refracted path or lens-distorted image. For an orthographic view with vertical world span `H`, use `projectedPixels = imageHeightPixels * physicalLength / H` for an image-plane vertical segment.

Attach the scale bar to its calibrated reference plane or identify the depth to which it applies. Recalculate its pixel length when camera distance, focal length, crop or output size changes. Do not attach one global scale to an extreme depth range without explanation. If precise dimensions are unknown, use a qualitative enlargement label and retain the uncertainty in the delivery notes.

A cutaway and an inset use separate view transforms but share one model state. Draw an unambiguous locator from the host to the enlarged region. Make the cutaway boundary visually different from a physical tear or fracture.

## Keep the decisive surfaces in focus

Choose the focal target and required readable depth before selecting aperture or blur. An attractive shallow focus can hide whether two parts contact, pass behind one another or actually change state. Use a deeper focus, a second view or a diagram when that distinction matters.

Keep the camera on a restrained path during a consequential interaction. Use a stable surface feature or persistent component id as the attention anchor. Return to that feature after a cut; avoid swapping to a visually similar object without notice.

Surface noise belongs to the object. Use stable texture coordinates and a fixed seed so small details do not crawl from frame to frame. Distinguish geometry detail from shading detail: a normal-map bump cannot demonstrate a physical obstruction or a measured feature size.

## Preserve mechanism and evidence

Represent an interaction with explicit state and time. Track the participating ids and any constraint required by the explanation. If counts, distance, orientation or connectivity are meaningful, derive them from the model rather than a separate animation layer.

Do not substitute random Brownian-looking jitter for a transport model. If motion is illustrative, say so in the final shot or accompanying explanation. Do not label decorative colors as temperature, concentration, stress or biological state without a supplied mapping.

For slow or fast processes, declare the display-to-model-time function. Keep annotations, contacts and history trails on that map. Let a meaningful post-event state remain visible; the duration should follow the information density, not a fixed cinematic timing formula.

## Inspect concrete failures

| Failure | Repair |
| --- | --- |
| A zoom changes the apparent size but the bar is fixed | Recompute calibration for the same reference plane or remove quantitative scale. |
| A beautiful surface suggests unsupported precision | Simplify detail and state the model's evidence limits. |
| Blur hides contact or connectivity | Deepen focus, change the view, or add a synchronized inset. |
| Components silently appear or disappear | Maintain persistent ids and explicit creation/removal events. |
| A cutaway looks like damage | Use a declared section plane and separate view operations from physical state. |
| Every brief becomes floating cells | Rebuild the actual product structure, or choose another visual mechanism. |

The SVG study is qualitative. Its repeated units and scale slot explain framing and calibration placement; they are not measured objects, verified biology, fixed dimensions or a prescribed film sequence.
