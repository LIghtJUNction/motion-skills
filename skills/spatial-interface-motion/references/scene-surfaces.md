# Screen content in a spatial setting

Use a spatial setting when it explains the display's scale, viewing context or placement. A room, reflective floor and viewer silhouettes are optional; omit them when they merely decorate the content.

## Assign spaces and clocks

Define three spaces: content pixels or UV coordinates, the display surface in world coordinates, and the camera projection. The display owns its boundary and maps the content into it. The camera owns the viewpoint. Keep readable content inside the display's actual visible region.

Drive displayed content, reflections and content-dependent illumination from the same media time. Keep any deliberate response lag explicit. Do not keyframe an attractive reflected image independently of the screen; cuts and freezes must agree.

## Build the setting honestly

Declare whether the scene is a real recording, a composited mockup or a rendered model. A plausible room does not establish a real installation, calibrated screen brightness or product deployment.

Use actual dimensions when scale matters. If a reference figure or other familiar object supplies scale, keep its size and placement coherent with the environment. Do not invent an audience or a venue as evidence of adoption.

For a flat compositing workflow, track or define the display's corner mapping and retain it across frames. For a 3D scene, use consistent camera, surface normal and texture coordinates. Watch the most oblique view for texture cropping and unreadable text.

## Couple reflections and illumination

A reflection belongs to its receiving surface. Derive its position from the reflected camera or an appropriate surface projection; a vertical flip of the displayed screen is only valid for a deliberately simplified composition. Account for the receiver's extent and objects that occlude it.

Choose roughness or blur to represent the intended material and preserve the screen's recognizable timing. Keep reflected contrast subordinate to the displayed content. Do not clip highlights solely to create spectacle if the content itself must remain readable.

If screen brightness drives room illumination, derive that change from a declared image statistic, sampled regions or the renderer's emission model. Preserve its time alignment through bright-to-dark transitions. A brightness cue is illustrative unless exposure, photometric units and calibration are established.

## Extend a display into an editable material scene

Read [editable material scenes](editable-material-scenes.md) when content is printed on a curved or folded object, viewed through glass, or changed together with light and shadows. Keep the existing content/surface/world/camera separation. Apply a movable design transform before the fixed surface mapping, so a letter receives new deformation as it crosses a fold.

Attach an actual light to the lamp that moves, and give cast shadows their real receiving planes and occluders. A recorded display, a rendered physical scene and a fixed-view composite need different evidence; choose the representation that covers the requested edit and state its supported view range.

## Handoff and checks

Pass the media time, UV mapping, surface transform, camera, reflection receiver and exposure state to the next shot. Protect the source clock while changing viewpoint. Keep evidence labels outside the display texture when they describe the whole shot.

Inspect a bright frame, a dark frame, a content cut and the most oblique view. Check that reflected timing and visible occlusion agree, the display boundary stays attached, and the setting does not overpower the message. Then inspect the exported sequence at delivery speed. Use calmer source ranges and a stable viewpoint when reduced motion is required.
