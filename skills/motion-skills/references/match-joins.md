# Match a moving feature across a cut

Choose one visible feature that can carry attention into a different shot. A ball rolling past the camera might become the moving dot on a route map. Align its projected center, radius and direction at the cut. Change the surroundings in a single frame, then follow the dot long enough to read its new role. For reduced motion, hold the feature in place and change the surrounding detail. Skip this check for an intentional jump or a feature hidden by an occluder.

## Compare both shots at one instant

Sample both cameras at the cut after projection, cropping and stabilization. Measure a consistent rim in each image. Use one frame height as the unit on both axes, including the radius. Divide pixel distances by the output height, and use the same origin and axis directions in both shots.

Run this example with Node from the director package. At 25 fps the last frame precedes the cut by 40 ms. The ball still has 20 pixels to travel in a 1,000-pixel-high frame.

```js
import { measureJoin } from './scripts/measure-join.mjs';

const velocity = { x: 0.5, y: 0, r: 0 };
const result = measureJoin({
  height: 1000, fps: 25, cut: 2,
  outgoing: { time: 1.96, x: -0.02, y: 0, r: 0.04, velocity },
  incoming: { time: 2, x: 0, y: 0, r: 0.04, velocity },
  exposure: [2.0025, 2.0075], pulse: 2, sound: 2.012,
});
console.log(result);
```

The centers coincide at the cut. Snapping the last frame to the first would erase the final 20 pixels of travel. Check `dxPx`, `dyPx` and `radiusPx` for signed differences from outgoing to incoming. `centerPx` gives the distance. `velocityPxPerFrame` measures the change in the velocity vector, so a reversal at the same speed still registers. `radiusVelocityPxPerFrame` gives the signed change in expansion per frame.

Supply times in seconds and numeric fps. At the boundary, velocity is optional. Away from it, supply all three rates in frame heights per second. The [helper](../scripts/measure-join.mjs) uses linear motion over at most one frame on each side. For a fast turn or collision, evaluate both poses at the cut and supply their one-sided velocities. A single rim cannot establish rotation or perspective. Track another landmark if orientation matters.

## Check the beat and the sound attack

Use the intended beat or contact time for `pulse`. Read the audible landmark from the [compiled cue](production-plan.md#data-contract) as `cue.anchor_at ?? cue.at`. Supply this planned time as `sound`, then repeat with the measured attack if available. For `exposure`, pass the incoming frame's equally weighted sample times from the renderer, such as [exposureTimes](../scripts/shutter.mjs). A single sample uses an array of one timestamp.

Read `samplesBeforeCut` even on a perfect beat. A centered shutter can blend the old shot into the new one while averaging to the exact cut time. Clip the exposure for a hard cut. For a continuous loop, test the wrapped motion using signed preroll times or times from the end of the cycle.

Here the exposure midpoint follows the beat by 5 ms. The planned attack follows the beat by 12 ms and the midpoint by 7 ms. Positive offsets mean the first named event occurs later. Omit unknown inputs to keep their comparisons null. The exposure mean describes the sampling schedule. A highlight or moving edge may peak at a different instant.

## Return to the first frame

For a [continuous loop](temporal-review.md#check-a-loop-according-to-its-intended-join), set both `period` and `cut` to frame count divided by fps. Compare the virtual end with the incoming pose at zero. Export the last frame one interval before the period. Use times within one cycle for the beat and attack. The helper treats events in the second half as leads into the wrap.

Judge offsets against the feature size and intended rhythm. Inspect consecutive encoded frames with and without blur. Play the join twice, first muted to follow the feature and then with sound to check the attack and tail. A visual jump with matching coordinates calls for a check of rim contrast, reflections and occlusion. A late sound calls for a check of the retained clip's attack and the actual mix.
