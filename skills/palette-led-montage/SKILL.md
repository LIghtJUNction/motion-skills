---
name: palette-led-montage
description: Compose related footage or stills into a coherent visual identity through meaningful shot relationships, stable editorial anchors, palette roles and deliberate cuts. Use for cinematic action montages, material, craft, place, collection or product-character stories with a curated or explicitly illustrative media set, experimental graphic passages, or asset-rich mixed-media films using logos, photographic cutouts, stickers and deforming texture maps. For logo animation and wordmarks, derive movement from the mark and preserve the approved final artwork. Keep source meaning intact; do not turn palette matching into a benchmark, a data legend or a fixed split-screen template.
---

# Palette-led Montage

Help the viewer recognize what a set of views has in common. Make color support that relationship while each shot contributes a new piece of the product's visual story.

## Edit a continuous action

For 动作混剪、机甲混剪 or a cinematic action montage, read [cutting on action](references/action-montage.md). Choose views that reveal a new relationship. Preserve direction and show the change of support or receiver response. Compare with a sustained angle across the same accents. Use [planActionEdit](scripts/action-edit.mjs) to align synchronized angles and retime action landmarks for the production plan.

## Animate a mark

For Logo 动画、字标动效 or a single animated identity, read [motion from the shape of a logo](references/logo-motion.md). Start with the finished arrangement and choose a contour, gap or joint that changes meaning in motion. Use [traceStroke](scripts/logo-motion.mjs) to bind a moving tool to a drawn path. Review the settled artwork at its smallest size. Skip the multi-shot workflow when a single gesture is enough.

## Choose meaningful views

1. State the viewer's question and the product-specific relationship the media can show. Give each candidate a job, such as context, material detail, use or contrast. Reject a shot whose only justification is that its color matches.
2. Inspect the supplied media across its complete timeline. Record usable ranges, focal objects, source motion, important color changes and evidence status. Inspect consecutive frames around any reference transition being adopted. Distinguish exact frame indices or timestamps from estimated times; describe sound only after listening.
3. Choose sequential views or simultaneous views from the relationship. Use one viewport when attention should pass from one subject to the next; use multiple viewports only when seeing them together adds meaning. Do not prescribe a panel count, portrait frame, equal split, three-chapter order or mandatory swatch rail.
4. Compare at least two plausible shot relationships before settling the sequence. Change the story, crop and rhythm for the product. A new palette over a familiar shot order is insufficient.

Omit this technique when one uninterrupted view already answers the question. If a measured outcome, a system mechanism or a meaningful map is the actual question, choose its own evidence and explanatory structure. If meaningful media is missing, identify that input instead of substituting unrelated attractive footage.

## Direct graphic passages

For experimental graphic films, read [graphic passages and short transitions](references/graphic-relay.md). Give each passage a recognizable local rule, and place brief image sampling or scale changes between resolved views. Assign the boundary to one compositor; retain a focal area, direction or contour only when it helps the edit. A clear cut may connect unrelated subjects. For a purely abstract study, declare its visual question and expressive purpose.

For a cinematic sequence that connects different scales through attention, motion and bounded color changes, read [scale relay and bounded color compositing](references/scale-relay-compositing.md). Derive clean and color-treated regions from the same source frame and transform. Keep editorial scale cuts separate from literal object continuity; give the resolved product view its own useful hold.

Use [slice-relay.mjs](scripts/slice-relay.mjs) when an existing image needs directional strip stretching. It supplies image sampling, not a required sequence or sound grid. Compose typography, finite instances and continuous surfaces only for the passages that need them.

For 素材驱动、图片拼贴、贴图变形 or asset-rich mixed-media work, read [asset-first choreography](references/assets-first-choreography.md). Curate and inspect the actual media before planning movement; preserve source and instance identities through group/detail handoffs, attach texture coordinates to deforming surfaces, and give local poses, group poses, depth and compositing explicit owners. Generate or acquire appropriate assets when the brief calls for them. Use the image-plane helper for cropped UV geometry and pose composition, then review the rendered material behavior and the complete edit.

## Define color roles

1. Choose a small useful set of palette roles, such as background, principal surface and accent. Record whether colors are sampled from representative source regions, provided brand values or art-directed choices.
2. Preserve the features viewers need to judge. Do not recolor a material, product state, UI status or observed result merely to force agreement. A sampled palette describes selected image appearance; it does not establish a calibrated physical property or a numerical scale.
3. Decide whether visible swatches clarify the story. Omit them when they add no meaning. If shown, keep their role order and label position stable, away from the focal object; do not let per-frame sampling make them flicker.
4. Assign the palette to the shot or editorial chapter. Update its values at the declared boundary. Keep role identity stable even when the chosen colors change. Never imply that an art-directed palette was automatically extracted or measured.

Read [the shot score](references/shot-score.md) before binding source ranges, palette changes and composition states.

## Build the edit

1. Establish safe margins, focal scale and quiet areas for any labels. Derive aspect ratio and viewport proportions from the delivery and source content. Keep source motion legible within each crop.
2. Separate each fixed region mask from the crop transform of the media inside it, following the [shot score](references/shot-score.md). Hold editorial anchors still while the media moves. Give layout and crop ownership to one compositor; keep screen-space captions and palette annotations outside source-camera transforms. Avoid adding camera drift merely to animate footage that already moves.
3. Choose cuts by meaning and visual rhythm. A shared hue, value range, texture or focal position can connect a cut without suggesting that two different objects are the same object. Preserve actual identity only when the sources support it.
4. For a coordinated chapter change, switch the selected views and their palette state on the same presentation frame. For a staggered change, specify what the retained view helps the audience understand. Do not accidentally leave old palette values over new footage.
5. Let shot duration follow the source action, visual detail and reading load. Longer holds may suit a detail; short shots may establish context. No equal-beat schedule or fixed ending is required. Do not freeze, loop or retime a source silently when doing so would alter the claimed behavior.
6. End on an intentional visible state. Hold a useful image, continue source motion to the cut or resolve a product-specific action; a logo card and fade are optional. Leave captions fully readable before the final frame.

Treat simultaneous views as an editorial association unless their common event and time alignment are established. A montage does not supply the shared conditions needed for a performance comparison. Keep source clocks separate from the presentation clock and label illustrative media when it could be mistaken for a real product result.

## Composition contract

| Field | Required agreement |
| --- | --- |
| Purpose and evidence | Product relationship, each view's role, media provenance and observed/illustrative status |
| Clock | Presentation seconds, source in/out, playback rate, timestamp basis and any freeze or loop |
| Layout | Canvas size, normalized viewport bounds, source crop in pixels, safe margins and camera owner |
| Identity | Focal object IDs, screen anchors and whether a relationship is literal or editorial |
| Palette | Named roles, color values, origin, affected views and update boundary |
| Handoff | Entry/exit media states, settled labels, readable hold and next shot's retained anchor |

For reduced motion, choose calmer source ranges, omit added travel, extend useful holds and use stable cuts or a restrained fade. Preserve the media relationship and readable annotations. Avoid rapid alternation of full-frame brightness in every mode.

## Resources and acceptance

- Use [the shot-score reference](references/shot-score.md) to separate source time, editorial time and palette state.
- Use [the original neutral study](assets/templates/reference.svg) to inspect color roles and focal hierarchy. It is a relationship diagram, not footage, a required palette or a storyboard.
- Verify each shot's contribution without its color treatment; remove views that say nothing about the product.
- Inspect the frame before and after every cut for crop jumps, stale labels, stale palette values, unintended black frames and accidental double exposure.
- Check that the viewer can identify the focal object before the next cut and read every essential line at the delivery size.
- Compare the complete sequence against its source ranges. Report static composition inspection separately from playback and audio checks.
- Confirm that another product would change the chosen media and shot relationships, not only the title and accent color.
