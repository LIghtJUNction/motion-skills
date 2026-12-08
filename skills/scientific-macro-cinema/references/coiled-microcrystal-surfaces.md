# Coiled surfaces and attached microcrystals

Use this method when the fold, inner cavity and surface coating need to read as one tactile object. Give the viewer a clear change to observe: a membrane curls, a coating develops, or an opening reveals a deeper layer. Classify invented forms as authored abstractions; attach scientific claims only to the evidence that supports them.

## Build three scales with different jobs

| Scale | Build | Inspect |
| --- | --- | --- |
| Body | A continuous sheet or shell with thickness, an open cavity and a deliberate silhouette | The form reads in flat shading with all grains and glow disabled. |
| Structure | Folds, rolled edges, ridges or broad corrugation connected to the body | Adjacent layers keep clearance and the cavity remains readable through the movement. |
| Detail | Attached crystals, shallow relief and restrained roughness variation | Grains make contact, catch light and survive the final encoding without dominating the silhouette. |

Choose the hierarchy from the delivered pixels. Begin with a few resolvable grains in the important close view, then add smaller detail where it changes the material. Use shading for detail too small to affect silhouette or parallax. Uniformly dense spheres create a beaded coating; vary crystal proportions and facet directions when the intended material needs a broken, granular surface.

## Construct the membrane before decorating it

Author a surface `S(u, v, t)` with stable local coordinates and consistent topology. Let one coordinate follow the roll or fold and the other span the sheet. Control the opening, radial growth, pitch and edge waviness independently so a camera change can reveal actual depth. Add thickness appropriate to the closest rim view, preserve the intended winding and inspect normals on both sides.

Use broad deformation for the main curl and lower-amplitude deformation for edge variation. Give irregularities stable coordinates and a declared time law. Keep a recognizable opening or ridge through the transformation so the viewer can follow the same object across scales. A procedural construction can be fully authored; describe it as a simulation only when the relevant behavior is actually solved.

Check the open cavity, narrowest layer gap and strongest deformation in a clay render. Repair collisions, zero-thickness edges and an accidental closed center before increasing surface detail. A surface should remain legible under ordinary lighting; emission and shallow focus can then support the image.

## Attach grains to a persistent surface

Sample grain locations once on the undeformed surface, storing a surface coordinate or triangle index plus barycentric weights. Retain a stable grain ID for size, orientation, material and appearance time. Evaluate the corresponding location and local normal after deformation. Rebuilding a scatter from a new random sample each frame creates crawling detail even when the overall shape moves smoothly.

For a coordinate surface, use the attachment relationship:

```text
surface_point_i(t) = S(u_i, v_i, t)
normal_i(t) = normalize(cross(dS/du, dS/dv))
grain_center_i(t) = surface_point_i(t) + normal_i(t) * contact_offset_i
```

Choose `contact_offset_i` from the grain's support distance along the surface normal, allowing a deliberate small embedding depth. A uniform radius works for spheres; faceted or elongated grains need their actual orientation and extent considered. Move orientation with the local surface frame and retain a seeded in-plane twist. Inspect a few tracked grains at the opening, maximum deformation and held result.

In Blender, use Geometry Nodes to distribute points, carry attributes and instance grains. The distribution node provides stable IDs for surviving points, but that alone does not lock membership through changing topology or a changing scatter configuration. Preserve the rest-surface sample and its attachment mapping when the shot requires fixed membership. Drive a coating reveal with stored per-grain thresholds or an explicit surface growth field; avoid reseeding or replacing every grain during growth.

Keep the prototypes instanced until a downstream operation requires real geometry. Use a small authored family of faceted grains, variation tied to IDs, and a density field attached to the surface. Concentrate detail where it reveals a rim, curvature or material boundary; leave quieter areas that let the fold remain visible.

## Light the material and the cavity together

Use a broad source to describe the continuous surface and a controlled grazing contribution to reveal grains. Place reflections in world space and inspect the surface at several poses. A highlight should move across facets as the object or source moves. Keep enough shadow in the inner cavity to show depth.

Choose the coating and membrane responses separately. Roughness controls highlight spread; metallic response, transmission and subsurface response each need a reason from the intended material. Keep bright reflections within the chosen color transform's usable range. A nearly white clipping plateau erases the very grains the shot needs to show.

When light is meant to emerge from the opening, place an emissive surface or a light in the cavity. Let geometry occlude it and illuminate nearby walls. Adjust source size and exposure before adding a restrained glare pass. Verify the uncomposited image still contains the opening, wall shading and rim thickness. Use volume scattering only when the scene needs visible light in a medium.

## Focus on an inspectable feature

Place a focus target at the lip, contact patch or fold intersection that carries the shot. Evaluate its position from the same surface state as the geometry. Set lens, sensor size, camera distance and aperture together; judge the resulting blur at output size. Strong blur can separate foreground and background while a useful strip of grains and its supporting membrane remain sharp.

Keep the focal target stable during a reveal unless focus transfer itself communicates a new relationship. Time any transfer with the arrival of that relationship. Independently easing the camera, object and focus without checking their relative distances often produces unintended focus hunting.

Use the camera to expose curvature, the gap between layers or a change of scale. A slow orbit, a restrained pullback and a fixed close view answer different questions. Choose the one the shot needs. Keep adequate clearance through the whole path and inspect near clipping in the deepest view.

## Choose and call the production tools

Use an available DCC renderer capable of the actual surface, instances, lighting and depth of field. Blender Geometry Nodes with Cycles is one suitable route; an existing equivalent production setup can also satisfy these relationships. Use a procedural solver when coupled deformation, collision or growth requires it. Authoring scripts may construct and animate the native scene, launch the renderer and assemble the output.

Render a proof containing the narrowest cavity, bright grain highlights and an out-of-focus foreground edge. Inspect its geometry, material and temporal stability before locking the full film. Record the engine and actual device used. Save the editable scene or reproducible scene source, material setup and timing; place generated media in the designated artifact destination.

## Review the encoded passage

| Failure in the image | First change to make |
| --- | --- |
| The body resembles a smooth generic ring | Revise the sheet topology, open rim and layered silhouette before adding detail. |
| Grains float or swim | Fix surface attachment, local frames and stable membership. |
| Every grain becomes a bright dot | Adjust source size, grain roughness, scale distribution and exposure. |
| Fine detail flickers or disappears after denoising | Inspect consecutive rendered frames, increase necessary samples and enlarge or simplify detail at the delivered size. |
| The glowing opening looks pasted on | Rebuild cavity depth, source placement and occlusion; inspect without glare. |
| Nothing important stays sharp | Move the focal target or broaden focal depth until the intended relationship is readable. |
| Export shifts contrast or hue | Inspect the decoded source range and matrix, perform the required pixel conversion, and verify the final encoded color properties. |
| New sections repeat the same action in another color | Change the material event, topology, viewing question or consequence. Keep color serving that change. |

Read the actual decoded source range and matrix before encoding; resolve missing color properties from the renderer's output settings rather than assuming them from the file type. Convert pixel values when the delivery space requires it, and preserve correctly converted intermediates during compositing. Changing labels alone leaves those values unchanged; repeating a full-to-limited conversion compresses contrast. Probe the final `pix_fmt`, `color_range`, `color_space`, `color_primaries` and `color_transfer`, and compare a known dark or light region when investigating a mismatch.

Check a short consecutive-frame passage at the densest detail and fastest movement, plus the held result. Review the final compression at normal size. Keep selected-frame review, full playback and actual sound listening as separate records. A neutral [surface diagram](../assets/templates/coiled-microcrystal-surfaces.svg) can explain the construction; rendered evidence is required to judge the photographic result.

## Tool references

- [Blender: Distribute Points on Faces](https://docs.blender.org/manual/en/5.4/modeling/geometry_nodes/point/distribute_points_on_faces.html) describes transferred attributes, stable point IDs and distribution controls. Check the installed version's interface before wiring nodes.
- [Blender: camera depth of field](https://docs.blender.org/manual/en/4.4/render/cameras.html) documents focus-object, focus-distance and aperture controls.
- [Blender: Cycles sampling](https://docs.blender.org/manual/en/5.4/render/cycles/render_settings/sampling.html) documents adaptive sampling and denoising controls. Inspect detail after denoising rather than treating a sample count as an image-quality verdict.
- [FFmpeg: scale](https://ffmpeg.org/ffmpeg-filters.html#scale-1) documents pixel conversion with explicit input/output matrices and ranges; [setparams](https://ffmpeg.org/ffmpeg-filters.html#setparams) sets frame properties for downstream processing.
