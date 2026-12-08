# Grid and timing

## Keep coordinate spaces explicit

Store object positions in a logical world. Convert a point to the raster after camera subtraction:

```text
rasterX = round((worldX - cameraX * layerFactor) * pixelsPerWorldUnit)
rasterY = round((worldY - cameraY * layerFactor) * pixelsPerWorldUnit)
outputX = rasterX * integerScale
outputY = rasterY * integerScale
```

Use the same rounding rule for an object and its attachments. Put entities whose contact must remain fixed in the same transform group. Do not round the object and camera separately: opposing rounding errors can make a fixed relative position jitter. A background parallax factor is a stylistic depth approximation; do not use it as a physical distance measurement.

Choose canvas dimensions from the smallest important shape and output aspect ratio. A low base resolution is a design decision, not a compulsory historical console format. If the output is not an integer multiple, letterbox or crop deliberately instead of silently introducing fractional pixel widths. Keep the preview grid out of the finished film unless it communicates a real function.

## Separate pose ticks from output frames

Use `poseTick = floor((time - actionStart) * poseRate)` within the action interval. Resolve a pose from the event/state machine; clamp a non-looping action to its final state. Reserve modulo indexing for an intentional loop whose last-to-first pose is coherent. Preserve the actual event timestamp when pose quantization would otherwise move the causal order.

The export frame rate can exceed the pose rate. Suggested initial pose rates of 6–16 distinct poses per second are tunable; a held object state may need much longer and a fast mechanical action may need more. Do not apply this suggestion to captions or readouts that have their own readability needs.

Use sprite-space footprints to keep contact anchors stable across differently sized poses. Keep a moving subject on the pixel grid while retaining continuous model coordinates for collisions. Avoid smoothing only the camera while quantizing every sprite to a different grid.

## Make depth understandable

Use occlusion, layer motion and palette separation before adding outlines everywhere. Keep each moving object on a declared depth plane. Allow a deliberate plane change only at an identifiable event; animate or cut the handoff rather than making the object jump behind an unrelated layer.

Preserve readable text. Use a pixel font only when its glyphs survive the target size; otherwise composite an accessible vector text layer above the pixel scene. Declare that mixed-resolution treatment intentionally and keep its motion aligned to the same clock. Do not bake product screenshots into unreadable pixel art when they are the evidence.

## Inspect concrete failures

| Failure | Check and repair |
| --- | --- |
| Static edges shimmer during a pan | Quantize after the combined camera transform and inspect integer scaling. |
| A foot slides between poses | Align each pose to the same contact anchor. |
| The scene looks busy but the action is unclear | Remove secondary loops and strengthen the state silhouette. |
| A loop snaps at its seam | Compare final and initial poses, camera and background offsets. |
| Text needs pausing to decode | Increase hold/size or use an intentional vector overlay. |
| Different products yield the same game scene | Redesign the subject, action and world around the product's actual relationship. |

The supplied SVG uses a coarse grid, neutral geometric tokens and three layers to make alignment legible. These dimensions, colors and token shapes are illustrative assumptions; do not copy them into every production.
