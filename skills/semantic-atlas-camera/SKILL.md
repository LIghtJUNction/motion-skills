---
name: semantic-atlas-camera
description: Direct a stable spatial map of related product mechanisms through overview and focused detail views while preserving object identity and readable context. Use when dependencies, locations, stages, or meaningful capability relationships help explain the product. Reject arbitrary feature-card grids, single-action bumpers, and maps whose arrangement conveys no information. Derive the map, path, and pacing from the product; never reuse a fixed tour.
---

# Semantic Atlas Camera

Make the viewer understand where each detail belongs. Treat the map as a representation of real relationships and the camera as a guide to the evidence.

## Build from the product

1. Identify the audience's question, the product claim, and the evidence that can answer it. State what proximity, direction, size, and connections mean. Remove visual relationships that imply facts the product does not support.
2. Choose the arrangement from that meaning: a dependency graph, physical map, stages, nested regions, or another justified structure. Do not begin with a grid or a required number of panels.
3. Assign persistent IDs and world-space bounds to the necessary entities. Separate labels that must stay readable from optional background context.
4. Select a focus path that follows the explanation. Skip irrelevant entities. Use an overview only where it helps orientation or synthesis; it is not a compulsory opening or ending.
5. Fit each target to the safe viewport. Move one global camera, keep shared objects in the same world positions, and settle before detailed local animation starts. Read [camera and handoff](references/camera.md) for the coordinate convention and helper API. For parent/child views and aligned detail representations, read [nested region handoff](references/nested-region-handoff.md).
6. For a mechanism within a focus window, read [causal construction](references/causal-construction.md). Animate a truthful state transition while the camera holds. Do not turn every item into the same cube, particle field, or rotating diagram.
7. Hold the result long enough to identify both the change and its meaning. Choose the next camera state from the next explanatory need.

## Composition contract

Use the production's shared clock in seconds. Record the scene start and end times, world-to-screen transform, safe viewport, current `focusId`, target bounds, and entry/exit state. Declare camera ownership once.

- **Consume:** product relationship model, named evidence, brand tokens, focus path, viewport, and global timeline.
- **Own:** global camera translation/scale, context emphasis, and readable focus windows.
- **Yield:** stable entry/exit camera states, persistent focal identity, and named time windows for local effects.

Hand the same coordinates and object ID to the next skill. If the next scene uses another coordinate system, define the mapping before the cut. Keep the camera settled while an interaction or causal change needs attention. Do not combine a map move with a major text reveal, another camera owner, or a broad field burst in the same reading interval.

## Navigate a spoken explanation

Read [narrated navigation](references/narrated-navigation.md) when voice leads an educational or evidence-led passage. Move between persistent targets according to the explanation, settle before a mechanism or comparison needs attention, and keep short screen-space statements separate from world-space labels. Share the selected voice take's verified phrase and stress events with picture; preserve time to read the completed evidence.

## Adaptation and restraint

Treat travel of roughly 0.35–0.8 seconds and detail holds of roughly 1.5–5 seconds as starting ranges, not a cadence. Recalculate them for reading load, distance, aspect ratio, and audience. Tune scale, palette, geometry, and route to the product. Compare the proposed scene against the most recent work: changing only text or color does not create a new concept.

For reduced motion, keep the map stationary and switch emphasis locally, or use a short fade between settled views. Preserve the same labels and sequence of evidence. Do not remove the explanation along with the movement.

## Resources

- [Camera and handoff reference](references/camera.md): framing, timing, API, and transition checks.
- [Registered inspection windows](references/registered-inspection-window.md): correlate alternate representations while separating window position, selection and annotation.
- [Causal construction reference](references/causal-construction.md): explain a local mechanism through one meaningful variable and its invariants.
- [Registered relief maps](references/registered-relief-map.md): align map imagery, height and surface anchors while keeping their evidence and edition identities distinct.
- [Progressive scale reference](references/progressive-scale.md): explain a local construction rule, then preserve identities while revealing the larger structure.
- [Original neutral template](assets/templates/reference.svg): demonstrate focus hierarchy, not a storyboard or a required map shape.
- [Deterministic camera helpers](scripts/atlas-camera.mjs): fit bounds, sample a camera, and project points without renderer dependencies.

## Acceptance

- The layout explains a relationship that can be stated in one plain sentence.
- A detail retains its identity and position when the view changes.
- Essential labels fit the delivery crop and remain readable during their reading interval.
- The camera reaches a stable state before the local proof begins.
- The final handoff has finite coordinates, positive scale, a known focal identity, and no frame jump.
- A product with different relationships would produce a different structure and focus path.
