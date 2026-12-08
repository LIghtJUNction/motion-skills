# World and camera continuity

## One persistent world

Declare units and axes. Evaluate neighboring terrain chunks with the same world-coordinate inputs to h(x,z). Shared edge samples and normals must agree. Base procedural object IDs on world cells so a return visit preserves detail.

A floating origin is optional. If used, subtract its offset from scene transforms, camera and local anchors together. Keep authoritative world coordinates for generation. Origin changes must not reset a simulation or shift the image.

## Camera parameterization

Let P(s) be a route indexed by distance. Choose distance s(t) from the pacing plan, then evaluate P(s(t)). A spline's raw parameter usually is not distance; use an arc-length lookup when constant speed matters.

Set a look target independently: a forward path point or a persistent landmark. Blend orientation continuously between target regimes. Keep a stable up direction except for deliberate roll.

Check continuous clearance after smoothing. Valid waypoints alone do not keep the smoothed path outside obstacles.

## Visible speed

Inspect world speed and screen displacement. Raising the camera or increasing near clearance can reduce foreground rush more effectively than changing easing.

For an explanatory study, zero roll and 0.8–2 seconds of landmark emphasis are optional starting points. Adapt to actual content; these are not measured comfort thresholds. Keep sound decisions provisional until an audio track exists.

Place acceleration around changes in scene purpose. Avoid compulsory speed ramps on every beat.

## Image continuity

Use stable detail selection, deterministic terrain and coherent shadows. Transition detail levels without focal-area popping. Fog can establish depth; it must not conceal missing geography or an unsupported scale claim.

Freeze the camera to find flicker, then move only the camera to find swimming textures. Inspect the lowest clearance and tightest turn at delivery speed. Retain the same world in reduced motion, using settled viewpoints that preserve the explanation.
