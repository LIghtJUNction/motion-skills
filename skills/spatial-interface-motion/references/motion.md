# Spatial movement

## Meaning before movement

Explain which product relationship or action each spatial move reveals before assigning a camera path. The techniques below are optional, not a sequence to repeat. Derive timing, framing and transitions from the chosen story. Keep a view still or flat when movement would hide the evidence, and reject random camera changes used only to make a familiar template look different.

## Continuous camera path

Evaluate the camera from absolute time. Interpolate position and target together so the shot preserves its intended focal point. Use quaternion interpolation or a consistent rotation order for larger orientation changes.

For a controlled travel-and-settle motion, start with cubic ease-out `1-(1-u)^3`. For a symmetric move, use quintic easing `6*u^5-15*u^4+10*u^3`. Clamp normalized time `u` to `[0,1]`.

## Curved-field travel

When a field traversal helps explain the content, move along a smooth path that preserves the chosen focal region. It need not be a central opening or a corridor tour. Keep nearby planes outside the required reading zone and use depth to determine apparent speed and scale.

A 0.70–1.20 s move and a 1.20–2.50 s hold are sample values for a short technical study. Determine actual durations from the route, information load and intended emphasis rather than repeating those values in every shot. Avoid unintended perspective acceleration near the destination.

If planes emerge from off-screen, prepare them beyond the frame boundary and move them into view. Fade only at the periphery when it helps hide a depth transition.

## Panel assembly

When assembly expresses a meaningful relationship, choose whether the shared transform or individual separation carries the information. A sample recipe resolves them in that order over 0.55–0.90 s, with 0.04–0.07 s of layer staggering. Reconsider order, overlap and timing for the actual action; keep the direction and destination understandable.

For layer `k`, compute `u_k = clamp((t-t0-k*delay)/duration,0,1)`. Interpolate its local normal offset using the chosen easing. Keep the final offset explicit and preserve depth order.

Add only a small amount of rotational settling. A large spring overshoot makes planes appear elastic; use it only when that material behavior is intended.

## Cuts and transitions

Use a plane's edge, a passing card, or a shared focal center to connect shots. The final visible direction of one shot should agree with the first visible direction of the next when continuity is desired.

Do not rotate text through an unreadable angle when a new sentence must be read. Schedule the message in a stable, readable interval; it can precede, accompany or follow movement when the composition supports it. Do not impose the same assembly-then-title formula on every shot.

## Validation

Inspect the nearest approach to the camera, the most oblique angle, the largest overlap, and the settled pose. Then watch the clip at normal speed. Correct clipping, depth popping, sudden scale changes, and unreadable holds before adding decoration.

Compare the narrative and camera progression with inspected examples, not only the final colors or card count. If a new product name is the main difference, return to the product relationship and redesign the affected shots. Record unavailable historical comparisons honestly; technical continuity checks do not certify originality.

## Repeated-unit assembly

Use repeated units only when they express meaningful membership, grouping or hierarchy. Define an explicit unit ID and local coordinates within the parent group, then transform the group through one shared basis. Keep an individual unit's rotation or local movement separate from the group's position, scale and layer separation.

Choose which dimensions the audience needs to understand. A row, plane or volume can disclose different relationships, but a unit-to-row-to-cube progression is not a required sequence. Derive membership and counts from supplied content; for an abstract study, label them as a compositional choice. Do not let decorative duplication imply measured throughput or capacity.

Give newly introduced units a deliberate birth state and destination. Preserve retained units' identities, depth order and shared spacing, and define how units leave or collapse. Check the first new member, the densest overlap, each dimensional handoff and the settled pose. Reframe only as needed to keep the relationship readable rather than hiding an uncontrolled increase in density. Use a simpler arrangement when the extra dimension adds no information.
