# Edit materials with their scene response

Use this method when an edit must change a physical-looking scene: text seen through glass, printing on curved or folded surfaces, a moving lamp, or an object's cast shadow. First identify the editable state and every surface that must respond. Keep the camera steady while establishing the relationship; add camera motion only after attachment, visibility and lighting are correct.

## Contents

- [Choose the representation](#choose-the-representation)
- [Share state and coordinates](#share-state-and-coordinates)
- [Refract current content](#refract-current-content)
- [Edit printing on a surface](#edit-printing-on-a-surface)
- [Move a lamp and its illumination](#move-a-lamp-and-its-illumination)
- [Cast shadows onto several receivers](#cast-shadows-onto-several-receivers)
- [Move artwork through fixed folds](#move-artwork-through-fixed-folds)
- [Use the portable helper](#use-the-portable-helper)
- [Review mechanism and finish](#review-mechanism-and-finish)
- [Renderer references](#renderer-references)

## Choose the representation

Select `material-editing` with an inspected `editable-scene` asset. That asset must contain usable geometry or a declared surface mapping, editable text or graphics, material definitions, lights, receiving surfaces and a camera. Reference footage supplies visual evidence; acquire or author the scene data before declaring it ready.

| Route | Use when | Bound the claim |
| --- | --- | --- |
| Native 3D | Refraction, changing occlusion, curved printing or several light receivers carry the effect. | Use an actual transmissive material, surface geometry and lights. Record the renderer and its active features. |
| Calibrated 2.5D | The camera is fixed and inspected depth, normals, UV/displacement fields and masks cover the necessary view. | State the valid camera and movement range. Resample current content through those fields; retain receiver boundaries and occlusion. |
| Tracked compositing | Recorded action already supplies the important light and shadow changes, and graphics need registered attachment. | Preserve source lighting and its time. Supply a new scene model before claiming freely editable illumination. |

Use the existing screen-surface method for a flat display, or an ordinary text layer when there is no material relationship to demonstrate. Omit this method for decorative card motion and for claims about an editor's real functionality that have no product evidence. A rendered study can illustrate the mechanism without claiming a working editor.

## Share state and coordinates

Evaluate one state from absolute seconds: source content, design transform, object transform and light transform. Derive the visible content, material response and shadows from that state. A repeated evaluation of the same time must produce the same scene; seeking backward must restore the earlier text and pose.

Keep design, receiving surface, world and camera spaces distinct. For vector artwork, apply its design transform first, map the result onto the receiving surface, add a small offset along the surface normal, then apply the object's world transform. For a texture, sample the design with the inverse design transform from the receiver's UV coordinates. Both formulations leave the surface fixed while artwork moves across it.

Use one declared unit system and one owner for each transform. A cylindrical horizontal coordinate may be arc length in scene units, while a texture uses normalized UVs; convert explicitly. Parent the printed geometry and attached fixture parts to their subject. Keep selection boxes in screen space and derive their corners from the current projection. Selection handles are optional evidence of interaction, not a required film decoration.

Keep lights, exposure, tone mapping and random geometry fixed during a controlled text edit. Change only the intended input and its dependent appearance. Use geometry or cached simulation to define folds; never regenerate random creases on each frame.

## Refract current content

Place live text or an updated texture behind a closed transmissive object. Give the object valid normals, thickness, roughness and index of refraction, then render the current background through it. Use reflection sources that make its silhouette legible without erasing the distorted letters. Background movement must preserve the stationary object's geometry and lighting.

Test a narrow, high-contrast glyph crossing the object while the camera and glass remain fixed. Inspect its entry, center and exit in consecutive frames: the visible letter fragments inside the glass must follow the changed source. A static refracted image embedded in a moving layer fails this test.

Choose dispersion only if the renderer implements the intended model. Identify image-space channel offsets separately. The helper below supplies editable geometry; the caller must build the glass and optical scene. See the director's reflective-object staging method for material and highlight review.

## Edit printing on a surface

Keep text editable until its final source is shaped, then produce a surface texture or sufficiently tessellated vector mesh. Map the letters into the same local surface coordinates as the subject. Give the ink its intended roughness and lighting response, and let foreground geometry such as a rim, droplet or seam occlude it naturally.

Set the text anchor and fitting policy before typing. A fixed box may resize letters when the string changes; a fixed type size may require clipping or reflow. Choose explicitly and inspect deletion, an empty string and a substantially longer replacement. Preserve the subject pose and fixed detail through those edits.

Test two different words at the same pose, then move or tilt the subject. Inspect the most oblique view, the narrowest stroke and any foreground crossing. Screen-aligned type, sliding decals, mirrored winding, detached ink or letters passing in front of the rim require a mapping or visibility fix.

## Move a lamp and its illumination

Attach the fixture and its actual light source to one transform. Keep the shade's local source position and orientation stable. Use real receiving geometry for the wall, floor and nearby objects, with fixed environment light and exposure during the edit.

Move the lamp between positions that illuminate different surfaces. Inspect a fixed object region in both states: its brightness and warm/cool balance should change with the source's position and occlusion. A material's visible glow may show an emissive shade; use the native light or emission transport to produce the surrounding illumination.

Retain fixture contact and plausible source size. Review shadow softness, wall gradients and lost illumination when the light moves away. A translated soft disk over the image does not fulfill this scene contract.

## Cast shadows onto several receivers

Move one subject transform containing all its parts. Keep its support, wall, camera and light stable. Give each receiving plane real extent and orientation so one cast shadow can cross the floor/wall junction coherently. Resolve object contact, thin structures and transparent sections through the scene's visibility and material settings.

Test at least two lateral positions and one change in distance from a receiver when the scene permits it. Compare the cast silhouette with the actual subject, check continuity across the receiver junction, and inspect contact at its base. Do not keyframe a separate shadow shape or reuse a blurred subject duplicate.

Document transmission and caustic limits of the chosen renderer. An opaque shadow study demonstrates occlusion; a colored-glass claim needs a rendered transmitted response in the inspected output.

## Move artwork through fixed folds

Author or inspect one persistent wrinkled surface. Hold its geometry and camera still while changing the design offset in surface coordinates. Apply that offset before surface mapping so the same letter acquires different bending as it crosses different folds. Move individual design groups independently only when their attachment uses that same surface.

Tessellate vector artwork finely enough to follow the tightest visible fold; a large planar glyph face can bridge the surface and reveal detached edges. With texture mapping, retain sufficient UV density and sampling. Keep the printed result under the receiver's material shading and depth order, with correct clipping at boundaries and hidden folds.

Test a distinctive letter passing through two dissimilar creases, then moving back to its original offset. Check changed compression, surface contact, dark creases and identical return state. A permanently distorted graphic translated as a rigid layer fails the transfer.

## Use the portable helper

[scripts/editable_scene.py](../scripts/editable_scene.py) supplies Blender Python geometry utilities without additional Python packages. Load it inside Blender from the returned technique package root. It does not launch an editor, implement pointer interaction, infer geometry from video or promise real-time rendering.

| API | Contract |
| --- | --- |
| `planar_surface()` | Return a callable surface with horizontal `u`, vertical `v` in scene units and front normal toward `-Y`. |
| `cylinder_surface(radius)` | Return a cylindrical surface; `u` is arc length in scene units and `v` is height. |
| `parametric_surface(position_fn, epsilon=1e-4)` | Derive a surface normal from finite differences of the caller's position function. |
| `make_surface_mesh(name, surface, u_range, v_range, segments=(96,96), material=None, parent=None)` | Build the sampled receiving surface. Choose sampling for its curvature and delivery size. |
| `SurfaceText(...)` | Create native shaped text on a supplied surface. Set material, width/height caps or fixed `font_size`, design offset, normal offset, tessellation length, font, parent, horizontal `align`, vertical `align_y` and optional UV `bounds`. |
| `label.update(text=..., offset=..., width=..., height=..., font_size=...)` | Update specified fields and preserve omitted fields; explicit `width=None` removes the width cap. `label.object` exposes the scene object. Empty text clears its mesh. |
| `clip_polygon_to_bounds(points, bounds)` | Clip design-space polygons to `(u_min, u_max, v_min, v_max)` before surface projection. |
| `parent_local(child, parent, location=None)` | Assign a local parent relationship for content or fixture components. |
| `smoothstep`, `pose_at(seconds, keyframes)` | Evaluate deterministic interpolation for the caller's scene state. |

Set `align` to `LEFT`, `CENTER` or `RIGHT` for the horizontal glyph-bounds anchor. For typing that preserves the font size and baseline, use `width=None, height=None, font_size=<scale>, align_y="BASELINE"`. The size scales the native size-1 font geometry uniformly; `offset[1]` locates its baseline. Width and height, when supplied, remain upper fitting caps and can shrink longer strings.

The default `align_y="CENTER"` centers the glyph bounds. Use `width` and/or `height` for text designed to fit a box; this can resize letters when round caps or descenders change the bounds. A fixed bounding height is a different layout policy from fixed font size. Supply `bounds` for a finite receiver; without them, keep design offsets inside the valid surface domain.

The helper maps through caller-defined parametric surfaces. Import or author an appropriate mapping for another mesh; it does not automatically unwrap arbitrary assets. Inspect self-overlap, normal orientation and the chosen normal offset. Native font availability and glyph coverage remain the caller's responsibility; inspect the actual language and font rather than assuming the default font covers it.

The full repository includes `studio/editable-materials/study.py`, a set of separately selectable diagnostic scenes. From the repository root, sample a difficult optical interval:

```bash
blender --background --python-exit-code 1 \
  --python studio/editable-materials/study.py -- \
  --shot optics --output /absolute/study/optics \
  --frames 1,36,72 --width 960 --height 540 \
  --fps 24 --duration 3 --samples 48 --threads 8
```

Choose `label`, `light`, `shadow` or `wrap` to inspect that relationship. Omit `--frames` to render the complete selected interval. Pass `--helper /absolute/editable_scene.py` when the helper has been installed elsewhere. Pass `--font /absolute/font.ttf` for a chosen typeface. Frames use `t = (frame - 1) / fps`; the last frame is one frame interval before the duration. Native scene saving is optional through `--save-blend`. It stores the last evaluated scene and mapped mesh, without a persistent live FONT dependency or baked animation. Preserve the authoring script and editable source/clock and explicitly rerun them for later edits, or retain a native FONT source and explicitly remap it; opening the saved scene does not perform that work. Keep rendered frames, native scenes and encoded videos outside Git.

These authored diagnostics expose separate dependencies. Select new subjects, surface mappings, edit actions, composition and duration for the current product; their scene order and camera are not a production template.

## Review mechanism and finish

Complete both reviews when the brief calls for polished material imagery. A mechanism preview is appropriate evidence for a skill implementation; a requested finished film must also meet its visual target. Keep the deliverable label tied to the original scope.

| Review | Inspect | Reject |
| --- | --- | --- |
| Dependency correctness | Current text through glass; attached type after edits; light response on several objects; coherent shadow receivers; changed deformation across fixed folds. | A dependent layer freezes, drifts, updates a frame late or survives after its source changes. |
| Visual finish | Distinguishing silhouette, thickness, bevels, fine surface detail, type design, reflections, contact, controlled contrast and clean negative space. | Generic geometry stands in for required asset detail, highlights erase form, or ink appears detached. |
| Temporal stability | Fastest edit, empty/replacement text, visibility changes, difficult fold crossings and return pose. | Sampling flicker, changing random detail, popping normals or inconsistent seek results. |
| Delivery review | Encoded frames at the intended viewing size, complete normal-speed playback and requested sound. | An unperformed playback or listening check is reported as complete. |

For reduced motion, hold the camera and show two deliberately chosen edit states with adequate reading time, or use a short, slow edit path. Preserve the dependency itself. Record actual renderer, device, sampling and color settings with the inspected output; qualify approximations where they affect the visible claim.

## Renderer references

Use the native renderer's [Principled BSDF transmission and IOR controls](https://docs.blender.org/manual/en/4.3/render/shader_nodes/shader/principled.html) for the glass scene, and inspect its [UV texture spaces](https://docs.blender.org/manual/en/4.3/modeling/meshes/uv/uv_texture_spaces.html) when supplying a texture mapping. These links describe Blender 4.3; verify the actual installed version and inspected render settings.
