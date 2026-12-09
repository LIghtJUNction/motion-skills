# Performable interfaces

Use interface objects as surfaces an actor can operate when the brief benefits from character action and a visible state change. Transfer the relationship between intention, contact, system response and feedback. Choose the application, subject, objective and narrative independently; this method prescribes no scene order or required representation change.

## Author a distinct premise

Before arranging shots, state what the actor wants, which operation changes the relevant state, what makes that action worth watching, and which consequence matters to the viewer. Derive those decisions from the new brief. A shared event clock or persistent object identity can support many different premises.

For reference-led work, apply [reference abstraction](../../../../references/originality.md#reference-abstraction). Compare storyboards after removing names, colors and asset identities. If action roles, turning points and the ending still map one-to-one, rebuild the scene logic; a new cast or score alone does not establish a new concept. Preserve explicitly requested style grammar while authoring the choices left open by the brief.

## Assign ownership

Compose [Character Performance](../../elastic-character-performance/REFERENCE.md) for intention and support, this spatial method for interface geometry and camera, and [Motion Sound Design](../../motion-sound-design/REFERENCE.md) when audible behavior contributes. Give each property one owner. Use the relevant `structure`, `character-action` and `sound-design` goals with inspected `interface-structure`, `character-plan` and `production-plan` inputs.

Distinguish a fictional product concept from captured software behavior in the production record. A rendered state change illustrates an outcome; an operational application needs its own implementation and evidence.

## Build an action before a shot

Choose an operation whose state change can be seen and matters to the current task. Define the target object, state before contact, action and resulting state before animating the actor.

- Keep object IDs, function, local position and semantic color stable.
- Separate an immediate edit from any later scheduled execution. Previously scheduled events can continue without another character contact when the scene model calls for it.
- Give the actor readable intention, preparation, contact and recovery. Change gaze, effort and response with the target and circumstance. A shared support constraint does not prescribe a repeated motion curve or reaction.
- Choose framing and camera movement from the current operation and its consequence. Keep the decisive contact readable; carry a recognizable object through any changes of scale.
- Keep necessary labels attached to interface surfaces. Avoid persistent corner commentary, chapter counters and promotional slogans.
- Give the relevant changed state enough time to be inspected wherever it belongs in the authored story.

## Preserve objects through representation changes

When changing representation, derive both appearances from the same scene objects and state. Preserve semantic identity, local relationships and data while changing geometry, projection or lighting coherently. Choose the transformation because it reveals something useful about the operation.

If changing thickness along a panel's local normal serves that relationship, a useful construction is:

```text
height(t) = flat_height + depth_amount(t) * (raised_height - flat_height)
center_z(t) = panel_z + height(t) / 2
support_z(t) = panel_z + height(t)
```

Choose an easing function whose position and velocity meet the surrounding motion or holds. If a later view changes the representation again, carry the current data and edited state into it. Keep labels, indicators and selection marks in the appropriate parent coordinate system; render their actual occlusion and depth where they are solid. This construction supplies support geometry, not a required transformation or return shot.

Solve support on the current surface. Store the contact point in the supporting object's local coordinates and transform it at the current time. A growing platform moves the grounded foot with it; a jump releases that support deliberately. Apply squash around the contact region so compression neither sinks the foot into the surface nor raises it above the top.

Keep face landmarks and accessories attached to the actor. Make shadow placement and softness agree with separation from the platform. A fixed prepainted shadow cannot describe a changing contact.

## Share the event clock

Store each decisive event once and let the actor, UI state, effects, camera and any sound consume its time. Record the visible contact frame and, when present, the sound's audible onset. Do not independently type the same time into separate animation and audio tracks.

A neutral project event can contain:

```json
{
  "id": "engage-control",
  "time": 2.5,
  "target": "control-a",
  "action": "press",
  "state_after": "active",
  "sound": "contact-accent"
}
```

Extend project data with duration, execution parameters or contact anchors only when those fields drive real behavior. Omit sound when the event has no audible role. A cue file is a production input; render and inspect the resulting picture and sound.

Keep film time and any execution clock explicit. If an action pauses scheduled execution, changes speed or only changes audible layers, declare which state continues. Derive timers, indicators, scheduled events and sound tails from that decision while film time continues. Select such behavior only when it serves the new action; it supplies no compulsory dramatic break.

## Direct material and rhythm

Choose surfaces and lighting that keep the actor, contact and controls readable. Judge edge treatment, value separation, material response, contact shadows and occlusion in the actual image. Use the requested material grammar while inventing the subject and composition.

Derive rhythm from intention, difficulty, effort and changed state. Vary movement and stillness where they clarify those differences, and reserve secondary effects for meaningful feedback. A repeated action may share contact constraints while changing preparation and response. A sustained action or held state can remain expressive without adding an obligatory reaction or effect.

Before extending the film, render a representative whole frame and a short proof of the hardest continuous action with the intended subject and environment. Inspect both at delivery size: does framing emphasize the action, does the scene have the required depth and surface finish, and can the actor's intention be read? A close contact crop cannot establish the whole image's quality.

Native 3D can support moving surfaces, changing camera angles and cast shadows. A 2.5D composite can serve a bounded view when its depth, occlusion and support data are sufficient. Verify the active renderer's actual support for the lights, material nodes, transparency, shadows and camera effects being used; configured but inactive features supply no rendered evidence. Choose or adapt the implementation to meet the target. Distinguish a proposed reconstruction route from verified evidence of a reference's authoring software.

## Inspect the encoded result

Review the whole composition first, then contacts at delivery size. Select checks from the actions actually authored; these review scopes are not a shot sequence:

| Review scope | What to verify |
| --- | --- |
| Action and feedback | Contact meets the visible target; state changes and any audible anchor follow the intended cause. |
| Acting and framing | Gaze, preparation, effort and response express the objective; the whole composition directs attention to the relevant action. |
| Persistent state | Edits remain visible; later execution follows the declared state and clock. |
| Contact and representation | Support follows current geometry; object identity and attached indicators survive any chosen transformation. |
| Visual finish | The active rendering path produces the intended surface response, edge hierarchy, depth and contact cues. |
| Consequence and sound | The changed state matches the operation and remains readable; any intended sound tail completes. |

Check the encoded film at normal speed, muted and with any requested sound. Frame samples establish their sampled appearance; timestamps and audio measurements establish their measured scope. Record creative review, technical checks, playback, listening and owner decision separately, leaving unperformed scopes pending. Correct clipping, floating contacts, discontinuous camera changes and audio masking before a positive finished-film claim. A defect correction does not establish originality, visual finish or expressive performance; an owner-rejected result remains rejected and not recommendable despite technical passes.

Keep source-specific media, identifying descriptions and storyboard correspondence in private analysis under the reference boundary. Retain independently authored event data and scene implementation in the project. Reusable skills contain generic relationships and their limits so a new subject can use the method without inheriting a reference's premise or storyboard.
