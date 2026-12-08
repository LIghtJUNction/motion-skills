# Algorithm design

Design a transformation whose important decisions depend on the source. The reusable part is the process of finding and implementing that relationship; the artistic graph can change on every commission.

## Compare directions

Explore at least three different mechanisms before the first full render. A useful comparison changes representation, the relation between moments or editorial structure. Changing only a color, font or noise seed leaves the mechanism unchanged.

| Direction to investigate | Possible source evidence | Possible implementation | Reason to reject it |
| --- | --- | --- | --- |
| Re-encode form as a material | Distinct silhouette, contours or stable light structure | Masked engraving, sampled marks, relief or region-dependent strokes | The defining feature vanishes or background clutter drives every mark |
| Make time spatially visible | Repeated passage, oscillation, deformation or evolution | Registered trails, bounded slit scan, selected delayed samples | Camera shake dominates or the temporal relation has no visual purpose |
| Recompose the source editorially | Useful details, repeated structures or contrasting moments | Selective crops, differently timed panels, scale handoffs or a deliberate montage | The panels repeat the same information or extra footage becomes an undeclared dependency |

Treat these as starting questions, not three built-in effects. Combine operations only after identifying the work's dominant idea. A single quiet crop can be more useful than a complex transform.

## Describe a custom graph

Record enough information for another maker to rerun the design. Use prose or a project-local JSON file with these concepts; names and additional fields may adapt to the project:

```json
{
  "intent": "An explicit visual proposition about this source",
  "observations": [{"range_seconds": [0, 1], "feature": "An inspected property"}],
  "source_contract": {"range_seconds": [0, 6], "identity_to_preserve": "A chosen feature"},
  "alternatives": [{"mechanism": "A different representation", "decision": "Why it was rejected"}],
  "operators": [{"input": "A declared source signal", "operation": "A locally implemented transformation", "units": "Explicit coordinate and time units", "visible_purpose": "The relationship made visible", "failure_condition": "An observable reason to rework"}],
  "temporal_policy": {"clock": "Output seconds with declared source mapping", "cuts": [], "history": "A bounded and resettable policy"},
  "render": {"entry": "recipe.py", "dependencies": [], "seed": 17},
  "review": {"encoded_frames": "pending", "normal_speed_playback": "pending", "sound": "not applicable"}
}
```

The example describes a record format, not a completed production plan. Replace every illustrative value with inspected facts and implemented choices. Do not add administrative fields that do not affect production or review.

Use explicit data dependencies. If a stroke follows a contour, state how the contour is obtained and how the stroke survives the next frame. If a tile shows the past, define its timestamp mapping and available history. If a title expands with an action, choose the event and its attachment rather than keyframing unrelated motion over the clip.

## Choose the implementation

Use the bundled streaming harness for a sequential, one-input RGB transformation. Its local recipe can use any declared Python library; the harness itself has no artistic preset. Use direct FFmpeg filters for operations they represent clearly, a shader for dense per-pixel work, Canvas/SVG for sparse graphic composition, a tracked 3D renderer for spatial scenes, or an offline process for a global temporal solution. Choose dependencies because the concept needs them.

Keep the renderer out of the art decision. Estimate memory from frame size and retained history; downsample analysis, stream frames, and cache only the necessary representation. A neural segmenter or depth estimator is optional. Inspect its actual output before relying on it and make downloads, model identity and fallback behavior explicit. Prefer a manual region or simpler signal when that gives a better result.

## Useful mathematical distinctions

For an image sequence `I(x,y,t)`, an operation may use appearance `I`, a spatial derivative, an estimated mask, a tracked feature or a mapping to another time. An adjacent-frame difference estimates change, not its direction. A brightness-derived relief is an artistic height field, not measured scene depth.

A temporal treatment may sample `I(x,y,t-d(x,y))`, where `d` is a chosen delay in seconds. Bound the delay, define the initial condition, and choose whether the sample is in screen or registered subject coordinates. A spatial treatment may map a stable source region into a new material. Preserve the relationship that makes the transformation legible even if the final image is highly abstract.

## Check adaptation

Substitute a contrasting source and repeat the observations before rendering. Keep an operator when the new evidence supports it; change the graph, region, temporal mapping, scale or composition when it does not. Explain that decision. The test asks whether the method responds to the input, not whether every production must use a novel mathematical operation.

Render a simpler alternative at the same time and framing. Compare what the extra operation contributes. Remove it when it creates busy texture without strengthening form, rhythm or meaning.
