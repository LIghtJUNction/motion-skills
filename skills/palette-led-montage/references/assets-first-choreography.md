# Animate a cast of image assets

Build the visual cast before building the motion system. A photograph, logo, texture or cutout supplies shapes and surface detail that the choreography should make useful. Choose the media for this film's subject, then design how those images gather, separate, deform and change roles.

## Contents

- [Read the reference](#read-the-reference-without-inventing-its-production-history)
- [Curate and prepare assets](#curate-a-cast-with-distinct-jobs)
- [Compose the transforms](#give-every-asset-a-local-body-and-a-shared-world)
- [Build material changes](#deform-the-picture-with-its-surface)
- [Connect the edit and sound](#give-the-boundary-one-owner)
- [Use the image-plane helper](#use-the-image-plane-helper)
- [Review the result](#review-the-result-as-a-film)

## Read the reference without inventing its production history

Record what is visible at the level needed to reproduce the effect: an object keeps its silhouette, its surface changes color, a group turns in perspective, or a cut transfers attention to a close view. Inspect adjacent frames at the transition. A contact sheet can reveal the state sequence; use playback to assess its pace.

Separate an observed effect from a proposed implementation. A rotating photographic cutout may be an image plane, a depth-warped image, a native model or generated footage. Choose a practical method for the new brief without asserting which software created the reference.

Distinguish a color treatment from a measurement. A human silhouette with red/yellow remapping can inspire a false-color treatment; describe it as art direction unless the input is actual calibrated thermal imagery. Retain the readable silhouette or landmark while the palette changes.

Extract the reusable relationship rather than the exact cast and order. A group can establish where an asset belongs; a close view can expose its material; a return can confirm its identity. A ring is one possible arrangement. A shelf, stack, procession, woven field or typographic composition can establish a different spatial rule.

Keep the reference's identifiable media, branding and soundtrack out of the reusable package. Store observation timestamps and the original source privately in the production project. Obtain or generate the new cast for its own purpose.

## Curate a cast with distinct jobs

Start with a compact asset board containing the actual images at their proposed on-screen sizes. Select objects that are related to the concept and visibly different in silhouette, surface and scale. Give the strongest subject room to dominate a shot before adding supporting detail.

| Asset family | A useful motion relationship | Detail to preserve |
| --- | --- | --- |
| Brand mark or logo | Stamp, unfold, rotate, assemble or transfer between surfaces | Recognizable contour and required brand proportions |
| Photographic object cutout | Turn in a group, pull into close view, pass in front of another object | A distinguishing landmark and credible cutout edges |
| Paper or printed image | Fold, tear-reveal, roll, fan or ripple | The print moving with its support |
| Material texture | Cover a deforming surface or reveal a material contrast | Scale, UV attachment and lighting relationship |
| Botanical or organic cutout | Bloom, spread, overlap or yield to another subject | Delicate alpha edges and a believable motion origin |
| Authored graphic accent | Mark an impact, attach to a corner or conceal a transition | A specific event or attachment point |

Use enough assets to establish the requested richness, and record their contributions off-screen. Repeating one image many times changes instance density; it does not add distinct source material. Choose the final count from the cast and the edit, not from a quota.

Prepare an asset manifest alongside the production source. Keep source IDs stable when an image is cropped, recolored or reused; give repeated on-screen copies separate instance IDs. Record derived assets as variants of the source so that replacements and license reviews remain tractable.

| Manifest field | Record |
| --- | --- |
| `id`, `path`, `kind` | Stable source identity, local file and image/video/vector/texture type |
| `origin`, `source` | User-provided, generated, downloaded or authored; source URL or retained generation prompt |
| `rights`, `credit` | Actual license or authorization evidence and required attribution; mark unresolved status explicitly |
| `dimensions`, `crop` | Decoded source dimensions and the intended source-pixel rectangle |
| `alpha`, `sampling` | Inspected transparency behavior and smooth or nearest sampling |
| `pivot`, `landmarks` | Local attachment point and any identity or contact anchors |
| `role`, `uses` | Why the asset belongs and which states use it |
| `variants` | Derived cutout, recolor, treatment or resolution with its parent source ID |

Download from a source whose rights can be checked, or generate original imagery. A logo's availability for download does not itself establish brand permission. Preserve the real terms and credits; do not label all downloaded media as public domain or all generated outputs as third-party-free.

Keep binary media in the project's media delivery location, separate from source control when the repository requests it. Retain relative paths, acquisition notes and a reproducible asset inventory in source. Keep credentials and temporary transfer URLs out of manifests.

### Prepare transparent cutouts and atlases

Inspect each cutout on both light and dark backgrounds at its largest planned scale. Check pale or dark fringes, missing holes, isolated specks, accidental shadows and clipped tips. A white-looking background is not evidence of transparency; inspect the alpha channel.

For an atlas, give each crop enough padding to prevent neighboring cells from entering a filtered sample. Check the exact crop against the decoded image dimensions. Preserve the object's aspect ratio, set its pivot from the visible body, and treat transparent margins separately from its visible extent.

Separate color and alpha processing. Use premultiplied-alpha handling consistently when filtering, blurring or exporting. Avoid coloring transparent RGB pixels into a visible halo. Dilate edge colors or adjust sampling only when an inspected fringe needs correction; preserve soft edges such as hair, clouds and petals.

Choose sampling deliberately. Pixel-art sources need a nearest-sampled treatment at chosen scale steps; photographs usually need filtered sampling. A small bitmap enlarged into a hero close-up needs a higher-resolution source or an intentional print/pixel treatment, not an unreported quality loss.

Prepare a large hero asset separately when a crowded atlas cannot supply enough source pixels. Favor fewer legible foreground objects over an unreadable cloud of tiny cutouts.

## Give every asset a local body and a shared world

Assign separate ownership to source sampling, deformation, object pose, group pose and camera. Compute all of them from the same presentation time so a render can seek to any frame. Keep persistent state only when the scene uses a deterministic simulation cache.

Use this transform order when it matches the renderer: source crop and UV coordinates → local surface deformation → object scale/rotation/translation → group transform → camera projection → screen composition. A different engine convention is acceptable when it is declared and used consistently.

Keep source identity and instance identity distinct. One camera image can have several visible copies, but the camera that leaves a group for a close view must keep its own instance ID and attachment landmarks. Replacing it with an unrelated image changes identity even when the two shapes resemble each other.

Build group movement from an explicit relationship. A shared orbit, spring rail, fan pivot or packing layout gives the audience a rule to follow. Local spin, wobble and deformation should respond to that relationship or an event, with different amplitudes where the materials differ.

Make depth readable through relative size, overlap, perspective, restrained shadow and selective focus. Sort transparent nonintersecting planes from far to near, with deterministic tie order. Intersecting surfaces need per-triangle ordering, clipping or a renderer with an appropriate depth strategy; sorting whole objects by their centers can produce wrong occlusion.

Avoid giving every image the same sinusoidal float. Shared timing can bind the cast, while distinct local actions preserve the difference between metal, paper, a photograph and a soft object. Keep random seeds stable when variation is useful.

### Carry an asset between group and detail

1. Identify the outgoing instance, source crop, pose, screen landmark and velocity at the handoff time.
2. Define its detailed view from the same instance and source, with a specific visual discovery.
3. Let one evaluator own its pose during the handoff; remove the group's duplicate draw for that interval.
4. Preserve the chosen position, direction or contour through a continuous move or an explicit match cut.
5. On return, sample the group's current time and target pose. Rejoin that moving state instead of an obsolete saved position.
6. Inspect both ends with neighboring frames. Check duplicate ghosts, jumps, depth changes and accidental stops.

Use a direct cut when it expresses the relationship more clearly. Do not stretch a move into a long interpolation solely to claim continuity. Record which property survives each cut and which property intentionally changes.

## Deform the picture with its surface

Attach source UV coordinates to a mesh or image strip before deformation. Move the geometry while preserving those coordinates. The printed detail should bend, stretch or fold with the support; a moving mask over a stationary image produces a different relationship.

Choose a deformation from the asset's role. A flexible photograph can curl around a cylinder, a tape-like strip can wave, a collage tile can fold on a hinge, and an inflated mark can squash with a delayed recovery. Keep the identity landmark readable during the strongest part of the action.

| Treatment | Construction | Inspect at maximum action |
| --- | --- | --- |
| Bend or curl | Subdivide a plane and map its rest coordinates to the bent surface | Texture sliding, stretched border pixels and visible polygon steps |
| Accordion or hinge fold | Keep panels rigid and rotate around shared hinge edges | Gaps, detached panels and back-face treatment |
| Directional smear | Sample strips from a chosen source frame with a bounded amount envelope | Source seams and a missing resolved arrival |
| Squash and recovery | Animate local shape around a declared pivot or contact | Drifting contact, implausible uniform wobble and lost silhouette |
| False-color passage | Remap an image-derived signal using an authored palette | Clipped detail, unintended alpha changes and unsupported measurement claims |
| Silhouette transition | Derive the matte from the same source and transform | Misregistration during the representation change |

Treat a texture as a surface input when surface motion is the subject. Give a foil, paper or print map an appropriate spatial scale; a tiny repeated texture can reveal a tiled pattern in a large close view. Keep photographic lighting baked into an asset distinct from any real-time light added by the compositor.

Use subtle shared finishing to bring heterogeneous material together: a limited field palette, consistent print grain, compatible edge treatment or a common lighting direction. Preserve enough original variation to make the different materials worthwhile. A uniform recolor should not erase all surface distinctions.

Give attached accents the same deformation and pose path as their landmark. A sparkle on an object corner should follow that corner. A stroke that wipes the screen belongs to the screen compositor instead. Declare the attachment space explicitly.

## Give the boundary one owner

Build the timeline from visible events such as a group opening, a selected object crossing the camera, a fold contacting its neighbor or a composition settling. Record absolute times and the outgoing and incoming owners. Let the compositor resolve overlap and coverage once.

Choose cuts, smears, foreground occlusions or material substitutions from the relationship. Keep a resolved destination visible after an intense transition. Vary the amount of time spent on recognition, acceleration and consequence; equal-length demonstrations usually flatten the progression.

Use sound to reinforce selected events. Keep music running across ordinary cuts and reserve discrete impacts for meaningful contacts or changes. A detected transient is a timing candidate; listening establishes whether it is speech, a musical accent or an action sound. Do not infer a confirmed BPM from a few cut intervals.

Record `event_id`, `time`, `asset_instance`, `action`, `audio_anchor` and `offset` when picture and sound share a cue. Keep any source-video clock separate from the edit clock. Derive each cue from the final retained take and inspect its encoded placement.

Apply the director's showcase defaults: no persistent technique labels, shot counters or explanatory prose. Use text only when it serves the brief, has a readable interval, or is itself the animated material. Record coverage and technical details in the production notes.

## Use the image-plane helper

Use [asset-plane.mjs](../scripts/asset-plane.mjs) for a renderer-independent cropped mesh, its separate object/group poses and camera projection. The helper returns data; the project renderer owns image loading, alpha, material sampling, triangle drawing, clipping and the edit.

```js
import {assetPlane, poseAssetPlane, projectAssetPlane} from '../scripts/asset-plane.mjs';

const mesh = assetPlane({
  sourceWidth: 2048, sourceHeight: 2048,
  crop: {x: 512, y: 0, width: 512, height: 512},
  width: 2, height: 2, columns: 12, rows: 8,
  deform: ({x, y, s}) => ({x, y, z: bend * Math.sin(Math.PI * s)}),
});
const world = poseAssetPlane(mesh, {
  local: {rotate: [0, turn, 0], translate: [1, 0, 0]},
  group: {rotate: [0, 0, groupTurn]},
});
const view = projectAssetPlane(world, {
  distance: 6, focalLength: 900, center: [640, 360],
});
```

Resolve the import relative to the caller. `bend`, `turn` and `groupTurn` are authored values sampled from the project's timeline. The sample demonstrates ownership and supplies no animation preset, material choice or prescribed camera move.

UV coordinates use the full source image with a top-left origin. Local plane dimensions use declared world units; x points right, y down and z away from the viewer. The helper preserves UVs through deformation and both poses. Adapt UV orientation and triangle winding to an engine that uses a different convention.

Each pose applies scale, rotations X/Y/Z and then translation. The camera sits at `(0,0,-distance)` and faces positive z; `focalLength` and `center` are output pixels. Projection rejects a plane crossing its near boundary. Reframe it or use native clipping for a camera-through-object shot.

Use `orderAssetInstances` for nonintersecting transparent planes with unique instance IDs and positive camera-space `depth`. It returns a new far-to-near array; equal depths use the ID for a stable order. Per-object ordering has a limited scope and does not resolve intersecting folded surfaces.

Run `node --test scripts/asset-plane.test.mjs` from the technique package to check cropped UV attachment, transform order, depth ordering and invalid camera/crop handling. These checks support geometric correctness; inspect rendered sampling and the actual film separately.

## Review the result as a film

Render the hardest deformation, the densest group view and a group/detail handoff using final assets before expanding production. Inspect at full output size and at the intended small viewing size. Fix a weak composition or unreadable asset by changing scale, staging or timing.

| Review scope | Evidence to retain | Rework trigger |
| --- | --- | --- |
| Asset participation | Per-shot source/instance inventory and representative frames | Images only decorate a primitive animation or disappear below readable size |
| Material variation | A visible role for each retained material family | All subjects use the same motion and surface response |
| Identity and handoff | Adjacent frames at extraction, close view and return | Duplicate instance, crop change, landmark jump or stale rejoin pose |
| Surface attachment | Maximum bend/fold and moving texture landmarks | Image swims beneath geometry or clips beyond its source |
| Alpha and depth | Light/dark edge checks and overlap frames | Halos, atlas bleed, transparent rectangles or reversed overlap |
| Composition | Muted complete playback at delivery size | A generic equal-size logo cloud, constant maximum density or competing focal objects |
| Rhythm and sound | Complete playback with audio plus encoded timing measurements | Repeated arbitrary whooshes, cluttered accents or truncated tails |

Keep frame review, full playback, listening and user acceptance as separate records. Mark an unperformed scope pending. Do not invent ownership, a source production method, subjective listening or approval from successful encoding.

Retain the original asset files, manifest, editable choreography and source-to-output mapping with the project. Deliver the requested encoded film and preview. Reuse the method by changing the cast, relationships and material behavior for the next brief.
