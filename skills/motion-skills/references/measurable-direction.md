# Direct motion with visible, measurable intentions

Translate the brief into a small set of observable relationships before choosing effects. Describe what the audience should notice, which movement makes it visible, and how to inspect the result. Keep the expressive intention alongside its numbers; a measured value does not decide whether a film is compelling.

## Set targets for the current shot

Add the necessary targets to the existing shot notes. Derive them from the product, framing and smallest intended viewing size. Use few constraints with clear jobs; a reference's values, camera positions and scene order are not defaults.

| Intention | Useful target | Evidence |
| --- | --- | --- |
| Read the subject's identity | Minimum projected width or height, distinguishing-feature size and allowed occlusion during the important interval | Actual projected bounds and encoded frames at display size |
| Understand contact | Shared contact event, visible contact point and maximum permitted gap or penetration | Consecutive frames before, at and after contact |
| Feel a controlled arrival | Travel distance, duration, initial velocity, overshoot and settling tolerance | Position/velocity samples and normal-speed playback |
| Keep a feature sharp | Focus target, camera-space depth, permitted blur and shutter interval | Moving feature at the fastest passage, with and without blur |
| Follow a transformation | Persistent landmarks, outgoing/incoming framing and a declared handoff | Both sides of the cut and the intervening movement |
| Recognize a material | Surface scale, roughness, light direction and feature size relevant to this subject | A pilot rendered with the intended material and viewing conditions |

For an uncropped fit-to-width presentation, displayed feature size is `source_feature_pixels × display_width / source_width`. Recompute it after cropping or reframing. A group shot, a contact insert and a portrait need different thresholds. A universal source-pixel minimum cannot establish legibility. Measure the feature that carries the idea, not only the object's outer bounding box.

Use a target tied to an inspected renderer. Focal length needs the camera's sensor or field-of-view convention; blur depends on subject depth, aperture and shutter. A material number copied between renderers does not guarantee the same appearance. Test the actual camera, material and lighting together.

## Design the interaction before polishing it

Give the subject a clear action and response. Choose the view that exposes their cause: the contact surface, changing boundary or relationship between parts. Keep details that identify the role readable at the intended size. A camera may remain still while the subject acts.

For the action carrying the theme, inspect its cause, key pose and result at the smallest intended display size. Nonzero displacement, a smooth curve or an audio-driven parameter does not establish a perceptible performance. Adjust the action's timing, amplitude and view where needed; quiet gestures do not require exaggerated motion by default.

Separate incompatible motion paths when the story permits. Put decorative falling elements behind a contact plane, reserve travel lanes, or define attachment and clearance envelopes. Check the full moving geometry, including deformation and motion-blur samples. Use actual contact constraints when an interaction needs collision; arbitrary separation must not hide the mechanism being explained.

Check occupied volume and surface intersections separately from projected overlap and draw order. A Z-buffer can display mutually penetrating solids correctly. Before thick parts cross, establish clearance; maintain it through reversal and closure. Distinguish hidden assembly joints from unintended visible intersections, and inspect the encoded contact region. See the [RESONANCE geometry failure](feedback/resonance.json).

Render the hardest relationship with real geometry, copy and materials before a full export. Inspect a settled state, the fastest movement and the handoff. Correct framing, subject size, focus and clipping in this pilot. Then inspect its short sequence at normal speed; still images cannot establish the pacing or performance.

## Make scene state seekable

Expose a scene sampler such as `renderAt(seconds)` or `renderFrame(index)`. Compute the scene, camera, lighting and material state from the requested time and stable object identities. Use one declared coordinate system and an explicit timeline. Read shared event times from the [production plan](production-plan.md).

- Assign every animated property on every seek. Reset a channel when its event is inactive; a property left over from a later frame makes reverse seeking wrong.
- Generate random variation from a fixed seed and stable identity, or bake it once. A mutable random sequence can still depend on frame order even when initially seeded.
- Wait for fonts, models, textures and any compiled render resources before declaring readiness. Start interactive playback only after the same readiness condition used by export.
- Use analytical functions for simple motion. Use the elastic-performance resource's `spring.mjs` for a damped response when appropriate. For physics, particles or fluids, deterministic simulation caches are valid; sample the cache at the requested time instead of advancing the simulation once per render call.
- Keep wall-clock time, animation-loop deltas and audio playback state out of the exported scene state. Interactive playback may supply the time to the same sampler.

Test the sampler in a fresh scene: request a chosen frame directly, then compare it with that frame reached sequentially, in reverse order and after an unrelated seek. Cover event boundaries and fast motion, not just the opening. Compare authored state first and rendered pixels second. For nondeterministic GPU pipelines, record a justified image tolerance and separate that from exact state checks. The [encoded motion measurement](temporal-review.md) cannot perform this source-level test.

If temporal antialiasing or a renderer needs history, make its reset and deterministic preroll explicit for every requested frame. Fractional shutter samples also need the same state contract. Do not cross an editorial cut while averaging shutter samples, or blur a recognizable feature beyond its chosen readability budget.

## Let one event schedule drive picture and sound

Choose the clock from the subject: recorded actions, a material process, spoken delivery or a musical score. Scene motion, contact, sound and any motivated cut read the same event IDs. Preserve quiet and off-beat actions where they serve the idea. A musical grid is optional.

For constant tempo, a beat lasts `60 / BPM` seconds. For changing tempo, compute accumulated beats from the tempo curve, then resolve each event's time. Map each absolute event time to an output frame once; repeatedly rounding a frames-per-beat increment accumulates drift. Declare the resulting picture/sound tolerance in seconds or frames at the chosen export rate. Do not introduce an automatic one-frame sound delay.

Use the existing `sound_cues.offset` for an intentional lead or delay, and `asset_anchor` for the audible landmark inside the retained clip. Confirm the encoded result through listening. Shared numbers prevent independently authored schedules from drifting; they do not prove that the visible contact and audible attack were implemented at those numbers.

## Define a concrete finish

Keep a short completion note in the project: requested media, dimensions, frame timing, required source assets, the shot targets above, and any relevant motion, loop, text and sound checks. Use tool-recorded timestamps and file hashes for measured evidence. Do not invent a measurement or turn a completed export into a claim of taste approval.

Give an independent reviewer the brief and actual frames or sequence without the author's preferred verdict when one is available. Rework the affected passage, then repeat the checks affected by that change. Keep process lightweight; neither extra agents nor a larger rulebook is required. Finish the authorized deliverable once its applicable checks are complete, and report any unperformed playback or listening honestly.
