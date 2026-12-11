# Give an interview a changing frame

Use this when the viewer follows several perspectives through their words. A debate can change the structure of the picture. A pause can change one line. If a face or a demonstration already carries the exchange, leave it visible and use ordinary captions.

## Cut the conversation first

Edit authorized takes by ear. Keep a turn ID, speaker, source interval, question answered, exact wording, and a time for each meaningful pause or interruption. Preserve qualifications and disagreements. Distinguish a genuine exchange from answers collected separately. Use speaker names or consistent labels when needed, including in a monochrome version. Keep the full caption track accurate even when the picture quotes a shorter passage.

Choose a place to read before choosing images. Shape the longest reply for the delivery width. Measure the union of actual ink bounds for the lines, accents and speaker labels. Include overhangs on both sides of the origin and any outline. In Canvas, use the loaded font and the same alignment and baseline as the final draw. The horizontal extent runs from `x - actualBoundingBoxLeft` to `x + actualBoundingBoxRight`. Advance width alone can miss a projecting stroke. Reserve it until the thought ends. Let several images pass under one steady phrase, or hold an image while several people answer. Reposition type only in a clear gap. If overlapping voices need two regions, give each a measured space or return to a simpler edit.

## Give the boundary a job

Pick a boundary the subject already has, such as a seam, shoreline or margin. Decide what the viewer sees on either side. Draw the image through a mask, then composite the reading layer above it. Change which side holds the image when the conversation changes scope. Keep an identifiable edge or registration point in place across the change. Test an unchanging frame alongside it.

| What changes in the conversation | An available move | What to keep |
| --- | --- | --- |
| Someone searches for a word | Let a contour try a few uneven poses and settle, or hold the empty space. | The length of the pause and the previous reading position. |
| A reply qualifies a claim | Carry an edge into the next image and expose the exception beside the original detail. | The condition and what it modifies. |
| Independent views accumulate | Give one common reference line new branches or adjacent regions. | Attribution and room for the current answer. Repeated clips must never inflate the number of people. |
| A speaker takes responsibility | Let an existing opening reveal the person, object or action that can answer the question. | Their first words, the shared feature and time to recognize the subject. |

Set the image cadence separately from the reading interval. Try a quick succession of related details under a single question, then hold one precise image through the answer. During a hesitation, compare two drawing rates at the same playback speed. Keep the slower one if the faster one suggests a different emotion.

Choose only moves supported by the edit. A contour can be drawn by hand to describe a pause. Call it a waveform only when it encodes measured samples with a declared scale. Avoid making an ordinary hesitation look like distress or treating the number of clips as a poll.

## Animate a margin independently

[turnWindow](../scripts/turn-window.mjs) returns clockwise polygon points in screen pixels. Close the path for a stroke or mask. Draw captions separately at their original coordinates. For a clean exterior image, combine the polygon with the canvas rectangle using an even-odd clip, then restore the context before drawing words.

```js
const turn = {
  bounds: { x: 70, y: 152, width: 220, height: 72 },
  padding: 24, depth: 8, edge: 'left',
  profiles: [[0, .5, -.2], [.3, -.75, .2], [0, 0, 0]],
  startFrame: 38, endFrame: 47, holdFrames: 3
};
const points = turnWindow(turn, frame, { reducedMotion: false });
```

Replace these example values with measured bounds and frame numbers from the chosen take. Frames start at zero and the end is exclusive. Each profile supplies interior offsets from −1 to 1 in clockwise order along one edge. Positive values move outward. Corners stay fixed. Poses repeat from the start of the turn. Outside the interval and in reduced motion the rectangle rests. Use a still pose for a pause that needs no illustration.

Keep `padding - depth` greater than half the stroke plus the required breathing room. Check the outward extent `padding + depth` against the screen, other windows and platform overlays. The helper protects the supplied box geometrically. It does not measure text, choose line breaks or check contrast.

## Test a different subject

For a repair oral history, let a split in a workbench widen only when the two accounts diverge. Keep the repair in view until a hand shows the missing step. For a conservation interview, keep a river line still through several answers and change the bank in view when the time period changes. A stationary map may carry the entire passage.

Play with voices alone to check the cut, then mute and follow the speakers by text. Scrub each change of ownership and the largest inward excursion. Check the smallest delivered version with complete captions on. Remove any graphic gesture that changes the perceived speaker, hides a qualifier or competes with the first word.
