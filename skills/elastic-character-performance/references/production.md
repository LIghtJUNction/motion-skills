# Acting, deformation and contact

## Intent before deformation

Write what the character notices, attempts or responds to. Design the silhouette and gaze around that intention before adding bounce. A useful acting pose should remain readable as a still image. Keep a small set of independently controlled expression channels so emotion does not depend on noise or constant motion.

Let the product supply the event: coordination, waiting, error recovery, a successful handoff or another inspected behavior. Personification is a visual metaphor. Preserve the difference between staged action and an observed product result.

## State and units

| State | Unit or space | Owner |
| --- | --- | --- |
| Rest shape | Declared local units | Character |
| Root position and velocity | World units and units per second | Locomotion |
| Stretch factors | Dimensionless positive scale | Deformation |
| Contact point or region | World or surface coordinates | Contact |
| Feature anchors | Character-local coordinates | Expression rig |
| Pose timeline | Seconds | Scene clock |
| Material and lighting | Renderer-defined, documented | Shading |

For a simple stylized body, use positive scales `sx`, `sy`, `sz`. A volume-preserving approximation constrains `sx * sy * sz = 1`. If compression is applied along the vertical axis, equal expansion on the other two axes can use `sx = sz = 1 / sqrt(sy)`. Choose a different rule when the character's design calls for it, and document that stylization.

Scale around the contact plane while grounded. Scaling around the center without compensating root position can drive the body through the floor. During free movement, choose a center and orientation appropriate to the action. Do not silently switch deformation pivots mid-event.

## Timing and recovery

Use distinct channels for trajectory, body deformation and expression. They share event timing but need not reach their maxima together. A compressed pose can precede release; a facial response can follow contact; a settled body can hold while the viewer reads a result.

A starting deformation amplitude of roughly 5–20% may keep an otherwise simple shape legible. Larger changes can suit a deliberately broad performance. Judge by identity, contact and meaning rather than a mandatory amplitude.

For damped recovery, read [time-sampled springs](closed-form-motion.md) and use the helper when a constant-target response fits the action. Supply the initial position and velocity, natural frequency in cycles per second, damping ratio and elapsed time from the shared event. Evaluate any frame independently; preserve position and velocity when changing targets. Measure both against the chosen settling tolerance before a final clamp. Resolve ground contact separately. Use a deterministic cached simulation when the interaction needs a more complex solver.

## Surface and features

Attach eyes, marks or interface features to the same deformed surface as the body. Use bounded feature deformation if literal stretching would destroy expression. Keep material roughness, transparency and lighting consistent through a pose unless the change itself communicates a supported event.

Build a readable opaque version first. Add translucency only when it helps the design. Check contact shadows, overlap, internal highlights and refraction at delivery size. A transparent body that loses its silhouette needs a lighting or material adjustment, not more glow.

## Groups and staging

Give each supporting subject a role and a persistent identity. Choose their relative positions from the action rather than automatically placing them in a lineup. Let reactions have purposeful order; random stagger is not a story.

Keep the focal contact visible. Use a wider composition when several subjects exchange an object or state; use a close view when a small expression matters. Camera motion must not compete with the gesture carrying the message.

At handoff, preserve position, orientation, velocity, deformation, contact and expression. If the next shot changes location, motivate the change with a cut or authored movement rather than resetting the character unnoticed.

## Checks and reduced motion

Inspect contacts and features on consecutive frames around release, impact and recovery. Check deformation extrema for self-intersection and proportion collapse. Observe the action without sound or text; if its meaning disappears, revise pose or staging.

For reduced motion, use held intention and outcome poses with small bounded transitions. Disable repetitive oscillation, wide travel and camera shake. Omit personification when it requires explanation longer than the behavior it is meant to clarify.
