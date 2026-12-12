# Turn a brief into a visual system

Define what the viewer should notice, understand or feel under the intended viewing conditions. Beauty in this workflow is the fit between that experience and the work’s composition, material, type, motion and sound, developed over time. It can come from precise restraint, expressive density, a sustained performance or a break in an established pattern.

## Start with less

Make the simplest version that carries the intended feeling. Describe the change in one sentence. Try the passage with a still camera, the real subject and only the marks needed to understand it. Preserve required labels, evidence, focus and accessibility cues.

Compare that passage with one proposed addition at the same size and speed. What becomes easier to see or more affecting, and at which moment? When both versions work equally well, keep the simpler one. Apply the same test to sound. A pause, a change in density or a widening gap can carry a beat without a cut.

For a crowded subject, direct what the group does as a whole. Check the silhouette at thumbnail size, then inspect the individual contacts at full size. Keep the framing stable while testing whether the motion itself changes the balance of occupied and empty space. If a camera move cancels that change, take it out. Restore detail when removing it weakens depth, touch, rhythm or meaning.

## Keep accents in proportion

Choose what carries the film before adding a flourish. In a missed connection, a hand can hesitate as two reflections slide apart on a train window. In a hardware study, rake light across a seam as it closes. In a graphic piece, change the spacing of the type with the rhythm. Follow the subject into a different medium when that helps.

For an open brief, try the passage without anime or cartoon cues first. If a drawn accent helps, name the moment it enters, what it reveals and when it clears. A single ink stroke might carry the eye across a cut. Compare the same cut without it. Keep the stroke only if it improves the passage. When a ring of panels opens, for instance, watch for the first gap between panels. Remove speed lines if they draw the eye past that gap.

Review the opening, turning point and ending together, then watch the transitions at speed. Repeated speed lines, exaggerated reactions, springy lettering and comic sound effects can set the tone even when each lasts a few frames. If that look dominates by accident, remove the recurring cues and restage the action through timing, contact or a change in viewpoint. Check the result with sound.

Compare the treatment with recent work when available. If the same cartoon device keeps returning, leave it out of the next open brief. Preserve a requested series identity, a supplied character's proportions and any explicitly chosen full-film style. If the request limits the effect to one beat or rules it out, respect that boundary throughout the edit.

## Study a relationship and test it in the new subject

[Peekdesign’s design library](https://peekdesign.space/) and its [launch-video breakdowns](https://peekdesign.space/launch-videos) motivate this workflow. They describe concrete choices in palette, type, staging, timing and transitions. Study how those choices work together when references are available. Keep supplied learning references and their derivatives within the [reference boundary](private-reference-boundary.md).

1. Describe a relationship that creates the intended effect. Observe what stays stable, what changes, where attention goes and what the timing makes possible. Mark proposed implementation separately from observed behavior.
2. Specify the relationship for this subject. Set framing and type roles, assign color and material, describe the motion and sound, and name what should become perceptible and when. Choose values from the actual assets and viewing conditions.
3. When a choice is uncertain, compare short treatments of the same passage. Change a meaningful relationship, such as simultaneous versus sequential action, held framing versus a moving viewpoint, or sound-led versus image-led timing. Use comparable content and sufficient finish to judge both.
4. Record a timestamped observation and a decision in the existing direction or curation notes. Inspect the whole frame at delivery size and the passage at normal speed with its intended sound.

A quiet observational film might hold framing while reflected light tracks a material change. An illustrated essay might give a spoken line time to change the meaning of an image. In a dense ensemble, a shared accent can bring separately moving subjects together. Judge each choice by its effect on the intended experience.

## Write rules that leave room for invention

Record a short visual system with four parts:

| Part | Decision |
| --- | --- |
| Relationships to preserve | What must remain coherent: object identity, spatial hierarchy, material response, type hierarchy or a transition relationship |
| Decisions for this subject | Main imagery, composition, perspective, information density, motion range, silence and pacing, with a reason from the brief |
| Applicability limits | Inputs the approach needs, cases where it obscures the evidence, and a clearer alternative |
| Rendered evidence | An actual frame or short sequence showing the hardest relationship at the intended size |

Keep these rules separate from a demonstration's shot order, subject and duration. A mechanism may survive while every scene changes. Match the requested brand or named style where appropriate; derive new subjects and scene logic from the current project.

Use [the expression review](expression-review.md) to judge meaning, visual hierarchy and typography. Decide where text supports the event and where text is part of it. If removing a redundant label leaves the composition weak, adjust framing, spacing or emphasis in the whole frame.

For repeated shot layouts or fixed corner copy, use the [controlled layout comparison](director-cases/layout-comparison.md). Its original paired scene holds action and timing constant so a new caption cannot stand in for a new visual event.

## Assign attention and camera ownership

Identify the subject, its necessary context and any ambient detail in each shot. Give the subject enough contrast, size and quiet space to make the intended action observable. Protect a reading interval when the task requires it. Distributed attention can help the viewer compare actions or discover details over time.

Keep world state independent of the camera. Evaluate positions, selections, results and object identities from the shared timeline, then project that state into the current view. Choose camera behavior for its effect on the experience, such as intimacy, distance, rhythm, discovery or legibility. A stable view is valid. Do not impose a quota of moves, cuts or effects.

For a handoff, specify which object or relationship the viewer follows into the next shot. Inspect the state before, during and after the handoff. Maintain identity, orientation, scale meaning and chronology where continuity is intended. Use a clear cut when the underlying states have no continuous relationship.

For a product view carried by shape and material, use [reflective object staging](reflective-object-staging.md). Plan the feature-revealing views, reflection sources and visibility before optical polish. Check the thinnest profile and the most occluded state; a long shot must continue revealing useful information.

## Judge decorative areas in context

Apply the [FOLD composition feedback](feedback/fold-desktop.json) to the actual arrangement under review. Decoration may contribute beauty through balance, rhythm, material, contrast or atmosphere without performing an interface action. Aesthetic value is a valid reason to retain it; do not invent a functional justification.

Remove or recompose decoration that contributes no aesthetic value while reserving a large fixed region, especially when it displaces the subject or useful work content. Compare the whole frame with the element retained and removed. When the element has promise, compare another position or scale and inspect the relevant working states. Record what the particular arrangement gains or loses.

Do not blacklist a corner, side, fixed position, large element, ornamental motif or empty space. The same element can fail in one placement and work in another. A fixed composition may be strong. Decide from its relationship with the surrounding content and the overall picture; do not apply a universal area quota, beauty score or rule that every decoration must operate a control.

## Select the production route from the material

| Material or requirement | Useful route | Verification focus |
| --- | --- | --- |
| Recorded interface or physical action | Edit the real footage; add restrained overlays | Preserve actual behavior, timing and provenance |
| Deterministic 2D geometry or short data explanation | Canvas or SVG with an explicit seek clock | Exact inputs, stable identity, text at output size |
| Interactive web motion | The project's existing web renderer | Normal and reduced-motion states, layout, keyboard and pointer behavior |
| Perspective, lighting or continuous 3D space | An existing 3D renderer where those relationships matter | Camera, occlusion, material legibility and export cost |
| Existing specialized mathematical or component renderer | Keep the renderer that expresses the content clearly | Inspect the actual scene and data props that will ship |

Use the project's available tools. These routes require no automatic framework installation or external account. The collection's Canvas exporter is one option. A renderer-neutral production plan can check video from any route.

Use [measurable direction](measurable-direction.md) for shot-specific framing, contact, focus and settling targets. Choose values from the current scene and viewing size, then inspect the actual result. Its scene-sampling contract supports independent seeks and deterministic rendering without prescribing a renderer or visual style.

## Render before committing to a treatment

Render the most uncertain shot with the real copy, data and intended aspect ratio. Also inspect the busiest state and a settled result. A generic style image can inform direction; an actual scene frame establishes whether the implementation works.

Inspect at the intended viewing size. Resolve weak hierarchy, clipping, accidental tangencies, unreadable fine detail and competing movement before the complete export. Inspect consecutive frames around meaningful actions and transitions. Change the affected scenes and repeat their checks.

Review complete playback for pace, reading and sound when available. Keep unperformed checks explicitly pending. Neither a contact sheet nor a successful export establishes that a message is clear at normal speed.
