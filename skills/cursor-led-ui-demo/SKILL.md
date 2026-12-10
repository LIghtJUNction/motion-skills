---
name: cursor-led-ui-demo
description: Choreograph readable product interface demonstrations through purposeful cursor travel, dwell, activation, visible state changes, and detail-to-context reframing. Use for software launches, multi-feature tours, stepped UI feedback, hover disclosures, menus, selection flows, and workflow proof. Derive every move from the actual interface and user task; avoid generic clicking tours, invented capabilities, and fixed camera templates.
---

# Cursor Led UI Demo

Make the interface's response explain the product. Give the viewer a clear target, a visible action, and enough time to inspect its consequence.

## Plan from the task

1. Choose the smallest meaningful user task that demonstrates the promise. Read the real interface and verify the starting state, available action, expected response, and final state.
2. Identify the exact control and the visible evidence of success. A hover tooltip reveals information; an activation changes state. Keep those causal roles distinct.
3. Select a capture mode: real recording, faithful reconstruction, or illustrative concept. Label reconstructions and concepts when viewers could mistake them for implemented behavior. Preserve measured latency if speed is part of the claim.
4. Set a crop that contains the action and its result. Reserve space for menus before they open. Choose the shot's palette, scale, and framing from the product instead of recoloring every interface into the same aesthetic.

Read [references/choreography.md](references/choreography.md) for cursor, overlay, and camera rules.

Read [interface focus and editorial release](references/focus-lighting.md) when attached emphasis becomes a separate transition cue. Keep the product state and the detached decoration under distinct owners.

For a filmed hand or device, read [filmed interaction and output evidence](references/filmed-interaction.md). Preserve action-to-response timing, physical occlusion and content identity when a screen view becomes the result. It also supplies generic production prompts and a private-reference extraction prompt.

For a tour of related tasks, read [cut a feature tour around one task](references/feature-tour.md). Give each return a different question and preserve a visible landmark between the action and its output. Use `planFeatureCuts` from the [helper API](references/helper-api.md#protect-the-result-between-cuts) when several shots compete for reading time.

For 抽帧交互、低帧率交互 or direct manipulation with hand-drawn feedback, read [smooth control with stepped drawing](references/stepped-feedback.md). Use `reactionTicks` to pause motion-driven redraws at rest. Keep tracking, focus and value changes independent of the drawing rate.

## Choreograph causality

1. Establish a readable state and orient the viewer with the actual target's surroundings.
2. Move the pointer along a deliberate path. Slow at the target, then dwell; do not activate during unresolved travel. Avoid unnecessary detours and decorative circles.
3. Show the correct affordance: pointer, hand, text caret, or touch marker as appropriate. Use a restrained activation cue only when it helps locate the event.
4. Show the response at its actual causal moment. Anchor disclosures to their trigger; keep menus, tooltips, selections, loading states, and focus changes internally consistent.
5. Move the pointer away from the new information and hold. Do not cover the result with the cursor, a click halo, or a caption.
6. Show the changed underlying interface after transient overlays close. Return to broader context if the audience needs to know where the action lives. End when the task's result is understood, not after a fixed number of clicks.

## Timing and camera

Treat these as tunable starting ranges, then adjust for target distance, language, content density, and actual product timing:

| Motion | Suggested starting range |
| --- | --- |
| Purposeful pointer travel | 0.25–0.65 s |
| Pre-activation dwell | 0.15–0.40 s |
| Decorative disclosure transition | 0.10–0.22 s |
| Reading hold after the response | 0.8–2.4 s, longer for dense content |
| Detail/context reframing | 0.35–0.80 s |

Keep the camera still during precise targeting and essential reading. A deliberate pullback can connect a detail to its surrounding workflow. Do not make the camera chase every cursor motion. Apply the same content-to-screen transform to the interface, pointer, target highlight, and attached annotations.

## Composition handoff

| Field | Required meaning |
| --- | --- |
| `clock` | Presentation seconds and any mapping to source recording time. |
| `units` | Source coordinate space, viewport dimensions, crop, and scale. |
| `focalObject` | Specific control and the state change proving the task. |
| `entry` / `exit` | Interface state, pointer anchor, focus, open overlays, and camera transform. |
| `readingHold` | Interval with the outcome readable and unobstructed. |
| `evidence` | Recorded/reconstructed/illustrative and whether any displayed timing is measured. |

Pass the final interface anchor to a spatial transition only after the useful action is understood. Use a synchronized comparison when the message depends on a measured speed or resource difference. Give one skill ownership of the camera and another ownership of captions; do not let both animate the same transform.

## Resources and acceptance

- Use [the neutral composition study](assets/templates/reference.svg) for target/overlay spacing. Redesign it for the actual task; its content slots and arrangement are not a storyboard.
- Use the pure functions in [scripts/ui-demo.mjs](scripts/ui-demo.mjs) with the signatures in [references/helper-api.md](references/helper-api.md). They animate explanatory graphics; they do not execute clicks or prove a feature works.
- Verify target arrival, activation, first response, settled response, and overlay dismissal frame by frame. Check exact boundary frames and the smallest delivery size.
- Reject cursor drift during zoom, impossible hover behavior, clipped disclosures, incorrect focus, inconsistent reflow, unexplained latency edits, and effects that obscure the result. Keep the full sequence understandable without sound.
