# Stage reflective objects through a continuous view

Use this method when a subject's silhouette, construction and surface response carry the visual argument. Start from inspected geometry or a clearly identified illustrative object. A polished object can communicate form and material; demonstrate software behavior, performance and internal mechanisms with their own evidence. Choose another method when changing the view reveals no useful information.

Preserve the relationship between shape, illumination and visible reflection. Redesign the subject, composition, path, light colors, supporting objects and duration for the current brief. Black backgrounds, chrome, paired accent colors, floating shards, a complete revolution and a logo ending are optional choices. The [neutral relationship diagram](../assets/templates/reflective-staging.svg) describes independent controls, not a storyboard.

When the edited source is visible through glass, or attached printing, a light or an object's shadow must change with the edit, select `spatial-interface-motion` and read its [editable material scenes](../resources/techniques/spatial-interface-motion/references/editable-material-scenes.md). Keep the current content and scene state in the optical render; this staging method supplies material, view and highlight decisions.

## Contents

- [Plan the view from the shape](#plan-the-view-from-the-shape)
- [Make reflections describe the surface](#make-reflections-describe-the-surface)
- [Separate material response from the optical finish](#separate-material-response-from-the-optical-finish)
- [Give surrounding fragments actual depth](#give-surrounding-fragments-actual-depth)
- [Develop a held shot](#develop-a-held-shot)
- [Choose and verify the production route](#choose-and-verify-the-production-route)
- [Inspect the difficult states](#inspect-the-difficult-states)

## Plan the view from the shape

List the features the viewer should discover: an opening, a thin edge, an asymmetric profile, a joint or a material boundary. Mark the views that expose them. Omit an uninformative back or shorten a nearly edge-on interval. Keep identifying geometry and real material boundaries intact; label an invented material treatment as an illustration where it could be mistaken for a product fact.

Assign separate ownership to three systems:

| System | Owns | Must stay independent |
| --- | --- | --- |
| Subject | Geometry, material regions, attached markings and stable identity | Lighting must not redraw the silhouette or move attached details. |
| Relative view | Object pose, camera position, framing and focus | A camera change must not regenerate fragments or reset the subject. |
| Illumination and finish | Reflection sources, dark gaps, scattering and image-space optical response | Brightness changes must follow the scene or a declared optical treatment. |

Express the relative view as `inverse(camera_world) * subject_world`. The same visible orbit can result from moving the subject, the camera or both; select the arrangement that serves the scene. Use one clock in seconds and record angle units. Re-evaluating a time must produce the same pose and surrounding geometry. For an animation with a moving subject, derive attached details from the subject transform and ambient objects from their own world transforms.

Design continuous angular speed and acceleration through adjacent intervals. Match both pose and velocity at a loop seam when a loop is requested. A half-turn, an arc, a fixed camera with a moving reflection source or a still result may communicate the object more clearly than a full turn.

## Make reflections describe the surface

Build the unprocessed image first. Use a broad reflection source to reveal a curved plane, a narrower source to resolve a bevel, and dark gaps to preserve separation. Keep the background appearance separate from the environment and reflection sources: a dark camera background does not require an unlit object. In a native 3D scene, use area lights or deliberately placed reflection cards with enough geometric width to survive the output resolution.

Let successive features enter useful reflection angles as the view changes. Check the broad face, the thinnest profile, recesses and any other identifying view before adding glow. A long white stripe across a feature can erase its structure even when the render contains physically plausible reflections; reshape or move the source before increasing contrast in postproduction.

Keep material categories explicit. Opaque metal reflects its surroundings. A transmissive dielectric needs its own roughness, index of refraction, thickness and valid surface orientation. A clear coating can sit over a base material. Do not make one shader simultaneously stand in for solid metal and transparent glass. Use material variation where construction warrants it, rather than giving every surface the same mirror finish.

Separate a surface point from a specular highlight. An engraving or decal stays attached to its geometry. A reflected highlight can travel across that geometry as the light or view changes. For an explicitly authored glint, transform its candidate point and normal to world space and evaluate light, view and visibility there; a high normal/half-vector alignment is a candidate, not a replacement for occlusion. For rendered reflections, let the renderer resolve that relationship.

## Separate material response from the optical finish

Keep each treatment independently adjustable and describe what the chosen implementation actually does.

| Treatment | Controlling relationship | Failure to reject |
| --- | --- | --- |
| Reflection and refraction | Geometry, material, surrounding light and view | A flat gradient substitutes for the required spatial response. |
| Bloom and star streaks | Visible high-dynamic-range bright pixels after scene visibility is resolved | Stars remain where a bright point has become occluded, or every edge emits a constant halo. |
| Volumetric shaft | A light path through a participating medium | A screen-space triangle is described as rendered scattering. |
| Screen-space RGB separation | An explicit image-space channel offset | Global colored fringes are described as physical glass dispersion. |
| Spectral dispersion | A supported wavelength-dependent material/light model | An RGB transmission render is presented as a spectral simulation. |

Generate optical streaks from a controlled highlight pass or from visible HDR highlights, then apply the intended display transform once. Preserve the base image for comparison. A streak may extend across a neighboring dark silhouette as a lens/compositor response; its generating bright source must remain visible. When a source disappears behind an occluder, the response must disappear with it unless a documented temporal optical model supplies a tail.

Choose the glare threshold and energy from the rendered signal. First inspect with glare disabled; then inspect whether the processed image still resolves the edge, cavity and material transition. Keep sampling noise below the threshold or use stable sampling/denoising so isolated hot pixels do not become random stars. Use consecutive frames to identify this failure; a single attractive still will miss it.

Use restrained RGB offsets only when they serve the requested visual language. Scale their width for the final pixel dimensions and protect necessary interface details and readable copy. Put any short strip displacement under explicit entry/exit control and return to a fully resolved image. The existing graphic-relay method can supply that transition when useful; it does not dictate the rest of the shot.

## Give surrounding fragments actual depth

Decide why fragments belong in the composition. They can suggest an optical environment, scale, motion or a material context. Keep illustrative surroundings separate from product construction. Invoke material-event choreography only when a visible detachment or fracture is part of the subject's action; ambient shards do not establish a breakage event.

Give each fragment a stable identity, geometry, position, orientation and trajectory. Keep near, subject-depth and distant populations in the same scene and camera. Depth should affect occlusion, apparent size, perspective and focus coherently. A large blurred foreground object, a more resolved middle object and a small distant reflection can establish depth without filling every region with particles.

Protect a viewing corridor around the feature being revealed. Compose useful brief crossings rather than a curtain that continually hides the subject. Check actual camera-space projection and near clipping along the path; world-space clearance alone does not guarantee a clear silhouette. Use modest depth of field that retains the feature's readable depth range. Sparse fragments and a quiet background are valid choices.

## Develop a held shot

Give a long shot local changes with a reason: a new feature turns into view, a reflection travels across a curvature, a foreground shape clears an opening, or attention settles on a different material. Choose these changes from the subject. Allow overlap and quiet intervals; avoid restarting every layer at each event or forcing all layers onto one rhythmic pulse.

Keep a compact internal event map with `time`, `visible feature`, `relative pose`, `reflection source`, `occlusion/focus state` and `attention target`. Use it to compare the intended progression with the encoded frames. It is production data and does not belong as recurring labels in the picture. If the unadorned shot becomes uninformative, change its view or duration before adding titles and effects.

When an identity or text ending is requested, give it a deliberate handoff and enough settled reading time. A hard cut can provide a useful reduction in visual density. Choose the actual ending for the subject; no fixed wordmark, graphic style or duration follows from this method. Derive sound decisions from the current brief and actual listening, without inferring beats or timbre from image changes.

## Choose and verify the production route

Use [tool selection](tool-selection.md) to select and actually call an appropriate native renderer. For detailed metal, glass and depth, author real geometry and materials in a DCC such as Blender and verify the intended render engine. A procedural script may construct and animate that scene. Use the project's existing setup when it provides the required relationships.

The optional [reflective stage study](../scripts/reflective-stage-study.py) builds two neutral shapes to inspect these relationships in Blender. Its composition, palette and schedule are technical study choices. Run it in a separate background process because it starts an empty scene. From this package root, a sample diagnostic invocation is:

```bash
blender --background --threads 8 --python-exit-code 1 --python scripts/reflective-stage-study.py -- \
  --output /absolute/study/frames --shape loop --duration 3 --fps 24 --samples 128
```

Use `--shape assembly` for the hard-edged opening study and `--frames 1,36,72` to inspect selected frames at that duration and frame rate. Render the same selected frame into another output directory with `--no-glare` to compare the underlying image. `--glare-strength` controls the image contribution and `--glare-threshold` is in scene-linear HDR values. These are tunable study settings. The helper writes PNG frames and an execution report; `--save-blend` optionally saves the final scene state, not a baked animation. It is not a model importer or a production film generator. Create the project's own scene from its geometry and brief; do not substitute branding into a study.

The study uses Cycles CPU, separate opaque metal and closed glass geometry, a real dark background plane, deterministic surrounding instances and highlight-driven compositing. It disables optional denoising and caustic paths that are unnecessary for this diagnostic; inspect thin transmitted highlights at the selected sampling budget. It does not implement spectral dispersion or volumetric shafts. Use its source to inspect the independent geometry, view, lighting and finishing controls, and verify the actual settings in its report. The PNG output already contains the display transform; apply the required image-to-video color conversion when encoding without applying the view transform again.

For that 24 fps sRGB PNG study, an FFmpeg build with `zscale` can encode limited-range BT.709 as follows. Match the input rate to the actual render; these delivery choices are not a universal film preset.

```bash
ffmpeg -framerate 24 -i /absolute/study/frames/frame-%04d.png \
  -vf 'format=gbrpf32le,zscale=pin=bt709:tin=iec61966-2-1:min=gbr:rin=full:p=bt709:t=bt709:m=bt709:r=limited,format=yuv420p' \
  -c:v libx264 -crf 18 -preset slow -color_range tv \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -movflags +faststart /absolute/study/reflective-stage-study.mp4
```

Render a short difficult interval before the full film. Keep the actual engine, device, samples, dimensions and clock with the evidence. Inspect the base image and finished image at the intended viewing size, then inspect consecutive frames for stable highlights and visibility. An available GPU, a compositor node or a numeric check is not evidence that its intended visual result was produced.

## Inspect the difficult states

| Check | Required visible evidence | Rework when it fails |
| --- | --- | --- |
| Form | Broad view, thin profile, recess and another identifying view remain distinguishable | Recompose the light sources, view arc or geometry detail. |
| Material | Metal, transmission and coating have intentional, distinct responses | Correct the shader, thickness, normals or surrounding reflections. |
| Highlight visibility | A streak follows a visible bright source and resolves its appearance/disappearance | Fix its generating pass, visibility or temporal sampling. |
| Depth | A foreground crossing, subject plane and background remain spatially coherent | Fix positions, perspective, focus or excessive occlusion. |
| Held-shot progression | The selected interval reveals useful new shape or material information | Change the view path, light progression or length. |
| Originality | Different briefs produce different meaningful features, staging and rhythm | Rebuild the visual argument instead of changing only colors or seeds. |
| Reduced motion | The same features remain legible in a still, short arc or deliberate cut sequence | Reduce travel and flashes; preserve evidence and requested access needs. |

Record only performed reviews. Structural validation, encoded-frame inspection, full-speed playback and heard audio are different scopes. Keep reference footage, source-specific brands, private observations and generated binary media outside the reusable package. Preserve editable source and newly authored neutral diagrams.
