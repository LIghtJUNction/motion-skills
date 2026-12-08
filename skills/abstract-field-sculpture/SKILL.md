---
name: abstract-field-sculpture
description: Make an original continuous field the visual subject through coherent surfaces, contours, flow paths and controlled light. Use for a justified metaphor of connection, tension, emergence or transformation, supplied field geometry, or gesture-driven material previews with continuous controls and persistent responses. Tie form and motion to the product's meaning, label illustrative fields honestly, and reject arbitrary liquid-metal backgrounds or reused attractor scenes.
---

# Abstract Field Sculpture

Give a continuous form a legible cause and a stable identity. Let the surface or contour carry the scene instead of layering an unexplained effect behind a headline.

## Choose the field's job

Write the product relationship the field represents and the event that changes it. Classify the field as measured, simulated, or purely illustrative. Compare narrative and visual directions before choosing it. Omit the treatment when no meaningful relationship survives beyond “looks futuristic,” or when a literal object, diagram or interface would communicate the feature more clearly.

Design the topology, boundary, material, camera, motion law and rhythm for this brief. A smooth reflective surface, a luminous trajectory and a soft density volume are different choices; select the one that reveals the relationship. Do not prescribe one metal, dark background, mathematical attractor, palette or reveal order for every product.

The [neutral study](assets/templates/reference.svg) depicts a continuous boundary and ordered contour deformation. It is an original geometry study with no physical measurements; replacing its text is not a complete creative process.

## Define the field contract

| Input | Required decision |
| --- | --- |
| `meaning` | Product-specific relationship and what the viewer should infer from a change |
| `domain` | Coordinate origin, axes, distance units or explicitly dimensionless bounds, and boundary behavior |
| `field` | Scalar/vector function or sampled data, time units, parameters, seed and validity limits |
| `representation` | Surface, contour, density or trajectory; mapping from field values to visible form |
| `motion` | Which parameter/event causes deformation and what must remain invariant |
| `material` | Roughness, coverage and light roles; optical model and environment/background roles when used |
| `clock` | Display seconds, model-time map and sampling or integration step |
| `entryState` | Focal region id, field parameters/state, camera, material roles and shared time |

Treat color as semantic only when there is an explicit mapping. Otherwise identify it as an aesthetic choice. Do not place measured-looking throughput, heat, gravity or concentration labels on an arbitrary field. Read [field construction notes](references/field-construction.md) before implementing sampling, normals, temporal coherence or geometry handoffs. For transparent surfaces or changing environment imagery, use the conditional [material and background models](references/field-construction.md#separate-material-and-background-models).

For authored image displacement, directional bands and spatial or temporal echoes, read [correlated image fields](references/correlated-image-fields.md). Keep their sampling meanings distinct and derive the deformation from the current subject.

## Stage continuous change

Establish the dominant silhouette or contour family before applying the event. Keep one region or boundary trackable through deformation. Use a quiet interval to let the form read, a causally motivated change, and a stable result when the relationship calls for it; do not impose that order on every narrative.

Drive geometry and its light response from the same state. Keep object-space detail stable. Change one dominant motion cause at a time when the audience must understand the result. Combine camera travel with deformation only when it clarifies depth; otherwise hold the camera so the deformation is visible.

Control highlight width, exposure and roughness so ridges and gaps remain distinct. Avoid clipping a bright edge into a larger apparent surface or letting a glow fill a meaningful separation. Keep dense contour areas readable at the target size.

## Couple input to a material response

For a visible gesture or continuous control, use [gesture response](references/gesture-response.md). Map the input into the material's coordinates, preserve each input identity, and keep its emitted history after release. Drive control values and the dependent geometry from the same time. A deliberate reading hold should expose the resulting state.

The [gesture helper](scripts/gesture-response.mjs) supplies affine coordinate inversion, continuous control interpolation and a deterministic illustrative deposit field. It does not solve fluid dynamics or optical transport. The [neutral interaction study](assets/templates/gesture-response.svg) shows input, retained history and local surface response. Compose with the UI demonstration skill when the control itself needs explanation; keep one camera owner.

## Compose and hand off

Return `exitState` with field parameters/cache time, boundary, focal region id, camera, palette/material semantics and final silhouette. If the next shot uses discrete parts or a product mark, define the correspondence explicitly; do not claim a topology-preserving morph when parts appear, merge or vanish. A declared cut can be more truthful and clearer.

A supplied measurable field may be combined with a legend or causal overlay. Keep that evidence layer separate from aesthetic shading. For reduced motion, freeze the camera, show a small set of stable field states or gentle crossfades, and eliminate flashes and high-frequency ripple motion while preserving the relation being explained.

## Acceptance

- **Product substitution:** If the same field event and scene could advertise any product after replacing a word, redesign its relationship and motion cause or omit it.
- **Visual causality:** Identify the parameter or event responsible for the form change. Keep decorative ripples separate from claimed physical or operational behavior.
- **Reference comparison:** Compare silhouette, topology, material, camera and pacing with references. Rework a reused attractor, copied scene or cosmetic reskin before export.
- Inspect silhouette, normal orientation, seams, clipping and contour order at delivery size. Preserve meaningful gaps through lighting and blur.
- Render repeated timestamps and confirm stable noise, trajectories and geometry. Inspect consecutive frames around extrema, boundary crossings and the final state.
- For interactive material previews, inspect control reversals, independent inputs, release with a surviving tail, and input mapping during reframing. Continuous gesture sound and discrete action accents must follow the declared events.
- Distinguish a visually coherent surface from a validated model. Preserve units, legends and evidence limits if a quantitative claim is made.
- Review the held result and reduced-motion version. They must still communicate the product relationship without continuous spectacle.
