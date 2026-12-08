# Capture stages and reveal a render

## Keep three independent states

Treat construction, inspection and presentation as separate controls. A completed model can be viewed as clay or colored by object; a partial model can already have final materials. Preserve those distinctions when editing a process sequence.

| Control | Owns | Record |
| --- | --- | --- |
| Construction | Component existence, refinement, parent transforms, placement, layer masks | Stable IDs, dependencies, final transforms, start/end seconds |
| Inspection | Solid/clay, wire overlay, object colors, section views, material inspection | View mode, overrides and diagnostic layer visibility |
| Presentation | Camera, lights, exposure, focus, composition | Camera transform/lens, target, frame time, color pipeline and final state |

Sample construction once at time `t`. Derive the diagnostic and finished passes from that state. Then evaluate a shared camera and apply each pass's declared appearance. Every pass in a registered comparison uses the same dimensions, projection, clipping planes, crop, geometry state and sample time. If motion blur is enabled, use the same shutter interval and motion samples. Use a deliberate cut for independent captures whose views cannot be registered.

## Record the usable stage set

Keep a compact record beside the project's editable source. Use seconds for editorial timing and declared units for spatial coordinates. Preserve a captured timestamp separately when it matters; scene time and capture time serve different purposes.

| Field | Meaning |
| --- | --- |
| `id`, `evidence` | Stable stage identity; `captured` or `reconstructed` |
| `source` | Existing project checkpoint, render, recording or newly authored scene |
| `construction` | Present components, level of detail, layer membership and settled state |
| `view` | Clay, object colors, wire, material, lighting or final appearance |
| `camera` | Available camera, frame/crop, units and whether new viewpoints can be rendered |
| `editorial` | Passage interval, entry/exit anchor and changed-state reason |
| `final` | Inspected final-state source and correspondence of components/layers |

Use actual locations in production records. Do not place private sources in distributable skill files. Reordered real checkpoints retain their provenance, while the film's editorial sequence remains explicitly authored. If capture history is unavailable, use a reconstructed stage set and state that in delivery notes without filling the film with technical labels.

Raw screenshots are design references. They may establish silhouettes, light direction, visible grouping and composition; they do not establish hidden geometry or a navigable camera path. Rebuild the necessary scene for a newly authored process demonstration, or stay within the inspected views. Do not run frame interpolation and describe the result as recovered original construction.

## Capture while making a new work

Save useful checkpoints when a meaningful decision changes the image: composition, structure, major components, visible detail, material response, light and final finish. Capture only stages needed by the brief. Retain editable state or deterministic parameters when available, rather than relying on screenshots alone.

Keep component IDs and world scale stable. Retain the intended final camera or store a separate comparison camera that can be reapplied. Store the final state before adding display-only assembly offsets. Preserve the authored scene and direct the process sequence through reversible visibility, overrides or animation tracks.

For native 3D projects, use collections or equivalent groups for construction layers, separate view layers for diagnostic appearances, and one camera rig for paired renders. In a raster compositor, preserve source layer alignment and the common canvas transform. In vector or typography work, preserve path IDs, shape correspondence, baseline and final spacing before animating stroke construction or fills.

## Reconstruct from a finished editable project

Build a display sequence from actual component or layer relationships. Establish final transforms first, then author controlled offsets, visibility and refinement. Connect entry paths to real interfaces, masks or drawn paths. Record which sequence choices are explanatory rather than historical.

Give refinement a visible effect. A low-detail silhouette becoming a rounded object, a cutout gaining thickness or a glyph path becoming a filled contour changes geometry or composition. Object-color inspection changes how existing parts are identified. Materials change surface response. Keep each change honest and separately adjustable.

For repeated parts, stagger functional groups or travel along the real construction axis. Derive local timing from the project's needs; random delays and arbitrary directions make it harder to recognize the structure. Resolve dependencies before animating final closure. The timeline helper checks scheduling dependencies, while the scene author checks physical clearance.

## Composite a registered handoff

Let `D(t)` be a diagnostic frame and `F(t)` the finished appearance of the same construction and camera state. Composite a declared mask `m(x, y, t)` as:

```text
output = (1 - m) * D + m * F
```

Use a scene-space boundary projected through the shared camera when it should remain attached to the subject. A screen-space wipe is valid when it is explicitly an editorial comparison. Keep premultiplied-alpha handling and color space consistent; inspect seam halos and exposure jumps. At `m = 1`, the result must be the intended finished image without a residual diagnostic layer.

When actual geometry or layers change, evaluate that change in the construction state. Do not hide incompatible silhouettes behind a soft dissolve. Use paired states with designed correspondence, a visible build, an occlusion or a clear cut.

Make progressive lighting readable through a real change in volume, reflection or contact shadow. Keep the completed geometry stable during a material-only comparison. Avoid fake render percentages or invented sampling counters. If an actual progressive-render record is shown, retain its real context and remove any unsupported performance claim.

## Finish and inspect

Decide the beauty interval from the viewing context and film length. A short study may need a few seconds; a very short insert may hand its final state directly into the next shot. Treat such timings as editorial decisions rather than package constants.

Inspect a matched pair at the transition's start, midpoint and end. Compare stable edges, object IDs, projection and focus. Check the actual encoded frames around component contact, a mask crossing a thin feature and the removal of diagnostic overlays. Review camera movement and the complete passage at normal speed separately from those stills.

Export through the project's existing renderer, retaining editable sources and the stage record. Keep generated frames, recordings, videos and large scene binaries outside Git. Preserve stage availability and review status accurately; a declared plan is not a captured or rendered stage set.
