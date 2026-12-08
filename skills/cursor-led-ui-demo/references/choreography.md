# Interface choreography

## Choose evidence before effects

Write each beat as `state → target → event → response → readable result`. Bind it to the real product's information architecture. A sequence that demonstrates searching should show the query and resulting retrieval; a sequence that demonstrates organization should show the changed organization. Do not tour unrelated controls to fill time.

Prefer the shortest set of actions that proves the claim. Retain the state before an action when the change would otherwise be ambiguous. If evidence is missing, create an explicitly illustrative sequence or request the necessary asset; never invent a successful interaction and present it as a recording.

## Cursor movement

Use a continuous path with an arrival dwell. Make travel decelerate toward a target without bouncing across it. A shallow curve may avoid covering important content; a straight path is often clearer. Slow only where viewers need to recognize a choice.

Keep pointer size stable in final-screen pixels unless the product capture includes a deliberate accessibility size. It should be easy to find without masking the control. Anchor the hotspot, not the graphic's center, to the activation point. During camera changes, transform the hotspot with the interface and render the pointer glyph around that projected point.

Do not draw a second pointer over an unremoved recorded pointer. For touch-first demonstrations, use touch feedback and real touch semantics; do not add hover-only behavior. For keyboard-driven workflows, let focus and selection show the interaction instead of adding unnecessary clicks.

## Separate hover, activation, and state change

- Hover a target long enough to reveal the product's disclosure, then let viewers read it.
- Change the cursor glyph only when the actual target affordance changes.
- An activation cue may locate the click but must not replace the product response.
- Keep the response's timing honest when claiming speed. If idle time is trimmed, indicate the edit and do not imply a latency measurement.
- Keep failure, loading, empty, and partial states consistent with the demonstrated action.

Use actual recordings when measuring responsiveness. A reconstruction may simplify surrounding content, but it must not silently improve the product's real behavior. Mark any invented data or unimplemented concept at the appropriate level.

## Disclosures and reflow

Anchor a tooltip or popover to its source control. Reserve room in the crop before it opens. Keep the anchor stationary through the opening transition. A transform-origin near the anchor makes a short scale/opacity entrance coherent; avoid springing through the target or the pointer.

Dismiss temporary overlays before demonstrating the underlying changed state. Where a list gains or loses an item, show the resulting order, count, and selection. Animate movement only if the product does so, or mark the reconstruction clearly. A preserved item identity helps the viewer understand reflow better than a decorative whole-screen cut.

Do not stack multiple disclosures into an unreadable cascade. Reveal one consequence, hold it, then move. Keep captions outside the active target and expected disclosure area.

## Detail and context

Choose among three camera strategies from the task:

| Need | Camera strategy |
| --- | --- |
| One localized setting | Stable detail view; return to context only if location needs explanation. |
| Consequence elsewhere in the interface | Establish both areas, perform the action, then guide attention to the result. |
| Multi-step workflow across views | Preserve a recognizable anchor at each reframe; settle before targeting again. |

Avoid continuous zoom merely to make a static recording look animated. Reframing has a purpose: finding the target, seeing the consequence, or recovering context. During essential reading, stop camera and pointer movement together.

Express geometry in source coordinates and project all attached graphics through one transform. For vertical delivery, refilm or compose an intentional detail view with enough context; do not shrink the entire desktop into a phone-width thumbnail.

## Reading and audio

Hold the settled result, not just the animated entrance. Allocate time from actual text length and audience familiarity, and review at final size. A mute viewer must identify the action and its outcome. If sound is included, let a few actual events determine the cues; avoid a constant click track or implying events that did not occur.

## Frame-level acceptance

Inspect the frame before target arrival, at arrival, at activation, at first response, after settling, and after dismissal. Confirm that the pointer remains on the intended hit area, the response happens after its trigger, overlays remain inside the crop, focus matches the input method, and the final state matches the next shot's entry contract.
