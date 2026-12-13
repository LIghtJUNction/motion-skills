---
name: abstract-field-sculpture
description: Make an original continuous field or light-and-occluder composition the visual subject through coherent surfaces, contours, flow paths and controlled light. For mosaic lighting or surface halftones, reveal depth through colored coverage and cast shadows. For 叙事电音 MV, 水墨线场 or an engraved music video, direct the picture from the score with a changing silhouette and persistent line work. Use for a justified product metaphor, an explicit sensory artwork, supplied field geometry, or gesture-driven material previews. Coordinate persistent forms, negative space and illumination; label illustrative fields honestly and redesign the subject and motion for each brief.
---

# Abstract Field Sculpture

Give a continuous form a legible cause and a stable identity. Let the surface or contour carry the scene instead of layering an unexplained effect behind a headline.

## Direct a music-led field

For [engraved music videos](references/engraved-mv.md), design the moment a line changes its job. Keep the viewer on one contact as scale or polarity changes. Reserve the first strong color for a consequence. Use [mix analysis](scripts/music_lanes.py) for continuous movement and the [WebGL2 field](scripts/ink-field.mjs) for layered washes, a line family and an independently drawn silhouette. Author the phrase changes and the geometry for this score.

## Choose the field's job

State the product relationship or, for an explicitly sensory artwork, the perceptual change the viewer should experience. Name the event that changes the field. Classify it as measured, simulated, or purely illustrative. Compare narrative and visual directions before choosing it. For a product claim, omit the treatment when no meaningful relationship survives beyond “looks futuristic,” or when a literal object, diagram or interface would communicate the feature more clearly. For sensory work, make the changing form, space or light the concrete subject; an invented product claim or explanatory caption is unnecessary.

Design the topology, boundary, material, camera, motion law and rhythm for this brief. A smooth reflective surface, a luminous trajectory and a soft density volume are different choices; select the one that reveals the relationship. Do not prescribe one metal, dark background, mathematical attractor, palette or reveal order for every product.

The [neutral study](assets/templates/reference.svg) depicts a continuous boundary and ordered contour deformation. It is an original geometry study with no physical measurements; replacing its text is not a complete creative process.

## Define the field contract

| Input | Required decision |
| --- | --- |
| `meaning` | Product-specific relationship or declared sensory intent, and the change the viewer should notice |
| `domain` | Coordinate origin, axes, distance units or explicitly dimensionless bounds, and boundary behavior |
| `field` | Scalar/vector function or sampled data, time units, parameters, seed and validity limits |
| `representation` | Surface, contour, density, trajectory or a light domain with explicit occluders; mapping from state to visible form |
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

## Choreograph light and negative space

For a continuous luminous study or a form whose gaps reveal light, read [light revealed by moving occlusion](references/occlusion-and-emission.md). Stage the solid silhouette, open gaps and visible light as related parts of one composition. Give the ensemble stable identities and a shared motion cause, then separate its broad progression from local reconfiguration. Keep illumination and visibility coupled to the scene state.

Choose the actual subject, placement, palette, light source and ending for the brief. The method requires no sphere, centered cluster, dark background, emissive material, camera orbit or fixed phase order. An external light behind articulated surfaces can use the same visibility relationship. Inspect depth and solid clearance independently from the projected overlap.

## Draw light with colored cells

For a surface mosaic, read [cell lighting](references/cell-light.md). Give the surface and its shadow receiver the same light. Keep each pigment tied to a persistent site and change the area it covers as the light moves. Trace a mark into darkness and back. Check the silhouette with a single pigment before adding color variation.

The [cell helper](scripts/cell-light.mjs) builds periodic Voronoi polygons, scales marks by illuminated area and computes fractional shadows for one convex caster on a plane. Supply the surface map and camera. Use scene visibility for openings, multiple casters or a curved receiver.

## Couple input to a material response

For a visible gesture or continuous control, use [gesture response](references/gesture-response.md). Map the input into the material's coordinates, preserve each input identity, and keep its emitted history after release. Drive control values and the dependent geometry from the same time. A deliberate reading hold should expose the resulting state.

The [gesture helper](scripts/gesture-response.mjs) supplies affine coordinate inversion, continuous control interpolation and a deterministic illustrative deposit field. It does not solve fluid dynamics or optical transport. The [neutral interaction study](assets/templates/gesture-response.svg) shows input, retained history and local surface response. Compose with the UI demonstration skill when the control itself needs explanation; keep one camera owner.

## Compose and hand off

Return `exitState` with field parameters/cache time, boundary, focal region id, camera, palette/material semantics and final silhouette. If the next shot uses discrete parts or a product mark, define the correspondence explicitly; do not claim a topology-preserving morph when parts appear, merge or vanish. A declared cut can be more truthful and clearer.

A supplied measurable field may be combined with a legend or causal overlay. Keep that evidence layer separate from aesthetic shading. For reduced motion, freeze the camera, show a small set of stable field states or gentle crossfades, and eliminate flashes and high-frequency ripple motion while preserving the relation being explained.

## Acceptance

- **Brief fit:** For product work, if the same field event and scene could advertise any product after replacing a word, redesign its relationship and motion cause or omit it. For explicitly sensory work, identify the visible change in tension, space or illumination and assess its composition and progression. Keep named themes and requested demonstrations independently recognizable.
- **Visual causality:** Identify the parameter or event responsible for the form change. Keep decorative ripples separate from claimed physical or operational behavior.
- **Reference comparison:** Compare silhouette, topology, material, camera and pacing with references. Rework a reused attractor, copied scene or cosmetic reskin before export.
- Inspect silhouette, normal orientation, seams, clipping and contour order at delivery size. Preserve meaningful gaps through lighting and blur. For occluded light, inspect trajectory, depth ordering, solid clearance and light response separately; projected overlap alone is not a collision check.
- Render repeated timestamps and confirm stable noise, trajectories and geometry. Inspect consecutive frames around extrema, boundary crossings and the final state.
- For interactive material previews, inspect control reversals, independent inputs, release with a surviving tail, and input mapping during reframing. Continuous gesture sound and discrete action accents must follow the declared events.
- Distinguish a visually coherent surface from a validated model. Preserve units, legends and evidence limits if a quantitative claim is made.
- Review the held result and reduced-motion version. Preserve the product relationship or the sensory composition when camera travel and local motion are reduced.
