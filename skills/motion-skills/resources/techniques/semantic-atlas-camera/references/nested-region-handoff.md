# Nested region handoff

Use a continuous change of scale when entering a region explains how a detail belongs to a larger structure. Require meaningful containment or an explicitly defined parent/child relationship. Decorative subdivisions supply no product hierarchy. Stop at the supported depth instead of inventing levels to prolong travel.

## Preserve containment and identity

Supply persistent node IDs, parent IDs, local bounds, the available detail representations and evidence for the relationships. Select the destination from the explanation. Retain an ancestor cue when losing the wider view would obscure where the detail belongs.

Use matrices acting on column vectors. Define each child in parent coordinates and compose:

`childToWorld = parentToWorld * childToParent`

Keep the child's geometry attached to that parent while one camera owns the view. An independent child zoom must not break containment. Apply the composed transform to attached annotations as well as visible geometry.

Reuse [camera and handoff](camera.md) for units, projection, destination fitting, logarithmic scale, focus state and readable holds. Distinguish entering a child from changing the representation of the same entity: the child receives its own ID; a more detailed representation retains the existing entity's ID.

## Align representations

Introduce finer detail when it becomes useful at the delivered size. Match its boundary and anchor to the outgoing representation before changing visibility. A crossfade may blend representations, but labels and selection must have one owner. The fade changes presentation, not the underlying data or product state.

Choose the focus path, containment structure and reading stops from the product. A recursive dive, central destination, polygon layout or return to the opening view is optional.

## Change coordinates without moving the image

Prefer one world coordinate system. If numerical range or scene organization requires a new basis, preserve projection. For a static two-dimensional frame with translation `a` and positive uniform scale `k`:

`world = a + k * local`

For camera center `c` and pixels-per-world-unit scale `s`, use:

`cLocal = (c - a) / k`
`sLocal = s * k`

Then `(world - c) * s = (local - cLocal) * sLocal`. Convert every retained point and annotation to the same basis, and keep presentation time unchanged.

This scalar formula covers static translation and uniform scale only. The bundled camera helper stores `{x, y, scale}`; it cannot represent an arbitrary rotated or nonuniform basis. Such frames require a renderer with full matrix projection. A moving parent also requires its time-dependent transform. For continuing travel, preserve the camera curve and transform velocity as appropriate; equal positions alone do not prevent a speed jump.

## Acceptance

Inspect adjacent frames at representation changes, coordinate changes, arrival and exit. Track named landmarks and verify unchanged projection across rebasing. Repair drifting boundaries or duplicated labels before adding blur. Preserve data-bearing detail when simplifying unreadable geometry.

Use settled parent and child views with an ancestor cue for reduced motion. Report still inspection, exported playback and any loop-seam verification separately.
