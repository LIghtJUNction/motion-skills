---
name: selection-reel-handoff
description: Show an ordered set of meaningful candidates passing through a fixed selection aperture, then carry the chosen object into its next action with the same identity and pose. Use for category selection, symbolic operations or material choices when the choice explains what follows. Derive candidates, layout, timing and destination from the product; omit decorative roulette, cosmetic reskins and unsupported claims of real selection.
---

# Selection Reel Handoff

Make a choice understandable by keeping its aperture fixed, settling on a named candidate, and moving that same object into the next explanatory scene. Keep the selection state independent of the visual movement.

## Design the choice

1. Identify the audience's question, the available candidates, the reason one is selected, and the next action it enables. Bind actual selections to recorded events. Mark an authored example as illustrative; animation alone does not establish that a real operation ran.
2. Compare different ways to explain the choice: a stable list, an ordered reel, or a spatial comparison. Use the reel only when passing alternatives makes the eventual choice clearer. Omit it for an urgent status message or a comparison that requires simultaneous inspection of every option.
3. Give every candidate a unique stable ID and a label with one meaning. Derive the icon, swatch or glyph from that meaning. Choose order, axis, aperture position, number of visible neighbors, camera, rhythm and destination for this subject.
4. Plan the downstream use before the entrance. The selected object should become an operator, material, instrument or other meaningful part of the explanation. Avoid an obligatory logo flight or a generic badge ending.
5. Compare the result with the neutral study and accessible recent work. Change the argument, subject, spatial organization and rhythm for the brief. Replacing names, colors or symbols within an unchanged film fails the product-substitution check.

## State and ownership

Use one absolute clock in seconds and one declared drawing coordinate system. Preserve the same ID and content renderer across four states:

| State | Required behavior |
| --- | --- |
| Explore | Move candidates through a fixed aperture. A nearby candidate can be a preview; it is not yet a committed selection. |
| Settle | End the track exactly on the chosen index. Present its matching label and provide a readable hold. |
| Transfer | Remove the chosen object from the reel at the moment the destination layer takes ownership. Begin from its exact aperture pose. |
| Use | Finish at a stable destination pose. Let the next scene use the selected ID and keep its meaning intact. |

The foreground object has one owner at every time. A duplicated icon hidden under a crossfade can produce a double edge or a one-frame jump; transfer the pose explicitly. Keep the selection label synchronized with the object, and hide an intermediate label when it is too far from its settled position to read.

## Build and inspect

1. Author all candidate content and the final composition before animating the track. Keep text shaping, intrinsic dimensions and label width under the project's control.
2. Establish a settled entry, bounded travel, a sharp selection hold and a settled exit. Choose timing from reading load and candidate complexity. As tunable starting values, try a 0.8–2.4 s sweep, a 0.5–1.0 s final selection hold, and a 0.4–0.9 s transfer. These are design examples, not measured human reading thresholds.
3. Sample [the deterministic helper](scripts/selection-reel.mjs). It returns poses and IDs; draw the actual candidates yourself. It supplies no product layout, card design, camera, audio or claims.
4. Clip the nonselected candidates to an explicit reel region. Fade, scale or defocus peripheral candidates only enough to establish focus. Keep the selected object fully sharp and readable.
5. Start the next action after the object reaches its intended destination. If another skill controls that action, pass the selected ID, label and final screen pose. Keep any mapping from that ID to real behavior explicit.
6. Inspect the complete rendered timeline and consecutive frames at settle, transfer start and transfer end. Check labels at the smallest delivery size, including icons whose meaning depends on fine strokes.

Read [identity, geometry and API](references/mechanism.md) for the helper contract and interrupted-playback limits. The [neutral SVG study](assets/templates/reference.svg) explains ownership and continuity; design a new composition for each brief.

## Reduced motion

Show the chosen candidate directly at the aperture, retain the same selection hold, then switch to the destination without travel or scale motion. A short opacity fade may bridge the editorial cut. Preserve the chosen ID and downstream meaning. The helper's `reducedMotion` mode returns the fixed selection until transfer starts, then the fixed destination; it does not simulate an intermediate position.

## Acceptance

- The available choices and the selected result have a purpose grounded in the subject.
- With branding hidden, the choice and downstream action still explain this subject. Revise an interchangeable film before export.
- Every readable candidate label agrees with its ID. The committed ID never changes after settling.
- The selected object has exactly one visible owner during transfer, and its position and scale are continuous at both transfer boundaries in full-motion mode.
- Peripheral movement does not obscure the selection hold or destination action.
- Actual events, illustrative choices and decorative movement are labeled honestly; no invented success or comparison metric appears.
- The complete encoded result is inspected at delivery speed and size. Numerical tests support geometry and identity; they do not grant creative or human approval.
