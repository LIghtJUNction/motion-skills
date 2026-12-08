# Editorial explanation

Use an archival surface when it supports the subject's editorial tone. Build the explanation from the actual mechanism, relationships, and evidence before choosing paper, ink, or collage treatments. Replace the surface entirely when another visual language explains the subject better.

## Plan one claim at a time

- Write the viewer's current question and one answerable claim for each beat.
- Assign a visible witness: a measured change, a model state, a comparison, or an identified source.
- Name the object the audience should inspect and the relation they should understand.
- Remove a decorative object when it adds no explanatory role.
- Record the narration phrase that introduces the claim and the phrase that identifies its witness.
- Fix the narration take before placing final visual cues; align to its actual wording and pauses.

## Give text distinct jobs

| Layer | Purpose | Treatment |
| --- | --- | --- |
| Claim card | State the current idea briefly. | Keep a stable screen position and a calm reading face. |
| Object label | Identify the specific object, value, unit, or condition. | Attach it to its object; maintain readable screen size. |
| Emphasis | Direct attention or mark a deliberate editorial reaction. | Use one accent, underline, circle, or short display phrase. |
| Full captions | Make the complete spoken content available. | Provide a separate, corrected SRT/VTT track; reserve a safe area if burned in. |

Keep claim cards shorter than the narration without changing its meaning. Do not treat selective claim cards as complete captions. Break full captions at semantic boundaries, preserve negation and qualifiers, and review timing against the final audio.

## Stage the explanation

1. Establish the subject and the current question.
2. Move the camera to the relevant relationship while keeping an orientation anchor visible.
3. Let the camera and subject settle before revealing new evidence.
4. Reveal the witness when the narration names it; animate the relationship being explained.
5. Add emphasis only after its target is identifiable.
6. Hold the completed state long enough to inspect it and finish reading.
7. Carry the useful context into the next claim; remove obsolete annotations.

Use a causal diagram, section, state transition, or flow model when the mechanism requires it. A decorative map or historical texture does not explain a scientific process.

## Preserve numbers and meaning

Keep every value bound to its unit, sign, scale, denominator, and uncertainty where applicable. Treat these parts as one semantic object during layout and motion. Do not let animation suggest a different value or briefly display an apparently complete but incorrect number.

If characters assemble, reserve the final width, retain stable alignment, and make the incomplete state visibly unfinished. Start the reading hold only after the entire expression is correct, stable, and unobscured. Do not count entrance animation as reading time. Recheck separators, minus signs, superscripts, decimal marks, and unit conversions at delivery resolution.

## Show what the evidence is

- Mark measurements as measured and retain their source, conditions, units, and relevant uncertainty.
- Mark simulations as simulated and state the model assumptions needed to interpret them.
- Mark explanatory drawings as schematic; do not imply exact scale or measured values.
- Mark inference as inference and identify the observations that support it.
- Label invented clippings, documents, and archive props as illustrations; never present them as authentic records.
- Verify genuine quotations and source images before using archival styling to frame them.

Keep evidence-status labels readable with the relevant object. Choose the audience's language for these labels. Separate what was observed from what the narration concludes, and narrow unsupported claims.

## Implement the layers

Keep the mechanism and its anchors in world coordinates. Put claim cards and full captions in screen coordinates. Reproject object labels from world anchors, then resolve collisions and clamp their size for the target viewport.

Use static authored vectors, clipped fills, path reveals, and seeded collage offsets as available techniques. Describe them as implementation options; do not claim they reconstruct an unknown production pipeline. Keep paper grain and edge variation subordinate to legibility, and sample decorative randomness once rather than on every frame.

Use `../assets/templates/explanation-layers.svg` to inspect the separation of a mechanism, object labels, an evidence inset, a claim card, and full captions. Change its composition for the actual subject; do not reuse it as a mandatory scene template.

## Review the finished explanation

- Can a viewer identify the claim and point to its witness without reading every label?
- Does each arrow, change, or comparison represent a real relation in the chosen model?
- Does the complete caption track preserve the spoken meaning and pronunciation corrections?
- Can the smallest essential label be read on the intended phone-sized playback?
- Are values, units, evidence status, and source references intact after cropping and export?
- Does the narration still make sense without decorative flourishes or archival props?

Resolve failures by simplifying the scene, extending a hold, correcting the model, or narrowing the claim. Add motion only when it resolves a remaining explanatory need.
