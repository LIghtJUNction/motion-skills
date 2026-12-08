# Stable aperture and moving backing

Let the foreground define an opening in subject coordinates. Place the content and an opaque closed-state backing behind it. Move the gate through that opening without stretching its contour. The gate's orientation and travel follow the relationship being explained; no direction is a default.

A stencil or vector clip works for a crisp opening. An alpha matte supports fractional coverage. A physical aperture can use an independently moving backing surface. These are alternative construction methods, not claims about a source creator's tools.

For each subject point, evaluate aperture coverage A and open-gate coverage G. The underlayer alpha is content alpha times A times G. Composite closed-state backing where content has not been exposed, and composite the foreground around the aperture. Decide explicitly whether content transparency should show backing or a deeper layer.

Keep foreground and opening in one transform hierarchy. Sample a screen point through the inverse transform before evaluating local coverage. This prevents a screen-space wipe from drifting away during camera movement. For a world-attached interior, use a separate declared content transform; the aperture still belongs to the foreground.

Inspect the same partially exposed detail with two camera poses. Then hold the camera and change the gate alone. These checks distinguish coordinate drift from an intentional change in visibility. Inspect the thinnest opening over light and dark backing to catch alpha halos and unintended gaps.
