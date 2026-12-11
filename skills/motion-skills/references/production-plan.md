# A shared production plan

Keep scheduling data in one project file so scenes, sound cues and output inspection refer to the same events. The plan describes a film that the author designs; scene code implements its imagery and behavior. No predefined story, palette, camera pattern or score is supplied.

## Validate and compile

Start from the [small neutral example](production-plan.example.json), replace its content and timing with the current project's decisions, then run from the installed master skill:

```bash
node scripts/production-plan.mjs /absolute/project/plan.json
```

The command returns a compiled plan or exits nonzero with the invalid fields. JavaScript scene and audio code can import `compilePlan` from `scripts/production-plan.mjs`. Compilation resolves sound cue times from event references and generates an ordered, deduplicated frame inspection list. It performs no media download and has no npm dependencies.

## Data contract

Use seconds for every time and output pixels for text bounds. Require `schema_version: 1` and the following fields:

| Field | Required values |
| --- | --- |
| `video` | `width`, `height`, `fps`, `duration`, `audio`; optional `codec` and `pixel_format` |
| `shots` | A nonempty array of `{id, start, end, purpose, focal_subject, camera_reason}` |
| `events` | An array of `{id, at, kind}` |
| `sound_cues` | An array of `{id, event, offset?, duration?, asset_anchor?}` |
| `text` | An array of `{id, text, enter, readable_from, readable_until, exit, min_hold, bounds}` |

Set `fps` to a positive finite number or a rational string such as `"30000/1001"`. Set `audio` explicitly to `required`, `optional` or `forbidden`. Use empty arrays to declare no events, no sound cues or no on-screen text. An omitted array is incomplete data.

Shots partition the presentation timeline from zero to `video.duration`. Their count and timing follow the film's argument. For a transition spanning two shots, keep the shot boundary as an editorial timestamp and describe the overlap in scene code or additional project data. Do not overlap the shot intervals to represent an overlapping compositor effect.

IDs are unique within each array. Events must occur inside the film. A cue's `event` names an event ID. Its audible landmark belongs at `event.at + offset`; `offset` defaults to zero and records an intentional lead or delay. Set `asset_anchor` to the landmark's time **inside the retained audio clip, after source trimming**. It defaults to zero. The compiled clip start is `at = event.at + offset - asset_anchor`. A supplied anchor also produces `anchor_at`, the landmark's presentation time.

`duration` is the full retained clip length, including its preparation and tail; it defaults to zero for an instantaneous procedural cue. A positive-duration anchor must precede the clip's end. An instantaneous cue requires a zero anchor. Both the resolved clip start and end must fit the film. For a 0.25-second preparation with contact at 3 seconds, set `asset_anchor: 0.25` and place the clip at 2.75 seconds; do not move the contact event. An invalid early start fails instead of silently cutting the preparation.

A forbidden audio track requires an empty cue array. Silence, irregular rhythms and unscored events are valid. The `motion-sound-design` resource can compile and render local stems from this same plan; load it through the director's resolver. Its mix manifest maps cue IDs to files, source trims, gains and fades. Source trimming changes where the clip starts inside a file; `asset_anchor` always measures from the retained clip's new start.

## Measure the readable state

Set `readable_from` to the first moment all required text is sharp, fully revealed, sufficiently visible and stable. End `readable_until` before the text blurs, leaves, is obscured or changes. Entrance and exit animation do not count toward this continuous hold.

Set `min_hold` to a positive, explicit reading budget for the actual message and audience. Establish that budget with a timed reading or playback check, considering language, unfamiliar terms, viewing size and competing action. There is no universal reading speed in the helper. A changed message or a second appearance needs its own interval; two short appearances cannot be added together to pass one continuous hold.

Declare `bounds: {x, y, width, height}` for the fully readable text in output pixels, after layout and projection. Bounds must fit the canvas. For moving text, use a conservative envelope over the entire readable interval, or split the intervals. During rendering, measure actual text with the chosen font and keep the declaration aligned with the result.

The helper checks declared times and bounds. It has no OCR, visibility sensor or automatic font measurement. Inspect the exported frames to establish actual legibility. An absent render inspection remains unreviewed even when the declaration is valid.

The [timing study](../assets/templates/production-timing.svg) illustrates entry, readable hold and exit, plus an event shared with a sound cue. Its widths are explanatory; they prescribe no film durations.

## Connect the plan to rendering and sound

In this repository, use the plan with an authored scene:

```bash
node tools/render.mjs --scene /absolute/project/scene.mjs \
  --plan /absolute/project/plan.json --output dist/project.mp4
```

For required audio, also pass `--audio /absolute/project/score.wav`. The exporter requires an explicit `--scene` with `--plan`, reads the plan's size, frame rate and duration, and rejects a conflicting CLI value. Its MP4 encoder supports H.264 and `yuv420p`; use another exporter for a different encoding contract. The scene receives the compiled plan as its fifth argument:

```js
export function render(ctx, seconds, width, height, plan) {
  const event = plan.events.find(item => item.id === 'result-ready');
  const elapsed = seconds - event.at;
  drawProjectResult(ctx, elapsed, width, height);
}
```

`drawProjectResult` is the project's own drawing function. Use the same `plan.events` and `plan.sound_cues` in the score implementation. Do not retype their timestamps in a second file. An offset expresses an intentional lead or delay. A file containing a preparation, breath or silence needs its internal landmark measured with `asset_anchor`; verify the actual encoded sound against the image during playback.

Other renderers can import the compiled plan or consume its JSON output. The original demonstration storyboard remains descriptive unless its scene explicitly consumes it. Passing JSON to a tool that does not read it changes nothing.

## Expose fast motion

When a fast edge breaks into separate positions, compare the same shot with `--shutter-samples 4` added to the repository render command. Each output frame averages four evaluations of the scene in linear light over half a frame period. The shutter centers on the frame timestamp and clips to its planned shot. Put every hard cut at a shot boundary. Keep text, pixel art and intentionally stepped action sharp when their timing matters.

The default uses one evaluation at the frame timestamp. Multiple samples require a video plan, accept 2 to 16 evaluations and cost more render time. Use a scene that draws the same pose at a given time regardless of render order. Test repeated seeks and subframes before a full export. The encoder keeps the plan's frame count, rate and audio clock.

A stand-alone Node scene can import `createExposure` from [the shutter helper](../scripts/shutter.mjs). Pass a compiled plan and a sample count. The returned function takes a zero-based frame index and a draw function that returns the full premultiplied RGBA byte buffer for the supplied time in seconds. Await the result to obtain opaque RGBA over black.

## Inspect the actual export

Run the installed master skill's inspection helper:

```bash
node scripts/inspect-delivery.mjs --video /absolute/project/final.mp4 \
  --plan /absolute/project/plan.json --out /absolute/project/inspection
```

FFprobe checks actual streams against declared dimensions, frame rate, duration, optional encoding requirements and audio policy. FFmpeg extracts planned frame indices into PNGs at the video's original pixel dimensions. The output includes `report.json` and `contact-sheet.html` with timestamps and sample reasons; open a thumbnail to inspect its full-size PNG. Node.js, FFmpeg and FFprobe are required; no browser automation or paid service is required. Choose a fresh output directory for each run; the inspector preserves existing files.

The sample list covers the first and last frames, each shot's boundaries and midpoint, event neighborhoods, and each readable interval. Multiple reasons at the same frame remain visible in the report. The compiler rejects more than 512 unique samples; split a long film into scoped review plans or reduce redundant declared events deliberately. Do not silently drop required samples.

Full inspection also decodes the primary video at its native timestamps. The contact sheet and `report.json` show [movement by shot](temporal-review.md#measure-the-encoded-frames) under `motion`. The default compares grayscale frames at up to 320 pixels wide with a threshold of 0.002. Each shot uses timestamps in its half-open interval. Pairs that cross a boundary contribute only to the film total. Times and frame indices refer to the whole film. A shot with fewer than two frames has no comparison.

Use `--probe-only` for metadata alone. This skips frame extraction and motion measurement. A failed contract, missing tool, failed extraction or mismatched required output exits nonzero. Keep outputs in the product project or an ignored `dist/` directory, outside Git.

For a moving background, isolate the subject with `scripts/measure-motion.mjs --region`. Use its detailed report to check individual differences, repeated frames and native timestamp gaps. Measurements leave playback, semantic motion, source seek determinism and sound quality unreviewed.

## Finish the review

Record each completed review with its observed evidence in the project's review notes:

| Review | Evidence to inspect |
| --- | --- |
| Technical | The encoded streams and the inspector's checks |
| Visual | Exported frames, actual copy, safe areas, hierarchy and transition continuity |
| Playback | The complete encoded film at normal speed and intended viewing size |
| Sound alignment | Heard cue timing, silence, intelligibility and the encoded audio mix |
| Creative | Product-specific argument and meaningful differences from accessible prior work |

The inspector leaves visual, playback and sound-alignment decisions unreviewed. Record them only after performing the corresponding check. Fix the affected scene, render it again and refresh its inspection evidence before final delivery.
