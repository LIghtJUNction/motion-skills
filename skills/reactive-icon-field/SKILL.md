---
name: reactive-icon-field
description: Connect real controls, process activity and state changes to clear local feedback. Use for selection, activation, loading loops, pending operations, completion or category changes; design phase-coupled paths, trails, waves and constrained geometry when they clarify the state. Reject idle dashboard motion and fabricated progress or success. Adapt the event, geometry and response to the product.
---

# Reactive Icon Field

Design local feedback around an actual event or pending operation while keeping the target and its state clear. Use surrounding responses only where the event affects that space. Keep the technique local and adapt it to the current interface.

## Design the cause first

1. Name the event, target, and verifiable state change. Use the product's actual input or system event. Choose an abstract arrival marker only when that metaphor helps explain the event.
2. Keep the target stable. Confirm the change immediately through a filled shape, mark, label, or other visible state; color alone is insufficient.
3. Choose a sparse surrounding vocabulary that relates to the product. A field is optional. If the event does not affect a surrounding space, use local feedback only.
4. Make the event origin cause the response. Delay each symbol according to spatial distance or a justified directed path. Read [propagation and state](references/propagation.md) for the deterministic model and API.
5. Keep the selection lifetime independent of the ambient wave. Settle the environment while retaining the state the user needs to understand. For continuing activity, bind the loop lifetime to the actual pending state and stop on its terminal event.
6. Choose how overlapping events behave: replace, queue, or bounded blend. Cap intensity and active events. Use deterministic positions so repeated renders match.
7. Inspect the actual export at interaction onset, maximum spread, and settled exit. Verify that the underlying product response remains visible and truthful.

## Composition contract

Use the production's shared clock in seconds. Declare the event time, target ID, coordinate space, origin, color meaning, selection lifetime, and settled handoff time.

- **Consume:** a real event, target and state evidence, ambient geometry if useful, semantic color roles, and accessibility mode.
- **Own:** local confirmation and its bounded surrounding response, or cyclic activity while the operation remains pending.
- **Yield:** the target ID, its screen/world coordinates and authoritative state. End ambient response at a terminal handoff; when pending activity continues into another view, carry its clock and current phase with the target.

Begin with a settled target and camera. Pass the focal identity and coordinates to the next skill. If the camera moves, transform both origin and symbols through the same mapping; do not leave the wave detached from the target. Place major camera travel and headline animation outside the feedback interval. On real UI footage, label illustrative overlays and retain visible proof of the actual response.

## Product adaptation

Choose shape language and direction from the meaning of the event. Activation may spread outward; an acknowledgement may return along a connection; a private state may deserve no ambient response. Do not prescribe a navigation strip, a falling droplet, a symbol grid, a fixed target count, or a rainbow sequence.

As tunable starting ranges, try local feedback around 60–140 ms, a compact response around 120–250 ms, and ambient travel around 350–700 ms. Reading load, action frequency, and product character determine the final timing. Keep the target more prominent than the field at every stage.

For reduced motion, retain the same immediate state feedback and omit traveling waves and particles. A brief local opacity change is enough. Avoid full-frame brightness alternation in all modes.

When a local feedback event needs auxiliary spatial or signal views, read [coupled feedback views](references/state-inspector.md). Bind the subject, parameter marker and signal head to one declared event state, and retain evidence labels and coordinate mappings.

A deforming local material can acknowledge an event while the semantic target and hit bounds remain stable. Follow the bounded-response and interruption rules in [propagation and state](references/propagation.md). Deformation never establishes physical accuracy or successful completion.

For local feedback carried by a target's surface or edge, read [boundary-local status feedback](references/boundary-feedback.md). Keep the contour, diffuse layer and content attached to the same target, and separate decorative activity from measured task progress.

## Design cyclic activity feedback

For compact loading motion, pending operations, rotating paths, linked oscillators, sequential highlights or wave-like activity, read [cyclic loading and state feedback](references/loading-loops.md). Use the existing event contract to define start, pending and terminal states. Keep an activity loop independent of measured progress.

Choose a mechanism from its meaning, then derive the head, heading, trail and attachments from one shared motion state. Preserve hinges, fixed lengths and linked endpoints, resolve front/back crossings, and inspect position and velocity on both sides of each smooth loop join. Use [cycle-motion.mjs](scripts/cycle-motion.mjs) for deterministic geometry and time-history sampling; the caller owns status, visibility and interruption.

Keep the status readable without movement. On completion, failure or cancellation, acknowledge the actual state immediately and settle from the current pose. Continuous activity belongs only to an active operation; idle controls remain calm.

## Resources

- [Propagation and state](references/propagation.md): causal timing, concurrency, helper API, and handoff checks.
- [Original neutral template](assets/templates/reference.svg): one possible event/response relationship; redesign the arrangement and symbols for the product.
- [Deterministic helpers](scripts/reactive-field.mjs): sample selection and bounded event waves without packages or internal animation state.

## Acceptance

- The response follows the event and starts at its actual origin.
- The selected state is readable without color and persists for the correct lifetime.
- The environment never overpowers the target or masks the product evidence.
- Repeated or overlapping events cannot accumulate unbounded intensity, particles or history samples.
- Connected geometry stays attached, and the head, trail and direction share one clock and path.
- Entry and exit have a known target and coordinate mapping. A pending loop has a continuous repeat and a bounded handoff when the actual operation ends.
- Reduced motion preserves the event's meaning and state.
- Another product would change the metaphor, symbols, or spatial behavior rather than only changing the accent color.
