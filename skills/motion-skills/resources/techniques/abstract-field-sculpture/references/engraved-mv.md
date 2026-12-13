# Engraved music videos · 叙事电音 MV

Give a line a job that can change. A taut strand holds a load. The load slips, several strands take its weight, and the same curve becomes the span of a bridge. When the melody returns, let the viewer recognize what the strand now supports.

Use this direction for an original, music-led graphic film where scale, touch and negative space can tell the story. Keep performance footage in a live-action edit. Keep calibrated plots and labels in their own colors. Treat examples as private learning inputs. Author the subjects, geometry, recordings and edit independently.

## Start with the turning point

Draw three small black-and-white frames from the new brief. Show what exerts pressure, which edge yields, and what remains changed after the sound stops. Pick the strongest silhouette before choosing a palette. Try one of these ways of making the change visible.

| Relationship | Direct the action | Cut or hold |
| --- | --- | --- |
| Tension | Pin a family of threads to a moving contact. Let the far end lag. Make the empty wedge between two strands tell us who pulled. | Follow a single surviving thread into a different scale. Match its tangent, direction and screen position. |
| Figure and ground | Give a small silhouette a task. As it crosses a wash, reverse only the covered part. Let its negative space become a new shape. | Hold across the crossing. If it disappears, clear the marks near its outline and separate the two speeds. |
| Scale | Bring the camera so close that an engraved edge reads as terrain. Reveal the object that owns the edge through parallax, wear or contact. | Carry a nick or a notch through the change. Give the wide shot time to explain it. |

For a long piece, assign each return a consequence. A first passage might establish what holds together, a second might transfer the load, and a reprise might show the cost. Change the viewpoint or the function of the mark. Drop a repeated shot that merely has more lines. Leave a passage almost empty so the next mass has somewhere to enter.

## Let the score set three different clocks

Mark the actual mix in seconds. Choose where to resist a downbeat as deliberately as where to land one. Record the incoming action, audible landmark, contact frame and outgoing state. Save a major change of scale, color or polarity for a phrase that earns it.

| Time scale | Listen for | Picture control |
| --- | --- | --- |
| Phrase | An instrument drops out, the harmony opens, or a motif returns | Author the camera, shape change, palette and cut. Let a gesture begin before a phrase ends. Land the contact at the chosen sound. |
| Sustained sound | Bass pressure, a held middle voice or a release | Integrate low energy into travel. Open the spacing with the body of the sound. Allow a tail to settle across a rest. |
| Attack | A selected transient or an answering accent | Move a small glint, loosen a few strands or briefly shear the background. Preserve the silhouette. Return to clean geometry. |

A spectral change can suggest an accent. It cannot identify an instrument or a downbeat. Check the sound. If the track is locked, use its original timeline through edits. If composing, sketch the pressure and release first, render the new mix, then check its actual attacks.

## Work from large masses to fine lines

- Try a wide frame with one off-center contact and a clear path through empty space. Recompose around that contact for portrait. Keep important action clear of a center crop.
- Block in charcoal and paper. Introduce a cool dye through a local change of pressure. Spend a small warm mark on the point of contact. For another brief, choose the colors from its materials. Keep the image readable when desaturated.
- Separate the hard silhouette, the soft wash and the line family. Move the wash in material coordinates. Let tiny irregularities persist. Reseeding noise each frame makes a quiet hold crawl.
- Bind the line family to one continuous coordinate. Change its spacing around a knot without shuffling the lines. Let the zero contour persist alone, become a seam, then join a new family. Give the new image its own center of gravity.
- Use depth cues sparingly. A foreground edge can wipe the frame as a distant texture moves more slowly. A locked view gives a deformation a scale. If a disturbance matters, concentrate it at the failure and let it clear. Avoid full-frame strobes, persistent titles and a constant bed of particles.

## Draw a passage

From the technique root, analyze the authorized production mix once with [music_lanes.py](../scripts/music_lanes.py). Use Python 3 with NumPy and FFmpeg. Choose a fresh output path and keep the data with the private project.

```sh
python3 -B scripts/music_lanes.py mix.wav lanes.json
```

The analyzer uses centered 50 ms windows every 10 ms, averaging channel power before grouping 40–180, 180–2400 and 2400–10000 Hz. It produces normalized envelopes and a positive spectral change estimate. These controls are relative to this mix. Keep one analysis across all render shards. A centered window can anticipate an attack by up to 25 ms.

Import [ink-field.mjs](../scripts/ink-field.mjs) in a browser with WebGL2. Pass the parsed JSON as `data` and a dedicated, sized canvas as `canvas`. This small study pulls the lines through a point. Supply increasing cue times inside the mix. Replace the field and cue decisions for the scene.

```js
import { createInkField, musicClock } from './scripts/ink-field.mjs';

function makeShot(canvas, data, accents, start, end) {
  const sample = musicClock(data, accents);
  const plate = createInkField(canvas, `
    vec2 field(vec2 p) {
      vec2 q = p - cue.xy;
      float rise = .14 * sin(3. * q.x + travel) * q.x;
      float d = q.y - rise;
      float spread = .12 + .85 * smoothstep(0., .8, abs(q.x));
      return vec2(d - .2 * q.x, d / spread);
    }`);
  function frame(t) {
    const f = Math.max(0, Math.min(1, (t - start) / (end - start)));
    const pull = f * f * (3 - 2 * f);
    return plate.draw({ seconds: t, music: sample(t), cue: [pull - .5, .05, 0, 0],
      lines: 1 - pull, filament: pull, pigment: pull, zoom: 1 + .18 * pull });
  }
  return { frame, dispose: plate.dispose };
}
```

Call `frame(i / fps)` using the absolute output frame number. Capture the returned canvas before the next draw. Release the resources with `dispose()`. The helper draws frames. Choose the encoder, mux the authorized track and verify the decoded timing separately.

- Pass `undefined` as `accents` to preview detected changes, pass `[]` to mute them or pass strictly increasing seconds to replace them. `musicClock` interpolates `low, body, air, hit` in [0,1]. `travel` is the integral of low energy in seconds. Retime through a shared time map if the final track moves.
- In GLSL, `sound` holds low, body, air and hit in order. Use `seconds`, `travel` and four authored values in `cue` to define `field(p)`. Return a signed wash boundary (positive is paper) and a continuous line coordinate. Keep its zero contour where the last thread should be. `spacing` is the distance between levels in that coordinate.
- Use world coordinates with y up. One unit spans the frame height at `zoom: 1`. Pass the same camera options (`center`, `angle` in radians and `zoom`) to `plate.project([x,y], options)` and `draw`. Draw the silhouette at the projected top-left pixel coordinates on a separate, equally sized transparent Canvas2D canvas. Clear it each frame and pass that canvas as `mask`. Only its alpha controls the inversion.
- Set `lines`, `filament`, `pigment` and `fracture` independently in [0,1]. Strip displacement affects the field behind the mask. Keep it at zero for registered contact. Pass optional `{dye, foil}` RGB triples in [0,1] as the third argument of `createInkField`. Without WebGL2, use the same clock with a vector renderer and draw fewer contours at the final size.

## Review a return

Watch the release and the next entrance at speed. Mute the sound and point to what changed. Hide the dye and check the silhouette. Listen again with the small accents muted. Keep the ones that clarify the main gesture. For reduced motion, lock the camera, suppress tears and accents, and transfer the change through spacing or a held pair of states.

Inspect a crossing, a fast passage and a rest in the encoded mobile and delivery frames. If the lines beat against the pixel grid, widen the spacing or reduce density. If they crawl in motion, integrate subframes within the shot in linear light. Compare the same timestamp after seeking backward and on either side of a render shard. Check the mix start, a late contact, the last frame and the audible tail. Trim a test excerpt to explicit audio sample times. Automatic shortest-stream cuts can swallow the last packet.

**中文创作提示**

> 用一段原创电音讲清楚「谁在承受重量」。让一条线承受、松开，再以新的身份出现。先用黑白剪影把因果画清楚。选一次乐句转折，让颜色从受力点渗进去。最响的一拍可以让画面突然静下来。回到开头的视角时，让观众一眼看出少了什么。
