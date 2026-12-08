---
name: subject-registered-overlays
description: Attach feature callouts, semantic masks and detail views to a moving subject while preserving its identity, contour and readable context. Use for product inspection, component explanations and illustrative material studies when a tracked region communicates a real feature. Rebuild the subject, labels, masks and pacing for the product; avoid generic glitch overlays, invented measurements and fixed turntable templates.
---

# Subject Registered Overlays

Keep explanatory graphics attached to the feature they describe. Let the subject move while its identity and the meaning of each annotation remain clear.

## Define what the overlay explains

1. Name the product-specific subject and feature. Confirm that the supplied footage or model actually shows it. Identify the view as recorded, reconstructed or illustrative.
2. Choose the smallest useful treatment: a label, bounded region, contour or detail inset. Use no overlay when the unmodified view already communicates the feature.
3. Classify color and texture changes as explanatory treatments. Preserve the real appearance for material, status or measurement claims. Label an illustrative replacement when viewers could interpret it as an observed property.
4. Compare alternate ways to explain the feature. A steady wide view, a close detail and a tracked overlay have different reading costs. Let the product question choose the operation, not a preset overlay sequence.

## Register the subject

1. Record the source interval, frame dimensions, crop, aspect ratio and source-to-screen transform. Give source movement and layout one owner.
2. Assign stable IDs to the subject and annotated regions. Track meaningful anchors in source coordinates, or keyframe them manually when automation drifts. A box center may guide a label; a contour needs its own mask.
3. Transform anchors and masks with the source crop and camera. Keep screen-space labels readable while their leaders terminate on the correct feature. Do not attach all elements to an unrelated global position.
4. Mark occlusion and visibility. Hide an uncertain attachment, move to another verified anchor, or hold the last valid annotation only when it remains truthful. Do not let a leader silently jump to another object.
5. At a cut or subject change, end the old identity. Reacquire the incoming subject and feature even if the composition is similar. Preserve a visual anchor only when it serves the editorial relationship; it does not establish shared object identity.

## Stage the explanation

Establish the unmodified subject long enough to recognize its form. Introduce one useful overlay, hold it through the relevant movement, then return to a readable state or carry a declared anchor into the next shot. Choose this order only when it suits the message; a fixed rotation, character pose or colorful transformation sequence is unnecessary.

Keep masks temporally coherent. Inspect their edges through changing pose, thin structures and occlusions. Decide deliberately whether the contour follows the exact visible boundary or serves as a looser illustrative outline. Avoid edge chatter, clipped appendages and isolated fragments that change the apparent feature.

Keep labels short and outside essential detail. Use restrained leader lines or proximity to explain attachment. Resolve collisions before adding another annotation. A detail inset should identify its source region and share the appropriate source frame; do not display an unrelated crop as though it were simultaneous evidence.

Treat decorative distortions as brief, bounded editorial events. Retain a readable subject before and after them. Omit noise, repeated brightness changes and region replacement when they conceal the feature or misrepresent its condition. Reduced motion can use a held view with a static region and label.

## Composition contract

| Field | Agreement |
| --- | --- |
| Evidence | Recorded, reconstructed or illustrative; the supported feature claim |
| Source | Source interval, exact frame or PTS basis, dimensions and crop |
| Identity | Subject ID, feature ID, visible anchors and occlusion policy |
| Geometry | Source-to-screen transform, mask basis and label coordinate space |
| Timing | Overlay onset, readable hold, removal and any source retiming |
| Handoff | Final verified anchor, subject state, active labels and next owner |

Compose with palette-led-montage when several meaningful views form a story, with spatial-interface-motion when depth explains a real relationship, or with a comparison only when its evidence conditions are established. Give the overlay responsibility for feature attachment; another skill may own the broader edit or camera, but both must use the same transform.

Read [registration.md](references/registration.md) for coordinate handling and frame review. For construction strokes, contour traces and dimension lines on a physical subject, read [design traces](references/design-trace-overlays.md). Derive them from stable geometry, depth-test the intended surface attachment, and omit numerical dimensions without supporting units and evidence. The [neutral registration study](assets/templates/reference.svg) illustrates attachment only.

## Acceptance

- Inspect consecutive frames at acquisition, fastest subject change, occlusion, cut and release.
- Keep the leader endpoint on its declared feature and the mask consistent with its intended meaning.
- Compare the same frames with overlays hidden to detect altered or concealed product evidence.
- Check label size, overlap and essential detail at the smallest delivery size.
- Verify detail insets against their source frame and crop.
- State what was checked in playback, frame inspection and audio separately.
- Confirm that a different product changes the chosen features, labels, masks and shot relationships, not only the title or accent color.
