# Design traces attached to the subject

Use design traces when a visible construction decision explains the finished form.
Choose a meaningful contour, interface, section, or measured relationship before drawing a line.
Keep material and silhouette readable; traces are temporary explanatory layers.

## Define the evidence and the anchors

Record the subject ID, feature ID, evidence status, and intended statement for each trace.
A verified design dimension, an authored model dimension, and an illustrative proportion are different claims.
Declare which kind the trace expresses before deciding how it looks.

Choose anchors on stable structure: an interface corner, section plane, seam, or center of rotation.
Do not use a changing screen-space bounding-box corner as though it were a physical feature.
Keep the existing subject transform as the single owner of motion.

| Trace | Anchor basis | What it can explain |
| --- | --- | --- |
| Surface contour | Mesh edge, surface curve, or verified tracked contour | The shape of a visible feature |
| Construction stroke | Authored geometric relation | A documented or explicitly illustrative design decision |
| Section line | Named plane and intersection | A declared cross-section, with removed material identified |
| Dimension | Two or more measured anchors and unit scale | The supported quantity, within stated precision |
| Detail inset | Source region and matching presentation time | A closer view of the same supported feature |

## Attach the line in the correct space

For a rigid 3D feature, retain its local point `p` and compute `c = P * V * M * [p, 1]`.
Here `M` is the subject transform, `V` the camera view, and `P` its projection.
Reject points outside the valid clip volume before dividing by `c.w`.
Convert the resulting normalized device coordinates with the renderer's viewport convention.
Apply the final output crop and aspect transform to both image and projected anchors.

For a deforming surface with stable topology, a barycentric anchor can use `p(t) = sum(b_i * v_i(t))`.
Keep `sum(b_i) = 1`; the vertex IDs and weights belong to the same feature throughout the shot.
If topology changes, reacquire or author a new correspondence instead of reusing invalid indices.

For 2D footage, track anchors in source pixels before applying crop or layout transforms.
A homography is appropriate only when its planar or camera-motion assumptions fit the feature.
Use separate tracks or a reconstructed surface when depth changes invalidate one planar mapping.
Review interpolation at fast motion, changing perspective, thin edges, and partial occlusion.

Screen-space labels may move for readability while their leader endpoints remain attached.
Record the coordinate space of labels, leaders, masks, and insets separately.
Reacquire tracks after a cut; visual similarity alone cannot establish object identity.

## Give sketch strokes structure

Build the explanatory path from the supported geometry before adding a drawn appearance.
Vary width, opacity, and small path offsets with a stable stroke seed.
Keep those variations fixed in the chosen coordinate space so the line does not boil between frames.
Use partial redraw only when it communicates a design step; avoid perpetual scribbling.

Allow a small number of exploratory strokes when they reveal a specific design alternative.
Keep them distinct from confirmed contours and from measured dimensions.
Never add a uniform wireframe or random scratch field merely to imply technical authority.

## Respect visibility and measurement

Depth-test surface traces against the subject when they are meant to sit on visible geometry.
Use a controlled surface offset or depth bias to avoid flicker, then inspect silhouettes for floating lines.
Hide occluded strokes, or declare a deliberate section or hidden-line convention before showing them.
An always-visible overlay must not imply that a concealed feature is directly observed.

Compute a model-space distance as `d = length(a - b) * unit_scale` when the model supports it.
Do not derive a physical dimension from projected pixel distance without a valid calibration.
Record the value's origin, units, precision, and whether the geometry represents the real product.
If evidence is missing, omit the number and use a qualitative construction line or marked illustration.

## Stage introduction and removal

First make the feature recognizable, then introduce only the traces needed for its explanation.
Hold the view while the reader connects the line to the surface or joint.
Choose camera movement that preserves the relationship rather than forcing labels to chase the subject.

Remove a trace when its claim is complete, its anchor becomes uncertain, or the next action needs the space.
Clear stale dimensions and leaders before changing subjects or introducing a different geometric state.
Return to an unannotated view so material, proportions, and finish receive their own reading time.
For reduced motion, use a settled view with the minimum static traces that preserve the explanation.

## Review the result

- Compare identical frames with traces visible and hidden; the overlay must not alter the supported form.
- Inspect acquisition, fastest movement, occlusion, cut, and release at consecutive frames.
- Check that each number has evidence and each leader still terminates on its declared feature.
- Check stroke shimmer, clipping, depth bias, collisions, and legibility at the smallest delivery size.
- Confirm that a different product would require new anchors and construction decisions.
- Report attachment checks, visual playback, and measurement validation separately.

These are implementation choices for an explanatory overlay, not proof of a manufacturing process.
