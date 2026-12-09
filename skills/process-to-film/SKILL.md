---
name: process-to-film
description: Include the making of a work inside its finished video when the user explicitly asks for 制作过程入片, 制作花絮, 从灰模到成品, making-of, a production breakdown or a build-to-render reveal. Direct inspected checkpoints or clearly reconstructed stages through component refinement, assembly, purposeful camera travel, materials, lighting and a final reveal. Adapt the stages and choreography to the subject; keep construction, diagnostic views and camera state independent. Omit this technique from ordinary finished-only videos unless requested.
---

# Process to Film

Make the work's construction part of its visual story. Carry recognizable objects from an unfinished state into the finished picture, and use the camera to reveal what changed. Give the completed work an intentional landing and enough screen time to reward the build.

## Preserve reference confidentiality

A making-of request does not release private learning references. Keep their footage, screenshots, traced geometry, sound and identifying analysis out of the production breakdown and public project. Use the current work's authorized checkpoints. When the task permits only prompts, methods and general skills, publish only that text and keep any source-dependent inspection local.

## Establish the material

Inspect the final work and available intermediate states before choosing the process passage. Record which stages actually exist, which can be derived from the editable project, and which need to be authored. Preserve the user's requested energy, dynamic viewpoints, aspect ratio and delivery length.

| Available material | Production approach |
| --- | --- |
| Real checkpoints, renders or work recordings | Edit those inspected stages; retain their capture order separately from the film's editorial order |
| Editable finished scene, layers or vector paths | Construct an explanatory sequence from its real components and mark it as a reconstruction in the production notes |
| Only screenshots or a flat finished clip | Inspect visible differences; author and identify any new geometry or layers, or design a registered edit within the available viewpoints |

Reference screenshots supply composition and visible states. They do not supply camera trajectories, hidden geometry, original build order or audible events. Keep sources and private working records outside the reusable skill. Do not invent project history, render timings or software progress meters.

Use `production-stage-set` for inspected real checkpoints and `reconstructed-stage-set` for authored, inspected presentation states. A proposed stage list remains `planned` until its assets exist. Read [stage capture and render handoff](references/stages-and-rendering.md) for the record and matching-pass contract.

## Design this work's progression

1. Name the part of making that deserves screen time: a form gaining structure, a surface acquiring detail, a drawing becoming type, a layered composition becoming an image, or another visible relationship supported by the work.
2. Compare different ways to expose that relationship: follow construction into the final space, open a finished form to inspect its layers, or carry a meaningful detail through registered before/after views. Choose from the subject; no sequence, stage count, camera path or palette is compulsory.
3. Separate three decisions: **construction state** says what exists and where it belongs; **view state** says how it is inspected; **camera state** says where the audience looks. A gray or object-color view may inspect the same finished geometry. It need not be a historical stage.
4. Group components by function, layer ownership or a visible dependency. Give each a stable ID, final transform, parent, entry path and completion event. Choose which details need a gradual refinement and which deserve a precise cut or snap into place.
5. Reserve the final composition first. Work backward to a camera path and stage transitions that arrive there. Preserve an identifiable silhouette, opening, seam, axis, glyph stroke or other focal anchor through the passage.

Give each stage a changed-state reason. Omit indistinguishable stages and decorative construction gestures. When the user requests a dynamic showcase, build energy through purposeful travel, parallax, component timing and matched state changes. Rework a passage that stays visually flat despite its moving camera.

## Choreograph construction and refinement

Introduce the structures needed to read scale and orientation, then expose the subject's meaningful dependencies. Keep attachment points legible as components approach, align and settle. Motion must follow the actual layer or component relationship; animated assembly alone does not establish a manufacturing sequence.

Use geometry and hierarchy for construction. Add bevels, seams, subdivisions, path detail or layer masks where those changes are visible. Keep material assignment, light development and optical finishing as separate controls. A wireframe overlay, a color sweep and rising brightness alone do not show components becoming more complete.

Use one clock in seconds. Record editorial stage boundaries independently of any captured historical timestamps. Derive animation from absolute time, or use an inspected simulation cache; equal timestamps must produce equal geometry and visibility regardless of seek order.

The dependency-free [construction helper](scripts/stage-timeline.mjs) checks ordered dependencies and samples smooth progress. It schedules completion; the renderer supplies geometry, paths, collisions, shading and cameras. Read [the helper contract](references/helper-api.md) before using it. Keep sound cues, when requested, attached to the same visible events.

## Move the camera with a reason

Choose a spatial route that exposes the current work: orbit to uncover a connection, descend into an open structure, travel beside an assembling row, pass through a real opening, or move from a material detail to the finished composition. Vary distance and pace according to what becomes visible. Use fast travel between readable discoveries and slower motion at contact or refinement.

Assign one camera owner. Test the narrowest clearance and most occluded view before the full render. Keep the anchor trackable across direction changes; use a deliberate cut when the views do not share a valid continuous path. A closed housing needs a real opening, a declared cutaway or an editorial cut.

Read [camera and transition design](references/camera-and-reveal.md) for continuous entry, moving comparisons, local completion, perspective and reduced-motion choices. Use a native 3D scene when depth and moving reflections carry the passage. For flat artwork, use real layer depth, path construction and camera framing appropriate to the available material.

## Turn the process into the finished picture

Render comparable views from the **same sampled world state, camera, crop and frame time**. Keep exposure and color management consistent where the reveal compares shading. Use a subject-attached boundary, occluding component, local material progression or a precise matched cut when it helps the story.

Choose the final transition from the work's strongest change: structure closing, a surface acquiring its reflection, a key light defining volume, layers aligning, or the image resolving. Let the completed form carry the climax. Remove diagnostic lines, group colors and production annotations unless the brief explicitly keeps them in the finished design.

Finish with a deliberate beauty interval. Continue a quiet, useful camera move or settle to a stable view; ensure the final geometry, materials, light and composition are complete before the last frame. For a middle passage, hand the finished state to the next scene instead of adding an unrelated ending.

## Compose with the collection

Receive the requested process scope, evidence class, stage records, component/layer IDs, coordinate units, camera limits, final-state reference and shared event clock. Yield the completed transforms, current camera and focal anchor, final render state, cue times and review status.

When composing through the director, translate an explicit request into this structured brief only after the reconstructed stages have been generated and inspected:

```json
{"mode":"produce","goals":["production-process"],"assets":[{"id":"build-stages","type":"reconstructed-stage-set","status":"available"}]}
```

Use `production-stage-set` for real inspected checkpoints. Keep either asset `planned` until ready. This declaration records readiness; inspect the actual files before setting it.

Use this method as the primary mechanism of its process shots. The rest of the film can use other primary techniques. Optionally use `mechanical-assembly-choreography` for detailed interfaces, `representation-flow` for explicit encoding correspondence, or a material skill for surface treatment. Keep construction and camera ownership unambiguous.

Omit this passage when the user requests only the finished work, when the task only publishes an already approved film, or when a process insert obscures the requested product action. Plain “cool” or “dynamic camera” requests and the presence of source files do not request a making-of segment.

For reduced motion, retain meaningful construction states and registered comparisons with restrained camera travel. Use smooth localized transitions and readable final holds; preserve component relationships and the final reveal.

## Acceptance

- Make the first process state legible at the intended mobile or README size. Strengthen essential construction lines, guide contrast or framing when the relationship disappears.
- Check the initial structure, first visible refinement, narrowest assembly clearance, component settlement, shading transition and final composition at delivery size.
- Inspect consecutive frames through the hardest assembly and render handoff; check identity, depth, edges, shadow continuity, masking, exposure and motion blur.
- Seek to the same timestamp directly and through different playback histories. Check the final state independently of prior frames.
- Compare the process exit with the intended finished scene. Remove unintended diagnostics, displaced components and unfinished materials.
- Compare two applications with different subjects and visual logic. A renamed assembly or palette swap fails the adaptation check; reconstruct its stage argument and camera.
- Inspect the encoded sequence at normal speed for pace, direction changes and final screen time. Report still inspection, temporal checks, complete playback and listening separately.

The [neutral spatial study](assets/templates/reference.svg) and [layer registration study](assets/templates/layer-handoff.svg) explain continuity. Recompose them for the current brief. The repository's `studio/process-study/` contains separate spatial and glyph constructions for implementation study; its subjects, timings and shot paths are not defaults for new films.
