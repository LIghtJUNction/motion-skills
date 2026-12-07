# Spatial movement

## Continuous camera path

Evaluate the camera from absolute time. Interpolate position and target together so the shot preserves its intended focal point. Use quaternion interpolation or a consistent rotation order for larger orientation changes.

For a controlled travel-and-settle motion, start with cubic ease-out `1-(1-u)^3`. For a symmetric move, use quintic easing `6*u^5-15*u^4+10*u^3`. Clamp normalized time `u` to `[0,1]`.

## Curved-field travel

Move the camera along a smooth path through the field while preserving the central opening. Keep nearby planes outside the text reading zone. Let depth drive their apparent speed and scale.

Use 0.70–1.20 s for a short spatial move, followed by a 1.20–2.50 s hold. A longer route needs a longer move. Avoid large perspective acceleration within the last few frames.

If planes emerge from off-screen, prepare them beyond the frame boundary and move them into view. Fade only at the periphery when it helps hide a depth transition.

## Panel assembly

Animate the stack's shared transform first, then resolve individual separation. A suggested assembly lasts 0.55–0.90 s, with 0.04–0.07 s of layer staggering. Keep each layer's direction and destination predictable.

For layer `k`, compute `u_k = clamp((t-t0-k*delay)/duration,0,1)`. Interpolate its local normal offset using the chosen easing. Keep the final offset explicit and preserve depth order.

Add only a small amount of rotational settling. A large spring overshoot makes planes appear elastic; use it only when that material behavior is intended.

## Cuts and transitions

Use a plane's edge, a passing card, or a shared focal center to connect shots. The final visible direction of one shot should agree with the first visible direction of the next when continuity is desired.

Do not rotate text through an unreadable angle at the exact moment a new sentence appears. Complete the main spatial movement, then reveal or sharpen the essential text.

## Validation

Inspect the nearest approach to the camera, the most oblique angle, the largest overlap, and the settled pose. Then watch the clip at normal speed. Correct clipping, depth popping, sudden scale changes, and unreadable holds before adding decoration.
