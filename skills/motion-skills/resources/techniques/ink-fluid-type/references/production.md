# Field construction and readability

## Inputs and coordinate contract

Use `glyph-outlines` after shaping the actual text with the intended font and language, or a `vector-motif` with its approved contour. The motif can be authored during production. Inspect the final shape before declaring the routing asset available.

Store target, density and flow in a declared two-dimensional coordinate system. Normalized coordinates are convenient; document whether aspect ratio has already been applied. Use seconds for time, coordinate units per second for velocity and nonnegative density in a declared range. Project the completed field into the camera view once.

Keep required negative space separate from exterior background. A counter inside a glyph can be a protected region even when decorative ink is allowed outside the glyph during arrival.

## Choose an implementation

| Path | Suitable use | Required continuity |
| --- | --- | --- |
| Authored contours | Short vector marks and controlled reveals | Stable contour IDs and deterministic time sampling |
| Particle or density advection | Ink trails, gathering and local disturbances | Stable particles or cached density; bounded source and sink behavior |
| Fluid simulation | Motion whose physical interactions matter | Fixed solver step, explicit boundaries and cached or reproducible state |

For an authored implementation, combine a smooth target coverage `M(x,y)` with a time-dependent density field `D(x,y,t)`. Set a deliberate gate for outside-target flow. During the settled reading state, constrain required strokes and protected gaps rather than relying on an uncontrolled simulation to happen to form correct lettering.

One possible compositing model is `alpha = 1 - exp(-k * max(D,0))`, where `k` controls visible absorption. This is a tunable illustration of ink density, not a measurement of a material. Clamp the output to [0,1] and use a consistent straight or premultiplied alpha pipeline.

For advection, use the declared velocity field and stable time step. A conceptual backtrace samples the previous density at `x - v(x,t) * dt`; practical implementations need appropriate filtering and boundary handling. Cache results before rendering at multiple frame rates. Do not advance a mutable simulation once per output frame and expect rate-independent behavior.

## Protect the reading state

Choose a contour tolerance from final pixel size. Watch narrow stroke separations, punctuation and internal counters before adding bloom or diffusion. Increase local contrast or reduce diffusion where a required detail collapses.

A stroke-order reveal requires a genuine stroke path. An outline is only a filled boundary; revealing it by arbitrary clipping should be described as a graphic reveal. Use a coverage transition when no valid drawing path is available.

Allow the mark to settle fully before introducing secondary motion that competes for attention. Tune the hold from word length, language and viewing size. An opening disturbance and closing dissipation need not be symmetrical.

## Art direction and handoff

Derive the flow from the product's action or communication idea. Local sources can suggest joining, branching or accumulation when those relationships matter. Keep decorative eddies outside essential reading regions. Avoid presenting a generic flow as factual evidence for a process.

Keep substrate texture stationary while density moves. A camera push should enlarge both the target and its substrate consistently. When another technique uses the mark as a transition anchor, share its final contour, position, scale and rotation.

## Review

Inspect settled output with the fluid layer disabled to identify outline problems, then with the target mask visible to identify coverage problems. Test the smallest delivery size and a light/dark background as appropriate to the scene.

For reduced motion, show a simple monotone coverage change or an immediate resolved mark with a short dissolve. Check a full playback for density flicker, abrupt resets, unreadable transients and a sufficiently long final reading state.
