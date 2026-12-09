# Performable interfaces

Turn interface objects into a space an actor can operate. Use this method when a brief joins product interaction, character performance and a continuous change from a flat interface to a dimensional stage. Design the product, cast, melody and action sequence for the current brief.

## Assign ownership

Compose [Character Performance](../../elastic-character-performance/REFERENCE.md) for intention and support, this spatial method for interface geometry and camera, and [Motion Sound Design](../../motion-sound-design/REFERENCE.md) for audible events and deliberate quiet. Give each property one owner. Use the existing `structure`, `character-action` and `sound-design` goals with inspected `interface-structure`, `character-plan` and `production-plan` inputs.

Distinguish a fictional product concept from captured software behavior in the production record. A rendered export notification shows the story's outcome; an operational application needs its own implementation and evidence.

## Build an action before a shot

Choose an operation whose state change can be seen: a button depresses, a step becomes active, a note is placed, a track fills or a file finishes exporting. Define the target object and resulting state before animating the actor.

- Keep object IDs, function, local position and semantic color stable.
- Separate editing from playback. A new note may be placed by a character and later played by the transport; already programmed notes can continue without another character contact.
- Give the actor readable preparation, contact and recovery. Use gaze, posture and secondary parts to express intention between larger moves.
- Choose camera movement from the current operation and its result. Keep contact in view and carry a recognizable object through changes of scale.
- Keep necessary labels attached to interface surfaces. Avoid persistent corner commentary, chapter counters and promotional slogans.
- Finish with the relevant output or changed state and enough time to inspect it.

## Preserve objects through the depth change

Author the flat and dimensional appearances from the same scene objects. A panel remains the panel; its note cells retain their centers, order, color and data. Change thickness, camera projection and lighting coherently instead of replacing the interface with an unrelated stage.

For a cell extruded along the panel's local normal, a useful construction is:

```text
height(t) = flat_height + depth_amount(t) * (raised_height - flat_height)
center_z(t) = panel_z + height(t) / 2
support_z(t) = panel_z + height(t)
```

Choose an easing function whose position and velocity meet the surrounding holds. Preserve the final flattened state when returning to the interface. Track labels, the playhead and selection marks in the same parent coordinate system; render their actual occlusion and depth where they are solid.

Solve support on the current surface. Store the contact point in the supporting object's local coordinates and transform it at the current time. A growing platform moves the grounded foot with it; a jump releases that support deliberately. Apply squash around the contact region so compression neither sinks the foot into the surface nor raises it above the top.

Keep face landmarks and accessories attached to the actor. Make shadow placement and softness agree with separation from the platform. A fixed prepainted shadow cannot describe a changing contact.

## Share the event clock

Store each decisive event once and let the actor, UI state, note, effects and camera consume its time. Record the visible contact frame and the sound's audible onset. Do not independently type the same time into separate animation and audio tracks.

A neutral project event can contain:

```json
{
  "id": "activate-step-3",
  "time": 2.5,
  "target": "step-3",
  "action": "press",
  "state_after": "active",
  "sound": "percussion-hit"
}
```

Extend project data with note, duration or contact anchor only when those fields drive real behavior. A cue file is a production input; render and inspect the resulting picture and sound.

Keep film time and transport time explicit. During a comic pause, decide whether transport stops or the arrangement merely becomes quiet. Derive the playhead, timer and scheduled notes from that same decision; film time continues so a blink or glance can still play. Preserve useful sound tails, then resume from the declared musical state. A fixed silent duration or a constant jump loop is not a reusable requirement.

## Direct material and rhythm

Choose surfaces that keep controls readable: broad lighting, useful contact shadows and restrained texture often serve this scene. Use the requested material grammar without making the reference's palette, mascot or instrument sequence compulsory.

Arrange contrasting actions: a short burst, a held reaction, a spatial reveal, a resolved result. Reserve secondary effects for meaningful feedback. Give deliberate quiet a performance and an audible change; avoid freezing the entire frame or filling every gap with music.

Build a short proof of the hardest transition before extending the film. Native 3D suits moving supports, changing camera angles and cast shadows. A 2.5D composite can serve a bounded view when its depth, occlusion and support data are sufficient. The source film does not identify its authoring software.

## Inspect the encoded result

Review the whole composition first, then contacts at delivery size. Inspect continuous passages for these risks:

| Passage | What to verify |
| --- | --- |
| First contact | Foot meets the visible target; depression and audible onset follow the shared event. |
| Repeated performance | New state remains visible; editing and scheduled playback stay distinguishable. |
| Deliberate pause | The actor remains alive; playhead, timer and sound obey the chosen transport behavior. |
| Flat-to-depth handoff | Object centers and semantic identities remain continuous; support follows current geometry. |
| Result and return | Final state matches the operation; output stays readable; music tail completes. |

Check the encoded film at normal speed, muted and with sound. Frame samples establish their sampled appearance; timestamps and audio measurements establish their measured scope. Record playback and listening separately, and leave them pending until performed. Correct clipping, floating contacts, discontinuous camera changes and audio masking before a positive finished-film claim.

Keep source-specific screenshots, music and characters outside the reusable package. Retain shared event data and scene implementation in the project so a new subject can use the method without inheriting the reference's storyboard.
