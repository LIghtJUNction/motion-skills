# Phase continuity

## Make a time map

Name phases for the actual cause and result. Choose their durations before adding fine motion, then preserve one mapping from output seconds to event time. A named phase is an editing landmark, not a requirement to stop the material at its boundary.

`compileMaterialEvent` accepts `phases: [{id, duration}]` in order. Durations are positive seconds. Phase IDs and fragment IDs must be unique. `phaseAt(event, seconds)` returns the current phase, its index, local progress `u`, and clamped event time. An exact internal boundary belongs to the next phase; the last endpoint belongs to the last phase at `u = 1`.

Choose footage timing from actual available frames. For a simulation, cache the source state before applying a time warp. For an authored scene, evaluate geometry at absolute time. A time warp also scales velocity by its derivative; apply that conversion before passing parent velocity to the helper.

## Hand material to fragments

Define each fragment's `id`, material coordinate `u`, `detach: {phase, progress}` and positive `lifetime`. The release time follows from that phase. The helper retains every ID in the returned array and marks it `attached`, `detached` or `expired`; render only the appropriate representation.

Supply `sourceAt(u, seconds)` returning finite `position: [x, y]` and `velocity: [vx, vy]`. Positions and velocities use the same coordinate system and seconds. Sample the source at release even when the current frame occurs much later. Never initialize a fragment from the preceding rendered frame.

At release, position equals the source position. Velocity equals source velocity plus the optional `impulse: [vx, vy]`. An impulse is an authored change in velocity; set it to zero for a continuous first derivative. Preserve the detached piece's initial contour, orientation and material coordinates in the renderer as well as its center.

The optional `acceleration: [ax, ay]` and nonnegative `drag` define `dv/dt = acceleration − drag × velocity`. The helper evaluates this equation directly, including the zero-drag case, so frame order does not change a trajectory. This approximation supports motion design; it does not establish fluid behavior, mass conservation or product performance.

`fade` is the final opacity-fade duration in seconds and defaults to the smaller of 0.35 s and lifetime. Choose zero only for an intentional hard disappearance. An expired piece retains its last position with zero velocity and opacity. Sampling outside the event duration holds the corresponding endpoint.

## Use separate detail scales

Keep the large shape and its changing silhouette readable before adding fragments. Assign medium pieces to visible separation regions, then add fine residue only where it remains resolved at the delivery size. Avoid independent random bursts that erase the cause.

For a membrane or ribbon, detach contiguous segments using their rest coordinates. For a brittle shell, use explicit neighboring cells. For smoke or granular footage, preserve observed flow and timing rather than attaching a decorative particle layer. Surface texture and shadow ownership must follow the same handoff.

## Build an original score

Start with an event cue sheet containing the preparation interval, critical visible change, release interval and aftermath. Add musical changes separately: harmonic arrival, density change, accent, silence and tail. Align selected cues or deliberately offset them; use the documented creative choice to guide the final listening review.

Choose sound from the subject's role. A light membrane may suggest a narrow tonal texture and a soft friction layer. A heavy fractured object may suggest sparse lower energy and shorter accents. These are optional creative hypotheses; replace them when the subject or narrative suggests another direction.

Keep source media out of reusable packages. Preserve licensing records for borrowed audio. Render music and event effects separately so timing and levels can change independently, then mix against any voice. Avoid normalizing each cue independently because that can flatten the intended dynamic arc.

## Check continuity where it matters

Inspect the last attached frame, the release instant and the first detached frame. Check both the source center and full contour. Verify a different frame rate and a few nonsequential sample times when validating procedural motion. For footage, inspect interpolation and duplicated frames instead.

Check the mix after encoding: audio-stream presence, full duration, deliberate fades, peak behavior and audible cue placement. Signal statistics describe the file; actual listening assesses timbre, balance and emotion. Keep these evidence statements separate.
