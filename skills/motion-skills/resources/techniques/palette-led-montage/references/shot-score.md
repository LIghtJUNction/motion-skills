# Shot score and color continuity

Use a short production table to make editorial choices explicit. The score belongs to the product project; keep its source files and identifying content out of the reusable package.

## Read the neutral study

Use the study's title slot for the product relationship and its subtitle for the view's role and evidence status. The three swatch item slots illustrate background, principal surface and accent; their captions record color origin, and the caption below the divider records the update boundary. The lower item identifies the focal object; the connector caption records the retained handoff anchor. These meanings describe the diagram only: choose the actual role count, view layout and wording from the product.

## Record one row per editorial state

| Field | Meaning |
| --- | --- |
| `id`, `start`, `end` | Unique shot/state ID and absolute presentation seconds; declare overlaps deliberately |
| `question`, `relationship` | What the viewer should notice and why these views belong together |
| `views` | Source IDs, source in/out points, playback rate, evidence class and each view's role |
| `timestamp_basis` | Exact PTS, exact decoded frame index, or estimated time; never relabel one as another |
| `focal_ids`, `anchors` | Identified subjects and normalized screen positions; state when identity changes |
| `layout`, `crops` | Normalized viewport rectangles and source-pixel crop rectangles |
| `palette` | Role-to-color map with sampled/brand/art-directed origin and its declared update frame |
| `annotations` | Screen-space copy, optional swatches, safe area and fully readable interval |
| `entry`, `exit` | Media, crop, palette and label state on either side of the handoff |

A pair of context and detail views is one possible relationship, not a required pattern. Other useful relationships depend on the product: one material in use and at rest, related forms across a collection, or a deliberate difference in surface treatment. Establish the relation from the assets. Similar color alone does not prove common location, time, object identity or manufacture.

## Keep source and presentation time separate

For a view with a known source timeline, map presentation seconds `p` to source seconds with:

`sourceTime = sourceIn + (p - shotStart) * rate`

Use `rate = 1` for unchanged playback. Keep trim points and a declared stop policy. Check that the source interval covers the complete shot before deciding to hold, loop or extend it. Choose a new source range rather than accidentally repeating the last frame.

Independent montage views may have different source maps. Do not call them synchronized evidence merely because they share a screen. If timing, speed or comparative performance is the claim, establish the relevant conditions and common evidence clock outside this technique.

When only exact frame indices are available, record those indices as the boundary evidence. An average-frame-rate estimate can help plan approximate durations; it cannot recover missing presentation timestamps. Do not use an overview thumbnail's requested time as its actual decoded PTS.

## Keep the layout stable and the crop meaningful

Express a viewport as normalized `(u, v, w, h)` with origin at the canvas's upper left. Its screen rectangle is `(W*u, H*v, W*w, H*h)`. Express source crops in decoded-source pixels and use one crop-to-viewport transform for the image and any annotation attached to its subject.

Keep global captions and palette roles in screen space. Reposition them only when the edit needs a new hierarchy. Recompose for narrow outputs rather than shrinking several important views until they become thumbnails. Use a single view when the relationship can be understood sequentially.

At a match cut, preserve only the intended anchor: color role, focal position, scale, direction or actual object ID. Do not preserve all of them by default. If continuity would misrepresent the media, use a clear cut and allow reorientation.

## Choose and update a palette

Inspect representative regions over the usable source range. A highlight that appears for one frame is a poor basis for an entire chapter unless the highlight itself is the story. Record a sampled region/time when making a sampling claim; mark manual color choice as art direction.

Use color roles to maintain hierarchy across changing imagery. Keep the neutral field quiet enough for the subject, avoid competing high-saturation accents, and preserve enough text contrast through the whole range. These are editorial choices, not universal color values or extraction algorithms.

Treat chapter state as one transaction: source selection, crop, palette values and relevant labels take effect at the specified boundary. If a palette remains across several shots, state that continuity explicitly. If colors fade independently, ensure the interim colors are not presented as observed samples.

## Inspect the failure that matters

| Failure | Targeted inspection |
| --- | --- |
| Unrelated attractive media fills time | Describe each shot's product-specific contribution without mentioning its palette |
| A crop loses the subject during source motion | Inspect start, busiest motion, end and delivery crop |
| Swatches imply measurement | Check origin labels and remove numerical/scientific claims without supporting data |
| Palette or labels lag a coordinated cut | Inspect consecutive frames around that exact boundary |
| A smooth transition implies false continuity | Check whether object/time/location identity is actually supported |
| Different source rates appear to prove a result | Check source maps and move comparative claims to an evidence-based treatment |
| The ending repeats, flashes or truncates a caption | Inspect the last source frames and the last fully readable state |

Play the finished montage at its delivery size. Inspect audio only if an audio track exists and has been heard. A contact sheet supports layout and boundary analysis; it does not establish playback smoothness or sound synchronization.

## Separate a region boundary from the media inside it

For a collage or multiple fixed editorial windows, give each region an ID and record three independent choices: its layout transform, its clipping mask in region-local coordinates, and the crop-to-region transform of its media. A content pan changes the third choice. It should not drag the intended window boundary or global captions along with it. Move or resize the mask only when a reveal or layout change is part of the explanation.

Choose the number, shape and area of regions from their editorial roles. Preserve a readable hierarchy and omit decorative windows that add no relationship. This method does not require a dense collage, a distressed surface, moving text fragments or a repeating layout.

Check media coverage over the full internal motion range. A bounded pan needs sufficient source pixels; a wrap or repeat is an explicit editorial treatment whose seam must be inspected. Keep subject-attached annotations in the same source-to-region transform and global captions in screen space. Record a separate source-time map for independently moving media so that a shared arrangement does not imply simultaneous evidence.

Inspect the region edge, overlapping regions, largest internal displacement and final delivery crop. Check mask edges independently from interior texture motion. If the intended effect changes coverage, assign that reveal its own state and timing rather than hiding it inside a crop animation.
