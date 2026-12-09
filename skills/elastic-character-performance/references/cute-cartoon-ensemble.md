# Cute Cartoon Ensembles

Build a performance in which each character has a reason to move and notices the others.
Use this guide for cute anime, chibi, cartoon, mascot, and creature ensembles with successive entrances or shared choreography.
Adapt the visual language and movement to the brief; the example cast and timing below are optional starting points.

Contents: [direction](#define-the-performance), [production method](#choose-a-production-method), [poses](#build-readable-poses), [timing](#organize-time-at-three-levels), [action score](#write-the-choreography-score), [entrances](#choreograph-successive-entrances), [acting](#coordinate-gaze-face-and-body), [contacts](#support-the-body-through-its-contacts), [overlap](#add-overlap-without-constant-wobble), [ensemble](#coordinate-the-ensemble), [framing](#frame-the-performance), [review](#produce-and-inspect), [audio](#check-the-actual-audio), [prompts](#original-production-prompts), [rework](#return-the-work-for-revision-when), [delivery](#deliver-the-finished-work).
Keep polished chibi art when requested: large heads, compact bodies, expressive animal ears, layered costumes, and detailed faces can all support the performance.

## Define the performance

Write a one-sentence premise before designing movements.
Name what changes when the next character arrives: confidence, formation, attention, or a shared game.
Give the ending a small payoff that follows from those relationships.

Make a compact cast sheet with these fields:

- Identity: silhouette, proportions, colors, costume, and identifying features.
- Temperament: one readable trait expressed through movement.
- Intention: what the character wants during this phrase.
- Signature: a distinctive entrance or gesture, beyond a different color.
- Relationship: whom the character watches, invites, copies, surprises, or helps when the premise uses an exchange.
- Mobility: joints, flexible parts, contact surfaces, and permitted deformations.

Keep the cast small enough for each personality to be readable on the delivery screen.
Start with two or three performers when a larger cast would weaken the acting.
Choose original characters and choreography appropriate to the brief.

Inspect decoded picture before trusting descriptions or generation metadata.
Metadata can describe a proposed treatment without matching the visible result.
Keep reference-specific observations private, separate sampled-frame findings from playback and listening, and publish only independently written methods.

## Choose a production method

Select the method that can actually produce the required body performance.
Make one short entrance before committing to the full sequence.

| Method | Use when | Required capability |
| --- | --- | --- |
| Drawn 2D animation | Silhouette changes, expressive poses, or graphic deformation matter most | Draw or generate consistent key poses and usable intermediate drawings |
| Rigged 2D animation | A reusable cast performs within a defined range of views | Independent joints, face controls, deformation, and pose-dependent layer order |
| Rigged 3D animation | Turns, depth, floor contacts, or changing formations need spatial consistency | Stable character models, joint controls, contact handling, and expressive posing |
| Available image-to-video | A verified tool can preserve the cast while producing continuous local motion | Inspect generated movement and regenerate or edit failed passages |

Use generated character art as design material until it supports the selected animation method.
For an articulated dance brief, treat whole-illustration translation, tilt, and scale as blocking; complete local body motion before presenting the requested performance as finished.
Use [character direction](character-direction.md), the [contact helper](contact-api.md), and [time-sampled springs](closed-form-motion.md) where their contracts fit the chosen method.
Do not describe a prompt, unexecuted render, or uninspected generated clip as completed video.

## Build readable poses

Design a small set of strong poses before adding interpolation.
For each action, identify preparation, push or pull, main gesture, contact or arrival, and recovery.
Add intermediate poses that explain how the body moves between them.

Separate the head, torso, arms, legs, feet, eyes, and mouth where the character design supports them.
Give elbows, wrists, knees, and ankles a purpose in the action.
For creatures with different anatomy, define equivalent articulation and support points.

Keep the action readable as a silhouette.
Move a hand outside the torso when an important gesture would otherwise disappear.
Reserve facial detail for emotions that remain visible at the intended output size.

Preserve character identity during deformation.
Keep recognizable proportions and facial relationships while using compression and extension to express effort.
Control facial deformation separately when a whole-body scale would crush the eyes or mouth.
Retain intentional costume layers, hair shapes, accessories, and subtle expressions; simplify only details that lose readability at the delivery size.

## Organize time at three levels

Use beats, phrases, and actions for different decisions.
Mark the actual audio before using a tempo estimate to drive motion.

| Level | Decide | Example |
| --- | --- | --- |
| Beat | Shared accents and contact moments | A landing, clap, or head accent meets a selected pulse |
| Phrase | A change in attention, formation, or emotional state | A newcomer joins and the group makes room |
| Action | The internal sequence of one movement | Look, prepare, step, settle, then acknowledge a partner |

Plan action preparation before the target beat and recovery after it.
Avoid restarting every motion on every beat; let the body carry momentum across the phrase.
Use a clear pose or brief quiet moment to make the next accent readable.

Treat timing values as rehearsal settings, then inspect the result.
At 30 fps, try 4–8 frames for a small preparation, 2–4 frames of gaze lead, and 6–10 frames of landing recovery.
Scale timing with the action, character, tempo, and actual frame rate rather than preserving those frame counts mechanically.

## Write the choreography score

Keep the score beside the production project, linked to the [shared production plan](../../motion-skills/references/production-plan.md) through stable event IDs.
Use absolute seconds from the film origin; retain beat indices as annotations.
For a verified constant tempo, map a zero-based beat with `seconds = firstBeatSeconds + beat * 60 / bpm`.
For changing tempo or a loose performance, use inspected audio landmarks instead of extending one BPM across the whole film.

| Record | Required decisions |
| --- | --- |
| Phrase | Start/end, attention owner, participating actors, formation and changed emotional state |
| Actor action | Actor ID, intention, initial pose, preparation, accent time, recovery, outgoing pose and gaze target |
| Contact | Effector, support ID, anchor in that support's coordinates, start/end, and fixed, rolling, pivoting or intentionally sliding behavior |
| Secondary part | Driving action, permitted delay, amplitude limit and settling behavior |
| Partner response | Initiator event, receiving actor, visible cue and response time when an exchange is used |
| Inspection | Critical event, required framing, expected relationship and actual review status |

Derive picture and sound cues from those event IDs, and carry the outgoing state into the next action.
The score records direction; the scene, rig or generation workflow must implement it.
The plan compiler does not create poses, execute choreography or certify the result merely because event times are valid.

## Choreograph successive entrances

Give each entrance its own intention and physical route.
Examples include a cautious peek followed by steps, an eager hop, or a confident turn that needs a playful recovery.
Choose distinct movement ideas instead of replaying one entrance with a time offset.

Make the arrival affect the existing performers.
They can look toward it, make space, offer a cue, or briefly change their own movement.
Keep supporting reactions smaller while the newcomer holds attention.

Connect arrival to the shared choreography through an explicit transition.
Let the newcomer find a partner or settle into the rhythm before joining the next suitable accent.
Maintain active supporting behavior while another performer enters.

Keep the entrance and final formation physically compatible.
Check that paths do not pass through other bodies and that stopping does not create a sudden position jump.
Use the intended final pose as the start of the next action.

## Coordinate gaze, face, and body

Choose a gaze target for every meaningful event.
Targets can include a partner, a landing place, a prop, or the viewer.
Move the pupils toward the target, then let the head and body respond when the action calls for it.

Choose which body part leads each action.
A curious look can begin with the eyes and head; a forceful step may begin through the supporting leg and pelvis.
Offset head, chest, and pelvis to express that cause instead of giving every action the same delay chain.

Make expressions respond to events.
Use recognition, concentration, relief, amusement, or embarrassment when the story supplies a reason.
Coordinate mouth, cheeks, eyelids, and brows within the limits of the design.

Place blinks where they support attention shifts or acting.
Avoid making periodic blinking the only facial performance.
Keep expressions legible through transitions rather than snapping between unrelated face presets.

## Support the body through its contacts

Record which foot or other surface supports the body during each action.
For a stationary floor, keep a planted contact stable in world space.
For a moving support, retain the contact in that support's local coordinates and derive its current world position from the support transform.
Let the heel lift and the ankle rotate around an appropriate contact point when the step requires foot roll.

Coordinate support with the pelvis, torso, and limbs.
Prepare the transfer of weight before lifting the departing foot.
Allow deliberate dynamic leaning while keeping the push, momentum, and recovery understandable.

Give jumps separate takeoff, airborne, and landing behavior.
Show a readable push from the floor, an airborne arc, and a recovery through the body after contact.
Match the contact shadow and floor relationship to the body position.

Inspect foot sliding, penetration, joint overextension, and unwanted contact changes.
For a tight final crop, render an additional wider diagnostic view when the animation system supports it.
For generated footage, inspect the visible anatomy and movement; obtain a wider diagnostic take when needed rather than claiming hidden contacts were verified.

## Add overlap without constant wobble

Drive ears, tails, hair, sleeves, and accessories from the main action.
Let flexible parts trail a turn, continue briefly after the body stops, and then settle.
Use different responses for soft fabric, floppy ears, stiff accessories, and heavier parts.

Use spring helpers for suitable follow-through, with controlled amplitude and decay.
Check that the helper produces no unwanted overshoot through the face, floor, or neighboring character.
Stop secondary motion when its energy or acting purpose has ended.

Keep held poses alive through breathing, attention, or the final settling of an action.
Use restrained movement; a readable hold can be expressive without making every part oscillate.
Reject accidental frozen intervals between entrance, dance, reaction, and ending.

## Coordinate the ensemble

Share important accents while preserving individual performances.
Give characters different gesture shapes, effort, expression, and recovery according to their temperament.
Use small timing offsets for noncritical details while keeping deliberate unison moments clear.

Design readable exchanges when the premise calls for a relationship between performers.
Establish an initiator, a visible signal, and a response that occurs after the signal.
Use gaze, a gesture, a pause, or a change of space to make that connection understandable; avoid inserting a fixed interaction quota into every dance.

Manage attention across the phrase.
Let one action dominate when it introduces an idea, then return attention to the group for the shared payoff.
Reduce competing motion instead of covering it with flashes or camera movement.

## Frame the performance

Choose framing from the intended action.
Use full-body views for footwork, jumps, and formation changes; use medium or closer views for faces and small exchanges.
Maintain an additional contact view during diagnosis when the final framing hides relevant support.

Keep important gestures and identifying features inside the delivery safe area.
Check silhouettes and facial readability on the actual target aspect ratio and screen size.
Add camera movement after the fixed-camera performance reads clearly.

## Produce and inspect

1. Write the premise, cast sheet, and phrase-level performance plan.
2. Establish the visual design and the controls required by the chosen method.
3. Produce a short entrance with local body motion, recovery, and a reaction.
4. Inspect it at normal speed before extending the cast or duration.
5. Build the ensemble around shared accents and character-specific transitions.
6. Add expressions, overlap, sound, and restrained finishing effects.
7. Review the exported clip at delivery size and revise failed passages.

Review once without audio to inspect acting, and with audio when a soundtrack belongs to the brief.
Use slower playback for contacts and transitions, then return to normal speed for timing decisions.
Inspect a version without decorative effects when they obscure the body performance.

## Check the actual audio

Check the exported file for an audio stream, intended duration, clipping, unexpected silence, and audible edit seams.
Listen to the final mix at a practical volume and confirm selected accents against visible actions.
Use original, supplied, or appropriately licensed audio and record its provenance in the production materials.
If playback or audio inspection is unavailable, state that limit and avoid claiming that the mix was heard or its synchronization approved.
For a deliberately silent brief, confirm the absence of an unintended soundtrack.

## Original production prompts

Adapt these prompts to the selected tool and its supported controls.
Pair them with the cast sheet, key poses, and timing plan; inspect the resulting footage.

**Entrance study:** Create a four-second 2D cartoon performance of an original small moss-green dragon wearing an apricot neckerchief. In a simple sunlit rehearsal room, it notices a friend beside the performance area, looks toward them, prepares a small step, enters with articulated legs and arms, settles its weight, and gives an eager wave. Keep its face, costume, and proportions consistent. Show independent eyes, head, torso, elbows, knees, and feet. Let its soft tail follow the body and settle. Keep the camera steady and show enough of the body to inspect the step. Produce continuous movement through preparation, entry, recovery, and acknowledgement.

**Anime ensemble phrase:** Animate an original chibi ensemble of city couriers after their last delivery. Design their silhouettes, everyday uniforms, hair, and expressions as polished character art. One confidently marks a rhythm with a finger, another quietly checks it before joining, and a third answers with a quick shoulder gesture. Choose their entrance order, paths, and phrase length for the supplied music and framing. Preserve independent eyes, head, chest, pelvis, and limb movement, supported steps, and restrained hair and fabric follow-through. Share the main accents while keeping their gestures and recovery distinct. Keep faces and hand gestures readable, and carry the final emotional state into the ending.

**Targeted revision:** Revise the marked interval while preserving the cast design, framing, and surrounding timing. The character should transfer support before lifting the foot, keep the planted contact stable, and settle after arrival. Add a visible look toward its partner before the partner answers. Preserve continuous transitions into and out of the interval. Render the revised passage and the complete joined clip for inspection.

## Return the work for revision when

- Most apparent movement comes from transforming an entire character image.
- Entrances lack preparation, arrival recovery, or a transition into the next action.
- Characters differ only in color, placement, or a duplicated animation's start time.
- Feet slide unintentionally, bodies penetrate, joints collapse, or anatomy changes unpredictably.
- Gaze and expressions remain disconnected from events or partners.
- Supporting parts wobble continuously without relation to the primary action.
- Unexplained frozen intervals, pose jumps, or an abrupt ending interrupt the performance.
- Cropping, effects, or camera movement conceal an unresolved movement problem.
- The exported audio or visible synchronization fails the checks required by the brief.

## Deliver the finished work

Deliver the rendered clip and the reproducible production materials appropriate to the chosen method.
Keep source assets, prompts, timing, and character settings sufficient to revise the performance.
Report which visual and audio checks were completed and any material uninspected portion.
Describe the observable result without assigning an invented cuteness score or claiming audience approval that has not been collected.
When the task only updates skills, deliver the method and integration changes; do not label them a rendered film or publish demonstration media without that scope.
