# Camera and handoff

## Coordinate convention

Use one world-space unit system for entity bounds and one pixel-space viewport. Store the camera as `{x, y, scale, focusId}`: `x` and `y` are the world point at the viewport center; `scale` is pixels per world unit. A point projects as:

```text
screenX = viewport.x + viewport.width / 2 + (worldX - camera.x) * camera.scale
screenY = viewport.y + viewport.height / 2 + (worldY - camera.y) * camera.scale
```

For a cropped delivery, pass the safe visible rectangle as the viewport. Do not shrink all labels indiscriminately to squeeze a desktop map into a portrait frame. Reframe and simplify the route while retaining the semantic relationships.

## Choose each move

Compute the destination from the target's bounding box and a reading margin. Leave partial neighbors visible only when they help orientation. Dim context enough to distinguish focus, while retaining the landmarks that make the route legible.

Use a single transform for all world objects. Screen-fixed captions may stay outside that transform, but update their association to the correct focus. If the renderer uses separate clipped scenes, match the world position, scale, and focal object at both endpoints; check the transition at intermediate frames for overlaps and duplicated labels.

Interpolate position with a smooth curve that stops at each endpoint. Interpolate scale logarithmically so equal portions of the animation represent equal magnification ratios. Avoid overshoot for diagrams whose labels must be read. A more expressive camera is a deliberate product choice, not a default.

## Shared time and handoff

Sample every effect with the same absolute `time` in seconds. Subtract the declared start time only inside the effect. Never increment internal state according to render frames; skipped frames and offline rendering must yield the same result.

At a handoff, record:

| Field | Meaning |
| --- | --- |
| `at` | Global handoff time in seconds. |
| `focusId` | Stable semantic identity of the object being shown. |
| `camera` | World center and pixels per world unit. |
| `viewport` | Visible safe rectangle in output pixels. |
| `focalPoint` | World-space point retained across skills. |
| `state` | Readable baseline, resolved result, or explicitly declared in-progress state. |
| `owner` | The only skill allowed to move the global camera in this interval. |

Require settled entry and exit by default. If continuous movement is intentional, pass both position and velocity; do not fake continuity with unrelated easing curves. The bundled helper covers settled transitions, not velocity matching.

## Helper API

Import from `../scripts/atlas-camera.mjs`. All functions are pure and have no package dependencies. Coordinates can be pixels or arbitrary world units, but every world value in a call must use the same unit. Time values are seconds.

| Function | Contract |
| --- | --- |
| `fitBounds(bounds, viewport, options = {})` | `bounds` has `{x,y,width,height}` in world units; `viewport` has `{x=0,y=0,width,height}` in pixels. Options are fractional `padding` in `[0,0.5)`, positive `maxScale`, and `focusId`. Returns a centered camera. Padding applies to each viewport dimension. |
| `cameraAt(time, {start,duration,from,to,reducedMotion=false})` | Returns `{x,y,scale,focusId,targetFocusId,progress,settled}`. Duration may be zero. Uses quintic easing and logarithmic scale. Retains the old `focusId` during travel and commits the new one at arrival; `targetFocusId` identifies the destination throughout. Reduced motion changes directly to the destination at `start`. |
| `projectPoint(point, camera, viewport)` | Projects `{x,y}` from world coordinates to `{x,y}` in viewport pixels. |

Inputs with non-finite coordinates, nonpositive dimensions/scales, or negative duration throw descriptive errors. The helpers choose no layout, feature count, color, route, or content.

```js
const destination = fitBounds(productNode.bounds, safeViewport, {
  padding: 0.1,
  focusId: productNode.id,
});
const camera = cameraAt(globalTime, {
  start: shot.travelStart,
  duration: shot.travelDuration,
  from: previousCamera,
  to: destination,
});
const screenAnchor = projectPoint(productNode.anchor, camera, safeViewport);
```

## Check the actual export

Inspect a frame before travel, the fastest intermediate section, the arrival, and the end of the reading hold. Verify that relationships survive reframing and that small labels have not become illegible. Compare the initial projection of the next scene with the final projection of this one. For reduced motion, confirm that the evidence order and selected focus remain intact.

## Perspective scenes

Use perspective when depth, containment or adjacency explains a relationship. Preserve the map's entity IDs and world positions; choose the scene and route from the product rather than a required tour or overview sequence.

The bundled helpers implement a two-dimensional center/scale camera. A perspective renderer needs its native projection operations. Declare world units, camera position and orientation, projection type, field of view or focal length, aspect ratio, and near/far planes. Give one owner control of these values. The planar helper's scale is not a lens setting.

Choose the focal identity and world anchor before moving the camera. Keep orientation continuous and state the roll policy. Check nearby geometry, section faces and occluders for unintended intersections, clipping and loss of the focal feature. Screen-fixed labels retain a safe viewport and an explicit association with that feature.

At handoff, pass the full camera/projection state, shared time, viewport, focal identity, retained world anchor and settled or continuing state. Continuous travel also needs position and orientation rates, or a shared path evaluator; matching endpoint positions alone does not establish continuity.

Inspect the nearest geometry, strongest perspective change, arrival and exit in the exported crop. Hold the view while local evidence needs attention. For reduced motion, switch between settled views while preserving spatial relationships and evidence order.
