# Lyric posters · 歌词海报

Start with a sung verb. Sketch it in heavy type beside a silhouette that can perform it. Give the type and the silhouette different lightness values. Save a spot color for the instant the meaning changes. Try the treatment where lyrics carry the story. Give a quiet performance room to play without it.

For a song about mending, let a stitch pull the two sides of a torn word together. At the next refrain the same seam takes the weight of a sail. Keep the stitch still long enough to see the cloth pull taut. If the lyric could be replaced by any other word, choose a more specific action.

## Through a letter

A counter is the enclosed space inside a glyph. In a song about coming home, a lit window could appear inside a letter. Keep the window fixed as the strokes move past the viewer. A still close view can finish the line. Save big changes of scale for gaps in reading.

1. Locate the accent and the pause in the selected take. Settle the word, reserve time to read it, then mark the first and last instants of the push. Use a straight cut if there is no gap.
2. Shape the final type at delivery size. Pick a circle fully inside a clear counter, allowing for outlines and shadows. Measure its center and radius in frame pixels. A glyph bounding box includes ink and will overestimate the opening.
3. Draw the incoming scene first. Draw the outgoing poster with a transparent opening above it. Transform only the outgoing layer. Keep translations and accessibility captions in screen space.

```js
import { counterPush } from '../scripts/type-motion.mjs';

// Example for a 1280 × 720 frame. Replace the geometry and times.
function draw(ctx, seconds, reducedMotion, drawRoom, drawPoster) {
  drawRoom(ctx, seconds);
  const p = counterPush(seconds, {
    width: 1280, height: 720, x: 830, y: 270, radius: 72,
    start: 2.4, end: 3.1, reducedMotion,
  });
  if (!p.visible) return;
  ctx.save();
  ctx.transform(p.scale, 0, 0, p.scale, p.dx, p.dy);
  drawPoster(ctx);
  ctx.restore();
}
```

[counterPush](../scripts/type-motion.mjs) takes absolute seconds. The poster stays at its original size through `start`. The clear radius grows to the farthest corner at `end`, when the poster drops out. Reduced motion holds the poster and cuts at the same instant. For a letter without an opening, match an edge to the next shape instead.

Check the last visible frame for a rim at the far corner. At phone size, read the word once at normal speed, then watch the join with the vocal. If the eye loses the window, hold the incoming view longer or use the cut.
