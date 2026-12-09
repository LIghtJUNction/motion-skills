# Light revealed by moving occlusion

Use this method when changing visibility of a coherent light region carries the scene. Design the solid forms, the spaces between them and the light visible through those spaces together. For a product film, connect that change to the product. For an explicitly sensory artwork, name a perceptual intent such as compression, openness or suspended tension and judge the resulting picture.

Treat the following as an authored implementation approach. A finished reference supplies visible relationships; it does not identify its renderer, rig, simulation, collision model or light-transport settings. Keep reference-specific observations and measurements private under [the reference boundary](../../motion-skills/references/private-reference-boundary.md).

## Define the scene contract

| Input | Decision |
| --- | --- |
| Intent | What changes in the viewer's reading, and whether the scene makes any factual claim |
| Light domain | The visible luminous region or illuminated surface, its position and extent, and whether it actually illuminates nearby surfaces |
| Occluders | Persistent object IDs, shapes, opacity, thickness when visible, depth and allowed contact |
| Motion | Shared group behavior, local degrees of freedom, coordinate spaces, seed and model-time map |
| Rhythm | Broad progression, local reconfiguration and any small surface variation, with separately chosen timing |
| Framing | Focal region, useful negative space and which camera behavior clarifies the change |
| Appearance | Dark, midtone and bright roles; surface response, exposure and optional bloom |
| Ending | Finite landing, deliberate cut loop or continuous loop, with the corresponding boundary checks |

Omit this treatment when the brief requires a literal mechanism that it obscures, or when required text, UI or evidence becomes unreadable. A supplied silent reference gives no soundtrack or beat timing; make audio decisions from the current brief.

## Compose solids and gaps

Start with a plain silhouette and a flat visibility view of the light domain. Inspect both the outer contour and the gaps within it. Follow an opening as it narrows, closes or joins a neighboring opening; keep that change legible at the delivery size. Screen overlap can create useful negative space while objects remain separated in depth.

Choose a limited shape vocabulary with enough variation in orientation, spacing or scale to produce a readable relationship. Expand it only when another shape has a job. Give the focal form room to develop; judge the surrounding empty area by how it frames the action. Central placement, asymmetry, a close crop and a held viewpoint are choices to compare, not universal rules.

Compare equal scene states with surface polish disabled and with the intended finish. If the visibility change disappears without a glow halo, repair the spacing, contrast or viewpoint before increasing effects. A gap that is intentionally unresolved at final size should not carry an essential event.

## Coordinate movement across time scales

Give every part a persistent identity and evaluate all state from one seconds-based clock. Use analytical trajectories or a seekable simulation cache; seed incidental variation once. Revisiting the same timestamp must reproduce geometry, visibility and illumination.

Separate the passage's broad progression from internal rearrangement. A broad parameter may control spacing, visible extent or the light domain; local parameters may control articulation or relative displacement. Choose their time scales independently. Do not tie every position, size, brightness and opacity channel to the same oscillation, or add fast detail merely to suggest liveliness.

For an authored ensemble, derive local motion from a shared cause and bounded, stable offsets. Use differences in phase, amplitude or response only where they improve the grouping. Keep a feature trackable through the busiest interval. Inspect continuity at reversals and changes of phase, including velocity when a smooth action requires it.

Let the event determine its own rhythm. A sustained transformation can carry an entire shot; cuts, captions, acceleration and a prescribed emergence-to-collapse sequence are optional. Check the complete passage at normal speed after inspecting difficult frame intervals.

## Keep light and visibility consistent

Assign separate roles to the light source, the visible bright surface, the occluding solids and the camera-visible background. They may be related, but a bright material does not automatically establish illumination of nearby surfaces. Inspect the active renderer's output before crediting that behavior.

In a native 3D scene, use actual depth and the chosen light/shadow model. Check minimum clearance for solids that must remain distinct through the full movement; a plausible front/back drawing order does not detect interpenetration. Allow joining, deformation or contact only when the scene declares and constructs that material event.

In an explicitly authored 2D or layered treatment, compute the visible light through the current coverage masks and maintain consistent layer ownership. Label this as an image construction when physical behavior matters. Do not infer transmission, a closed volume or collision-free geometry from its appearance.

Keep dark surfaces available to articulate the light. Preserve enough local shading or edge information for the required depth reading while leaving nonessential regions quiet. Derive any animated surface response from the same geometry and light state. Unrelated per-frame brightness noise breaks that relationship.

Tune bloom after the unblurred composition works. Compare bloom enabled and disabled at equivalent exposure; retain the decisive gaps and depth boundaries. A halo may soften a bright edge, but should not erase foreground mass or make a closed aperture read as open. Set the palette and contrast from the new subject rather than inheriting a reference's colors.

## Transfer the relationship

For an original folded-paper canopy, articulate panels around their crease anchors above a softly illuminated plane. Vary aperture shape through the fold geometry, retain panel thickness where visible, and keep the light source independent from the paper. The opening and the changing view through it carry the action.

For an original woven-screen study, bend continuous strips with fixed boundary attachments. The changing weave reveals a broad lit surface behind it. Preserve strand order and clearance; choose oblique framing and a lateral progression when those reveal the weave. This has different geometry, constraints and temporal organization from a hinged canopy.

Develop these as distinct subjects when they fit a brief. They are production prompts, not rendered demonstrations or a mandatory pair. Change the relationship and staging when neither fits.

## Review and hand off

| Scope | Inspect | Repair trigger |
| --- | --- | --- |
| Composition | Whole-frame silhouette, gap pattern and focal position at intended size | The visible change is lost in empty staging or undifferentiated density |
| Trajectories | Consecutive frames around reversals and maximum overlap | A persistent part jumps or changes velocity without an authored cause |
| Depth | Occlusion edges and object ownership during crossings | Front/back order flips without a corresponding spatial change |
| Solid clearance | Geometry or collision distances across the complete move | Distinct solids occupy the same volume despite plausible projected overlap |
| Light response | The same states with simple shading and final lighting | Light changes independently of its declared source or leaks through an opaque closure |
| Rhythm | Complete normal-speed playback, including holds and the ending | Local motion repeats without a developing perceptual contribution |
| Delivery | Encoded edges, gradients and dark regions on the target display | Compression, blur or crushed shadows remove the intended gaps |

For a continuous loop, compare position, velocity, light state and coverage across the seam; matching dark endpoint frames alone is insufficient. For a finite piece, let the intended changed state or disappearance finish at a deliberate pace. Keep playback pending until it is performed.

For reduced motion, settle the camera and show a readable configuration or restrained local change. Preserve the light/occluder distinction. Avoid flashes or rapid high-contrast aperture changes.

Return the coordinate convention, persistent IDs, light-domain state, motion parameters or cache time, camera, material roles and chosen ending in the handoff. Keep frame inspection, full playback, geometry checks and any listening findings separate. A method update supplies reusable instructions; artistic acceptance belongs to the actual produced film.
