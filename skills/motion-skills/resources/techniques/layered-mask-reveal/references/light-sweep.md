# One sweep, different surfaces

Use a moving boundary when a second view of the same object changes what the viewer sees in the first. Compose a strong still first. Pick the detail worth discovering, then choose a path that reaches it. A quiet interval can be part of the design.

## Choose the cause and the discovery

- For a mechanical music disc, keep the punched pattern still. As a radial reader passes, show which teeth each hole would engage. Keep the tooth positions aligned with the tracks. A perforation that looked isolated can now be read as part of a chord. Check the actual mapping before claiming a specific note.
- For a weaving study, follow the shuttle across a band of finished cloth. Expose the over-under pattern inside that band. Tie both edges to the shuttle and the pattern to the cloth. A rotating sector would lose the connection to the tool.
- Prefer a static comparison when viewers must compare distant details simultaneously. Keep essential controls and captions clear throughout. A decorative pass over an unchanged image adds little when neither the reading nor the material changes.

Compare the still, the sweep with one uniform treatment and the version with local responses at the same crossing. Retain each response only if it helps distinguish the material, trace a relationship or strengthen the composition. Choose the framing, type, texture and path anew.

## Share the boundary

Build a single coverage field `G(x,y,t)` in the poster's coordinates. Transform each layer sample into that space before querying the field. A cropped inset must inherit the same edge where it meets the surrounding image. If the camera moves, unproject the screen point first. Keep the source of motion and its foreground occluder attached to the same pivot or path.

Assign a response to each surface. Use only those needed for the subject.

| Surface | Inside the sweep | Keep stable |
| --- | --- | --- |
| Continuous material | Reveal a second texture, such as grain following the weave | Texture coordinates, crop and outer contour |
| Printed or diagram layer | Map local tone to the area of ink in a cell, or to a calibrated glyph ramp | Cell origins, linework and the identity of any data |
| Display lettering | Sample the shaped word into dots or hatch marks | Wording, baseline, counters and line breaks |
| Protected detail | Keep the original mark and a quiet backing | Contrast, meaning and legibility |

Sample the same underlying texture for adjacent surfaces when they should feel connected. A continuous patch can become sparse marks at a material boundary while its large features still line up. Anchor cells to the receiving surface. Average the source over each cell, then clip the drawn marks against the moving boundary at output resolution. Sampling the gate only once per cell can cause whole rows to pop.

For each layer, prepare an ordinary view and an alternate view in register. Blend their premultiplied colors **and alpha** once using `G`, then apply the layer aperture once and composite in depth order. Follow [registered image treatments](structured-coverage.md). Restore the original samples wherever coverage returns to zero. Avoid redrawing a second intact word behind the dotted one. Composite protected detail last, including its backing if the background could wash it out.

## Time the passage

For a radial subject, build [rotatingSweep](../scripts/coverage.mjs) once per output frame. Use local units with equal scale on both axes. Size the sector from the detail it must expose and the interval available for inspection. For a straight band, subtract two ordered half-plane coverages with the same normal and feather.

```js
import { rotatingSweep, longestClearHold } from './scripts/coverage.mjs';

// Sample the affected reading region in poster coordinates.
function clearInterval(geometry, points, frameCount, cycles) {
  if (!points.length) throw new Error('Supply the reading region.');
  const peaks = Array.from({ length: frameCount }, (_, frame) => {
    const gate = rotatingSweep({ ...geometry, phase: cycles * frame / frameCount });
    let peak = 0;
    for (const [x, y] of points) peak = Math.max(peak, gate(x, y));
    return peak;
  });
  return longestClearHold(peaks);
}
```

Use positive integer frame and cycle counts for a seamless mask. Render frames zero through `frameCount - 1`. A pair of identical opposite sectors recurs after half a turn. A single sector needs a full turn. Different treatments on opposite ends need two single sectors with separate identities. Pick the export duration so the texture, moving subject and all responses also return with continuous motion. A repeated mask alone says nothing about the texture seam.

For first viewing, count the longest uninterrupted clear interval inside the edit. Use the full affected region of a line, including edge softness and surrounding contrast, at delivery scale. A few corner probes can miss a pass through the middle. Divide clear frames by the actual frame rate and compare with a timed read of the complete line. Use the [loop option](helper-api.md) separately for repeat viewing. If the interval is short, move the pivot farther from the line to reduce the angle it spans. Try a narrower sector or a single pass instead of an opposed pair. If the interval straddles the edit boundary, start the loop just after the line clears. Remeasure after each change. Protect the copy if those changes compromise the discovery.

For reduced motion, show a settled cutaway with intact text and stationary texture.

## Inspect the result

1. Freeze the texture and step the gate across a layer boundary. Look for offset edges, doubled marks or a moving grid. Freeze the gate and vary the texture to check that it stays inside the same region.
2. Inspect the widest crossing, the smallest counters and the first fully restored frame. Compare the latter with the original layout. Check the actual export for shimmer and missing strokes at the smallest intended size.
3. Step across the last-to-first join and compare it with adjacent steps, then watch repeated playback and time a first read. Record these reviews separately. A clear mask interval measures geometric clearance only.
