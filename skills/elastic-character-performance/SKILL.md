---
name: elastic-character-performance
description: Direct a consistent virtual character performing a new task in a new scene, or transfer an inspected performance to a different character. Use for character animation, voiced conversations, ensemble dance, successive entrances, live-action character comedy, comic reactions, avatars, mascots, human or nonhuman actors, prop interaction, illustrated essays and expressive elastic acting. Lock identity, solve reach and moving-support contacts, preserve object ownership, and review rendered motion. Design the cast, action and scene for the brief; elasticity is optional.
---

# Character Performance

Direct a recognizable actor through an observable action and changed world state. Keep the existing package ID for compatibility; its performance method also supports rigid, articulated and drawn characters. Preserve the supplied design. For an open brief, play the action through gaze, weight transfer, contact and timing. Keep any anime or cartoon accents brief and occasional unless the brief calls for that look. Use squash and stretch only when the character's construction permits it.

## Establish the visual and acting standard

Before choosing an implementation, identify the visible qualities required by the brief and inspected references: character design, spatial integration, material treatment, body performance and framing. Preserve that level of finish while inventing the content. A route is suitable only after its actual rendered images support those qualities; convenient drawing primitives or an available contact solver do not justify lowering the target.

Render representative intention, difficult-contact and result poses with the intended character and environment, then a short passage of the hardest action. Review the whole image at delivery size before contact crops. Verify that the active renderer actually supports the lighting, material and camera effects being credited. Rework weak design, composition or acting before extending the film. These are internal production decisions, not an extra user-approval ceremony.

For a character showcase, [test the lead through the climax](references/character-direction.md#test-the-lead-through-the-climax) in a rendered pilot. Check whether the performance remains legible when the camera stops and what changes for the actor when an effect or supporting character takes over.

## Stage a character in live action

For 实景角色喜剧, 真人与动画互动 or POV cartoon comedy, use [live-action character comedy](references/live-action-comedy.md) and its [editable rehearsal plan](references/live-action-rehearsal.json). Give the camera operator a decision that changes the outcome. Solve a shared grip and its occlusion on the actual plate, keep the physical consequence in view and let the camera react to a cue it can perceive. Compare a steady take. When only the observer speaks, direct the character's listening and body response.

## Direct ensemble movement

For 群舞 or 依次入场, give each performer a reason to enter. Show how the group adjusts. A late arrival might take a partner's weight just as the partner loses balance. Try the phrase with a steady camera and check the shift in support before adding a reaction.

For a requested style such as 可爱动漫、可爱卡通 or Q版群舞, read [cute cartoon ensembles](references/cute-cartoon-ensemble.md). Keep the specified proportions and visual finish. Give each performer a distinct movement and response.

Separate musical beats, group phrases and the internal phases of each action. Carry preparation, articulated movement, support, recovery and expression into the next event; coordinate gaze, head, chest, pelvis and limbs according to the action's cause. Let hair, ears and clothing follow the main motion and settle. Keep shared accents readable while varying gestures, effort and responses across the cast.

Choose drawn animation, a usable 2D/3D rig, or an actually available video generator from the required performance. Prove a short difficult entrance before extending the sequence. For an articulated dance brief, whole-image movement serves blocking; the finished scene needs local body and facial performance. Inspect contacts in an additional view when final framing hides them, and retain only the review scopes actually performed.

Use `character-dance` in the director's brief with an inspected character plan, rig or performance contract. Add sound methods for the requested soundtrack and its shared events; dance alone does not request dialogue or explanatory captions. An authorized method update extends this package and its bundled copy without claiming a finished demonstration film.

## Direct an illustrated essay

For 插画叙事 or a drawn character sharing a story with editorial text, read [illustrated essays](references/illustrated-essays.md). Compose with `soft-type-reveals` and requested sound methods. Ground the thought in an observable choice or changed object state, keep identity and visual treatment coherent, and assign text and action distinct work. Choose held illustration, selective animation or a fuller acting system from the brief; direct meaningful action where its result matters. Narrator voiceover alone does not require a speaking character.

## Direct a voiced exchange

For character comedy or a spoken reversal, read [dialogue comedy](references/dialogue-comedy.md) and compose with `motion-sound-design`. Establish opposing intentions, audition the hardest exchange, then let the chosen takes drive mouth activity, listener reactions and captions on one clock. Distinguish amplitude-driven speech activity from phoneme-aligned articulation. Preserve the listener's changed state and deliberate silence; a bouncing portrait alone does not demonstrate body performance.

For cute or anime dialogue, apply the visual-age and media calibration in [dialogue comedy](references/dialogue-comedy.md#calibrate-the-characters-visual-age-and-medium). Inspect the actual cast artwork and representative composition before choosing a rig. When the user asks for supplied, generated or sourced artwork and textures, make those assets visible in the final scene; do not lower the design to a convenient procedural mascot.

For a skinned 3D performance with speech-aligned mouth animation, read [rigged acting with aligned Mandarin speech](references/rigged-acting-workflow.md). Preserve the complete versioned rig, direct body and facial controls on one clock, and derive mouth timing from the selected audio. The case separates saved-bake checks, rendered-film review, actual listening and owner acceptance.

For briefs that explicitly permit limited-motion portrait comics, read [asset-based anime dialogue](references/asset-based-anime-dialogue.md) for expression atlases, photographic compositing and editorial timing. The executed film is a [user-rejected negative example](../motion-skills/references/feedback/last-change-at-dawn.json). Requests for polished character acting and speech-aligned mouth animation require an actual articulated or deforming rig and supported mouth controls.

## Build a transferable performance

Read [character direction](references/character-direction.md) before blocking a character in a new setting. Separate three inputs: an identity specification, an interaction scene and an action score. Treat “any scene / any action” as replaceable inputs that require scene-specific staging and validation. Choose the renderer and available controls for the requested result; a prompt or a seed does not supply missing geometry, motion control or verified continuity.

1. Lock the character's identity: proportions, silhouette, face landmarks, left/right distinctions, costume and persistent accessories. Identify variable pose, gaze, expression and permitted deformation separately. Keep source footage and source-specific content outside the reusable package.
2. Declare scale, axes, support surfaces, moving parents, grasp points, obstacles, occlusion layers, lighting and camera. Re-solve reach and clearance after changing body proportions. Use a meaningful anatomy mapping for a different body plan; do not invent human hands for an actor that has none.
3. Write the action as an observable state change. Use [action grammar](references/action-grammar.md) to specify preparation, contact, load, release and recovery only where relevant. Carry prop ownership and foot support explicitly through the timeline. Define the destination state before adding detail.
4. Choose either performance transfer from inspected footage, authored animation in a new scene, or reference-guided generation. Preserve the scene's camera, object paths and contact landmarks during transfer. For a new scene, block interaction geometry first. Use the generation workflow's identity references, key poses and bounded repairs; inspect actual frames after every generation.
5. Solve the hardest interaction in a short shot that also meets the visual target. Direct gaze, root, torso, support changes, working limbs and recovery as a performance appropriate to the anatomy and task. Share the event clock with props, secondary motion and any sound. A limb reaching its target does not establish intention, effort or convincing acting.
6. Inspect the encoded result using [performance review](references/performance-review.md). Keep numerical contact checks, visual direction, body performance, complete normal-speed playback and heard sound review separate. A local fix closes only its named issue. Rework any failed visual target, performance, identity, contact, ownership or occlusion before positive delivery.

Use [the contact helper](references/contact-api.md) for rigid coordinate transforms, moving support anchors, attachment offsets and two-bone reach. It supplies deterministic geometry, not collision simulation, finger articulation, balance dynamics or an automatic beauty score. Load the [neutral contact study](assets/templates/character-contact.svg) for the relationships, then invent the actual scene.

Return the identity specification, scene map, timed action/contact score, editable implementation, rendered artifact and review findings. Recommend a film or claim successful visual delivery only after its visual target, body performance, focal interactions and complete encoded playback have passed, with no open rework items; review requested sound separately. Pending playback blocks that claim. Obtain an independent creative review when a reviewer is available, supplying the brief and images before implementation details or test counts. Keep an explicitly requested unfinished preview labeled as such; changing a failed film's label to “study” does not make it an accepted result. State which scenario was actually executed. Omit character performance when it obscures factual evidence or when the task only requires typography, an interface capture or publication of existing media.

## Perform on interface objects

When an actor operates controls or data objects, read [performable interfaces](../spatial-interface-motion/references/performable-interface.md). Attach contact to the current surface and release it deliberately when the action requires separation. Derive body response, UI feedback and any sound from the same decisive event, preserving actor and control identity through chosen representation changes. Invent the objective and interaction for this brief instead of retaining a reference's action sequence with a different actor.

## Define the performance

1. Inspect the product, audience and behavior to communicate. Name the actual state change or decision the character will express. Choose a direct demonstration or diagram when personification would obscure it.
2. Compare different narrative viewpoints and subjects. Design a form, role and action specific to the brief. A round body, face, group, translucent material or comic tone is optional.
3. Separate fact from metaphor. Explain which behavior is illustrated, and preserve the evidence behind any product claim. A cheerful reaction must not stand in for a verified result.
4. Write a concise acting intention for the focal event. Choose anticipation, action, contact, recovery and holds only as needed to make that intention readable. Vary gaze, preparation, effort and response with the target, obstacle and changed state. A shared support solver or event clock constrains contact and timing; it does not prescribe the same motion curve or reaction for every action. Avoid a compulsory bounce or fixed gag sequence.

## Couple body, contact and material

Give the character a persistent local shape, center of mass proxy, floor contact region and orientation. For elastic acting, deform the body in a declared local frame; retain segment dimensions for a rigid or normally articulated actor. Keep the face or distinguishing feature attached to the deforming surface, with readable limits on distortion.

For volume-preserving stylization, balance compression on one axis with expansion on the others. Use that as an authored constraint, not a claim of physical simulation. Keep the floor contact stable during compression and release it deliberately for a jump or lift.

Choose an opaque, translucent or glossy material from the story. Reflections, shadows and internal highlights should support volume and contact. Refraction can obscure facial features; preserve readability and inspect overlapping bodies before adding more transparency.

Read [acting, deformation and contact](references/production.md) for state, units, parameter choices and failure checks. For a repeatable damped response, use [time-sampled springs](references/closed-form-motion.md) and its dependency-free helper. Set natural frequency, damping ratio and initial momentum explicitly; define contact separately and measure the intended settling behavior.

## Stage a clear response

Choose a camera that shows the contact or interaction responsible for the result. Let one focal action lead. Supporting characters may react through deliberate delay, gaze or posture, but should not all move continuously.

Maintain meaningful screen positions and identities through turns or overlaps. Finish with a legible settled pose or continued action appropriate to the brief. Carry its physical and emotional state into the next shot.

For reduced motion, use held intention and response poses with a modest shape change. Remove repeated bouncing, camera shake and large elastic oscillation while preserving the event and outcome.

## Composition contract

Receive original character shapes, product-role mapping, evidence status, local axes, floor or interaction anchors, pose and expression channels, material settings, timeline in seconds and one camera owner. Return final pose, velocity or settled-state flag, contact state, expression and retained feature anchors. Optional sound or typography follows the focal event without independently driving the body.

## Acceptance

- Inspect the clearest intention pose, contact changes, overlapping silhouettes and final hold; include compression and stretch extrema when deformation is used. Check the focal feature at the smallest viewing size and in consecutive frames through the fastest movement.
- Compare arbitrary seeks with sequential sampling and inspect position and velocity at event handoffs. A damping ratio is not a fixed bounce count; changes in frequency, momentum, observation time and contact rules change the visible response.
- Check for foot or base sliding, ground penetration, detached facial features and disappearing highlights.
- Verify that deformation preserves identity and does not hide the action or exaggerate a factual outcome.
- Check the performance muted and at the smallest delivery size. Review audio only if an actual track exists.
- Apply product-substitution and recent-reference checks. Replace generic mascot business with a behavior and scene logic specific to the product.
- Report authored pose checks, playback and any physical simulation validation separately.
- Preserve the owner's creative verdict separately from those technical results. Correct contacts or a repaired pose do not reverse rejection of the concept, visual finish or performance; a new candidate needs new rendered evidence and review.

The [neutral deformation study](assets/templates/reference.svg) shows contact, compression and extension on an abstract form. Invent the cast, staging and performance for the project.
