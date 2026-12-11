# Inspect movement through time

Use continuous-frame evidence when checking an apparently frozen subject, a discontinuous handoff, a spring response or a loop. Preserve deliberate stillness. A beautiful contact sheet, nonzero frame differences and correct encoding each answer different questions; none establishes complete playback quality.

## Name what should move

In the existing shot notes, identify the expected moving subject, its important interval and any intentional holds. Distinguish object movement, camera movement, surface animation and changing light. A moving camera or noisy background can hide a frozen subject in whole-frame statistics.

Choose a close region around the expected action as well as the whole frame. A fixed image region is useful only while that feature remains inside it. Split at camera changes or use a registered crop or tracked object when necessary. Inspect the exported picture to verify that the region contains the intended subject. A coordinate declaration alone does not establish that correspondence.

## Carry motion through a waypoint

If an object keeps stopping as it crosses a beat, inspect its speed. Easing each leg from rest to rest forces a stop at every key. For a continuous journey, key the distance along one path, the camera angle or another single quantity. Use unwrapped angles for turns across 360 degrees.

```js
import { motionTrack } from './scripts/motion-track.mjs';

const travel = motionTrack([[0, 0], [0.6, 140], [1.5, 420], [2, 420]]);
const { value, velocity } = travel(0.6);  // position in pixels, speed in pixels per second
```

Resolve the module from the director package. Create the track once per channel and sample at absolute seconds in any order. Key times must increase. The curve carries velocity through an intermediate key, stays within each segment's values and rests at both ends, reversals and repeated values. The example holds from 1.5 to 2 seconds. For a bounce, use a contact model that can change velocity on impact. For a deliberate cut, start a new track.

### Compare identical poses

The [filament study](director-cases/filament.mjs) moves a light around a projected bundle of wires. The pulse lifts nearby strands. Its [plan](director-cases/filament.json) drives the pulse, camera and glow from the same angle. From the repository root with renderer dependencies installed, run the following in a fresh output directory.

```sh
study=skills/motion-skills/references/director-cases
mkdir -p dist/filament
node -e 'const p=require("./"+process.argv[1]); p.shots[0].held=true; console.log(JSON.stringify(p))' "$study/filament.json" > dist/filament/held.json
for take in held continuous; do
  plan="$study/filament.json"
  if [ "$take" = held ]; then plan=dist/filament/held.json; fi
  node tools/render.mjs --scene "$study/filament.mjs" --plan "$plan" --output "dist/filament/$take.mp4"
  node skills/motion-skills/scripts/inspect-delivery.mjs --plan "$plan" --video "dist/filament/$take.mp4" --out "dist/filament/$take"
done
```

Compare the two versions at 0.6 and 1.2 seconds, then watch the travel between them. Both reach the same authored poses. Only the continuous version samples the path between poses. Keep this comparison separate from a [shutter test](production-plan.md#expose-fast-motion).

## Measure the encoded frames

From the installed director package, run:

```bash
node scripts/measure-motion.mjs --video /absolute/project/final.mp4 \
  --out /absolute/project/motion-review \
  --region 'subject:0.2,0.15,0.55,0.65' --threshold 0.002 --min-still 0.5
```

Replace the example region and thresholds with values suitable for the actual shot. Regions use normalized `x,y,width,height`, measured from the encoded image's top-left. The helper does not apply display rotation; transform the region coordinates for rotated phone footage or inspect an explicitly oriented export. The helper always measures the whole frame and can measure additional fixed regions. It needs Node.js, FFmpeg and FFprobe, with no npm dependencies. Use `--help` for the supported options and limits.

The helper decodes native frames, keeps their presentation timestamps, crops each region before downscaling, and measures mean absolute grayscale change between adjacent frames. It writes `report.json` and `plot.svg`, bound to the input file's SHA-256 and a tool-recorded timestamp. It preserves existing output files. Keep reports and encoded media in the product project or an ignored output directory.

Read low-change intervals as candidates for inspection. Compare them with the planned holds and the region's actual visibility. A long interval during an expected action needs examination; the same interval during a deliberate reading hold can be correct. Tune the threshold on inspected moving and still sections, and record the analysis width. Recheck at a larger width if downscaling hides the feature.

Use `temporal_summary` to locate changes concentrated at cuts. At 24 fps, four slides of 12 frames each contain 44 still comparisons out of 47. Each run lasts 11/24 seconds, below a half-second hold filter. The summary still counts all 44.

| Field | Interpretation |
| --- | --- |
| `low_change_fraction` | Fraction of compared time spent at or below the gray difference threshold. |
| `longest_low_change` | Earliest longest run, even below the hold filter. Inspect its start and end in seconds or by frame index. |
| `effective_change_fraction` | How evenly change spreads over time. Constant change rate gives 1, a few jumps give a small fraction and identical frames yield null. |

For adjacent differences `d` and timestamp gaps `dt`, the effective fraction is `sum(d)² / (sum(dt) × sum(d² / dt))`. The weighting handles variable frame intervals. A strobe can also score near 1. Use these numbers to choose where to look, never to rank films.

Inspect `low_change_spacing` for short repeats that never reach the minimum hold duration. It counts all adjacent comparisons, pairs at or below the threshold and isolated low pairs bounded on both sides by higher change. Each `gaps` entry counts the distance in decoded frame indices between successive isolated pairs. A run of multiple low pairs breaks the sequence. Inspect several moving passages separately because a scene change can also interrupt a pattern.

A recurring spacing may come from frame-rate conversion, animation held on purpose or the threshold. Compare native timestamps, another threshold and adjacent poses before adopting a cadence. Keep intentional pauses. Choose a fresh sampling rate for original animation and evaluate motion at each delivery timestamp. Avoid deleting frames or inferring a source frame rate from this histogram.

Noise, lighting changes, camera movement and compression can keep frame differences nonzero even when a particular object is frozen. Grayscale differences can also miss changes that preserve luminance. These measurements do not track objects, prove semantic motion, judge the edit or establish perceptual smoothness. Exit status zero means the measurement completed; film approval, source seek determinism and listening remain separate.

The report measures from the first frame timestamp to the last frame timestamp. It reports the final frame's duration separately when the decoder supplies one, and otherwise leaves it unknown. Long native-frame presentation intervals are also reported separately, which helps locate holds in variable-rate footage. Inspect the actual playback to interpret them. Run the [delivery inspector](production-plan.md#inspect-the-actual-export) for the independent stream and duration contract.

## Check a loop according to its intended join

Declare the loop type before export:

| Join | Required evidence |
| --- | --- |
| Continuous motion | Pose, direction and speed continue through the wrap; camera, lighting, materials and particle phase also join |
| Deliberate editorial cut | The reset is an authored cut with readable framing and rhythm; discontinuous poses are intentional |
| Held ending without repetition | The final intended state remains stable for its planned hold; no seamless-loop claim is made |

For an integer frame count `N` at constant frame rate `fps`, sample indices `0` through `N - 1`, with period `N / fps`. Do not append a duplicate frame at the period. The last exported frame and the first are one frame interval apart across the seam; they usually should not be identical. For a continuous mathematical loop, compare the virtual state at the period with the state at zero and inspect derivatives on either side. For an authored cut, judge the transition as a cut.

The helper reports last-to-first image difference for comparison with adjacent differences. A large value can be an intentional cut; a small value can conceal a velocity reset, duplicated endpoint or audio click. Review a short repeated sequence containing both sides of the wrap at normal speed. Check audio phase, tails and silence independently when an audio track is present.

## Review the action, not only its samples

Inspect consecutive frames around contact, maximum deformation, overshoot, settling, occlusion and transitions. For elastic motion, measure the actual displacement and velocity against the chosen settling tolerance. A damping ratio by itself does not specify a fixed number of visible bounces. Keep contact constraints separate from the spring function.

Watch the complete encoded film at its intended size when playback is available. Inspect speed changes, recognition time and whether one action meaningfully leads to the next. Listen to an audio-capable export for sound timing and the mix. Retain separate observations for numeric measurements, selected frames, complete playback and heard audio; leave a scope pending until it has actually been performed.

When a problem is confirmed, record the subject, interval, visible failure and correction. Re-render that passage, refresh evidence for the resulting artifact, and repeat the checks affected by the correction. A diagnostic threshold is a way to find a problem; changing it does not fix the film.
