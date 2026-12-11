# Cut a visual phrase from identifiable sounds

Choose this treatment when a listener should recognize a sound after an operation changes its role. Start with an inspected source-to-result map. For an unrelated music bed, edit to the action. For a level display with no identifiable parts, use a measured envelope.

## Make the change audible

Pick one short sound that survives the edit. Give it an address in the picture, such as a path down a stair, a tooth on a wheel or a place on a map. Mark the audible landmark inside the sound. Keep its onset, texture or decay recognizable when other voices join. Try isolating the sound briefly, muting it on a repeat, or letting the picture anticipate it. Choose the version that makes its contribution easiest to follow.

Write a row per occurrence in the production notes. Keep the source ID and interval, operation, destination ID, occurrence ID, audible time in seconds and visible response. Split one recording into named intervals before mapping slices. Replaying a slice creates a new occurrence of the same target. A different cut creates a new target. Preserve overlaps and rests.

Give the result a shape that grows out of the operation. To move from a sequence to an image, let each event address a region of the output. An active unit can expose more of its region or change its sampling density. Keep unselected regions still and keep the mapping consistent across cuts. Mark this as an editorial treatment unless it depicts actual product behavior.

Look for a feature that can connect the two scales. A held thread can take the length of a recorded sustain. A notch can become the contact point of a moving part. Let the last mark of the old drawing supply the first edge or coordinate of the new one. If the product has an actual playback surface, align that mark with the matching place in a verified capture. Keep playback phase through the handoff and retire the extra drawing. Label a constructed view as illustrative.

## Change one relationship on the repeat

Hold one feature long enough to learn it. Keep the positions and shift one entrance, or keep the rhythm and exchange the source at one position. Make the affected region carry the difference. Choose a longer interval for any readable copy. Keep the rest of the composition quiet enough to compare. Reserve large changes for phrase boundaries where they clarify the new structure.

- For a loom study, assign the click of a shuttle to the crossing thread. Skip a crossing on the repeat and leave a visible gap for the missing click. Keep the cloth in place.
- For a field recorder, take a named interval from an authorized take and place its return at a second point on a route. Let that sound continue as the route gives way to the actual take list. Avoid implying a second recording.

## Align the edit

Use [the flow helper](../scripts/representation-flow.mjs) for a result that plays once its members have arrived. Build the plan with `planFlow`. Pass a nonempty list of selected accents to `phraseFrames(plan, hits, fps)`. Each hit has a unique `id`, an existing `targetId` and absolute `time` in seconds. Use the delivery rate, including fractional rates. For a cue during transfer, use the moving carrier directly.

```js
const groups = phraseFrames(plan, [
  { id: 'first', targetId: 'reed', time: 2.4 },
  { id: 'return', targetId: 'reed', time: 3.075 }
], 25);
const byFrame = new Map(groups.map(group => [group.frame, group.hits]));
```

Keep the audio at the original times. The helper rounds each accent independently to a zero-based frame and waits for a complete target if the nearest frame is early. It rejects a hit timed before arrival. Render all hits in a group together, retaining their individual times and source IDs. If two notes share a frame, show their combined effect once. Never advance a running cursor by a rounded step length.

For a Strudel event export, select relevant events, map each to a target and check the scheduled `time` against the decoded attack. Include the clip offset and any attack delay before calling the helper. Keep tails in the mix. Derive sustained response from the elapsed time since the original hit so seeking and replay agree.

## Check the transfer

Listen with the picture hidden, then follow one unit with sound off. Compare an unchanged repeat against the intervention. Look for the same unit in the settled result, check the first and last accents on the encoded timeline and inspect collisions one frame either side. In reduced motion, use fixed slots with persistent selection or a held comparison. Drop rapid contrast reversals and camera pulses.
