# Coupled feedback views

Use an inspector layout when a viewer needs to relate a local feedback motion to its state or signal. Keep the feedback subject primary; add only the views that explain a real parameter. A three-panel arrangement, waveform and spatial orbit are optional.

## Declare one event state

Define an event ID, target ID, start time, elapsed event time, state evaluator and evidence class. Evaluate the subject, position marker, parameter readouts and signal playhead from that same elapsed time. A precomputed trace may remain visible while its read head advances; distinguish the complete trace from the revealed history.

Each auxiliary view must declare what it represents. A spatial marker needs a coordinate convention, angle units, distance unit and origin. A waveform needs a signal source, sample rate or timestamp basis, amplitude normalization and channel rule. If no signal or model supports a diagram, omit it or explicitly label it illustrative.

## Keep relationships inspectable

- Maintain the subject's identity through the event. Separate local rotation, translation and scale from any camera transform.
- Map the marker and readouts from the declared state. Do not independently animate a plausible marker and plausible numbers.
- Keep plot axes and label positions stable across the reading interval. Use tabular digits or fixed-width fields where updates would otherwise shift layout.
- Let the trace head advance through recorded sample time. Use a separate visual progress field for decoration; never retime only the display that looks slow.
- When the event changes, update the target, parameter set, trace and event-local clock at the same declared boundary. Allow a transition pose only if its identity remains unambiguous.
- Retain a settled result long enough to inspect the last state. Reset only for a new declared event.

## Treat material and sound as evidence

Words such as rigid, soft or resonant are design intentions unless the motion comes from an identified physical model or measurement. Choose recoil, damping and deformation for the product's event; do not use material labels to imply validated physics.

A visible waveform does not establish audible character or synchronization. If sound is part of the deliverable, audition the exported soundtrack, check audible onset against the event and inspect synchronization after encoding. Record the audio asset, channel treatment and mapping separately. If the task is visual only, make no audio claim.

## Handoff and acceptance

Pass the event ID, elapsed event time, target transform, parameter state, trace head position, evidence labels and coordinate mappings to the next shot. Another compositor may move the whole inspector but must preserve its internal mapping.

Inspect event onset, a high-motion interval, a state boundary and the settled end. Freeze the clock and confirm all views agree. Advance by one source sample and check the head and readouts together. Verify measured values from the data, model values from the stated evaluator and illustrative values from their declared role. Test reading at the delivery size and keep the local feedback visible in reduced motion.
