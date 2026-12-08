# Feature registration and review

## Establish coordinates and identity

Record the source interval and exact frame or presentation timestamp basis. Give the subject and each feature persistent IDs within that continuous shot. Store anchors and masks in source pixels or a declared normalized source space. When a crop starts at (cx, cy) and scales by (sx, sy), the anchor moves to ((x-cx)*sx, (y-cy)*sy) before any layout transform. Apply the same transform chain to the source, region mask and leader endpoint.

A screen-space label may remain upright and readable while its source-space endpoint moves. Recompute the leader after label collision handling; moving the label must not change feature identity. A bounding box is not a substitute for a contour mask. For perspective or a deforming subject, use the model projection or a verified local track rather than assuming one affine transform fits every point.

## Resolve tracking uncertainty

Review acquisition, fast deformation, thin structures, partial occlusion, a cut and release using consecutive frames. Inspect the result with the overlay hidden at the same frame. Correct drift with manual keys or a better anchor. Hide a region when its attachment cannot be established; do not bridge a cut or an occlusion with an invented path.

Set an error tolerance from delivery size and feature size before reviewing. A small pixel offset may be harmless for a broad schematic region but misleading for a connector or narrow seam. Record failures and corrections against the exact source frames; a tracking confidence score alone is not visual verification.

## Preserve the evidence

An illustrative contour, replacement texture or color region is an annotation. It does not establish the subject's real material, measured state or internal structure. Show the unmodified feature when making an appearance claim and label reconstructions where ambiguity would matter.

A detail inset must reference the same declared source frame and a visible crop region. If retimed or held for reading, disclose that relationship rather than implying simultaneous movement. Establish the underlying subject, introduce only useful annotations and keep their entrance subordinate to reading the feature.

Use the project's tracking, masking and editing tools. A universal tracking helper would conceal footage-specific assumptions; preserve the coordinate, identity and review rules across implementations instead.
