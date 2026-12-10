---
name: layered-mask-reveal
description: Reveal meaningful product content through stable openings, moving covers or a shared light sweep across a motion poster. Use for interiors, dependency boundaries, progressive access and material separation when changing visibility explains the subject. Derive the shape, reveal order and pacing from the product; avoid generic wipes, copied peel scenes and unsupported physical claims.
---

# Layered Mask Reveal

Explain a hidden layer by controlling what covers it. Keep content, aperture, moving coverage and camera ownership explicit so the reveal stays attached to the subject.

## Choose the relationship

1. Name the foreground, allowed opening and content behind it. State what the viewer learns when visibility changes. Use an ordinary cut when uncovering adds no meaning.
2. Classify the view as recorded, modeled or illustrative. A mask does not prove access control, throughput or a material property. Preserve the evidence status of the exposed content.
3. Choose a stable opening with a moving backing for an unchanged contour; choose a deforming foreground when its separation helps explain the subject. A flexible cover is an optional implementation of the same coverage relationship.
4. Design the opening, progression, final coverage and readable holds from the actual product. Dependency order, a diagnostic cross section and selective access call for different geometry and timing. Do not keep a fixed rectangle, sweep or closing logo across briefs.

## Assign layers and coordinates

| Owner | Responsibility |
| --- | --- |
| Content | Its own imagery or geometry, evidence status and subject/world attachment |
| Aperture | The allowed opening, fixed to the subject unless its shape intentionally changes |
| Coverage | The moving blocker or cover, its progress and any deformation |
| Camera | Projection from declared local coordinates into the delivered view |

Calculate aperture and gate coverage in the same subject space. Transform them with the subject. A camera move may change the projected area but must not change which subject points are exposed. Give any world-attached content an explicit transform relative to that opening.

For a digital underlayer, use `contentAlpha * apertureCoverage * openGateCoverage`, with each coverage in [0,1]. This describes an authored compositing model; it does not identify how a reference was made. Composite an opaque backing for closed regions, then the gated content and remaining foreground in the correct depth order. A cutout foreground already excludes its holes; do not apply the aperture to that foreground again.

A curled foreground can pass in front of an already opened region. Account for that final occlusion separately; a growing aperture alone is insufficient. Feed one separation boundary into both the mask and the material deformation. See [material-peel.md](references/material-peel.md).

Use consistent straight or premultiplied alpha throughout the pipeline. Premultiplied RGB must receive the same coverage factor as alpha. Inspect soft edges over both light and dark backgrounds for fringes and content leaks.

## Direct the reveal

Establish the contour or covering surface long enough to recognize it. Move the boundary through meaningful regions, pause where new information needs reading time, then settle into a deliberate partial or complete reveal. The order can change when the message requires it; this is not a fixed storyboard.

Keep captions outside the moving matte. Check narrow openings at delivery size before adding blur or camera travel. If a real interaction drives the reveal, bind its affordance and progress to the same verified event; otherwise describe the movement as staged illustration.

Preserve the final progress, exposed region and subject anchor for the next shot. A following close-up must not silently reset the cover. For reduced motion, use a few settled coverage states with readable holds while preserving visibility order.

## Implementation choices

- [Stable aperture and backing](references/aperture.md): vector mask, stencil, alpha matte or physical opening with a sliding backing.
- [Flexible foreground](references/material-peel.md): shared separation edge, attached region, free edge and coherent depth cues.
- [Light sweeps across a motion poster](references/light-sweep.md) use one moving boundary to reveal different textures, marks or lettering on aligned surfaces. Verify the full reading interval and the loop of every moving layer.
- [Registered image treatments](references/structured-coverage.md): blend paired treatments before aperture clipping; separate selection events from coverage lifetime and interruption.
- Use the [coverage helper](references/helper-api.md) in [coverage.mjs](scripts/coverage.mjs) for boundaries, coordinate transforms and clear reading intervals.

## Composition contract

Pass content and foreground IDs, evidence status, aperture and gate spaces, transforms, alpha convention, shared progress, camera owner and readable holds. Yield final coverage, remaining foreground pose, exposed content transform and the next shot's retained anchor.

Combine with subject-registered-overlays when a newly exposed feature needs a callout: attach the annotation to the actual feature after it becomes visible. Combine with a UI demonstration only when its input and visible response are supported. Let one owner control the camera and a different owner control visibility progress.

## Acceptance

- Inspect the closed state, first opening, narrow-detail crossing, largest fold if present, last hidden detail and settled handoff.
- Hold progress while changing the camera: the same subject points stay exposed. Hold the camera while changing progress: only the declared coverage changes.
- Inspect mask and foreground passes separately for double edges, detached shadows, unwanted gaps and self-overlap errors.
- Check readable detail, edge flicker and caption separation at the smallest delivery size.
- Verify that another product changes the chosen opening and reveal logic, not only colors or titles.
- Report sampled-frame inspection, exported playback and audio review separately.

The [neutral layer study](assets/templates/reference.svg) illustrates ownership only. Rebuild its geometry and composition for the brief.
