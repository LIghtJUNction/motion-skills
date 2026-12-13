---
name: adaptive-video-art
description: Transform ordinary or visually weak footage into an authored video artwork by inspecting its content, designing and implementing a footage-specific algorithm, and revising the encoded result. Use for video art, computational filmmaking, experimental footage processing, video remix, live-action music videos, 实拍 MV, 双重曝光 MV, 视频艺术化, or requests to turn a mundane clip into art. Change the representation, temporal logic and composition when the footage demands it; never substitute a fixed filter or preset for that design work.
---

# Adaptive Video Art

Use a source video as production material only when the user requests its transformation. A video supplied for private technique study stays a learning input: keep its frames, textures, masks, audio, recognizable transformations and analysis reports private. Do not send it to external generation or processing services, or upload a reference/result montage. A methods-only update publishes independently written prompts and general algorithms.

Treat authorized production footage as material for a new work. Find a specific relationship worth expressing, write an algorithm that exposes it, and revise that algorithm against rendered motion. Accept any decodable subject; choose the treatment after inspecting it. Artistic quality remains a judgment about the actual result.

## Inspect the material

1. Preserve the original. Identify its usable range, dimensions, display rotation, pixel aspect, timestamps, cuts and sound. Inspect actual images and short moving passages; a statistical report does not identify the subject or explain its meaning.
2. Run `python3 scripts/inspect-video.py INPUT --output WORK/inspection` for bounded technical sampling and a contact sheet. Read [footage analysis](references/footage-analysis.md) to interpret those measurements and choose additional frames. Follow [the runtime contract](references/runtime.md) for options and dependencies.
3. Record the subject, its distinctive shape, camera motion, local motion, repeated structure, important negative space, texture, light, defects and useful moments. Separate direct observation, computed estimates and creative hypotheses. A completed reference film supplies visual mechanisms; it does not reveal the author's exact algorithm.
4. Work from one supplied clip when that is all the user provides. Derive details, alternative crops, masks and time slices from it. Add outside footage only when the brief benefits and its availability and use are established.

## Design a method for this video

Write one sentence describing what this particular material can become. Compare at least three structurally different possibilities before selecting one: for example, a new image representation, a new relation between moments, and a new editorial composition. These are questions to explore, not a required menu or shot order.

For the chosen direction, record this chain in a short project-local decision file:

**Observed feature → extracted signal → operation → visible intention → failure condition.**

Specify the actual input region and time range, coordinates and units, how much source identity to preserve, the operators and their dependencies, entry/settled/exit states, audio choice, computational budget and comparison method. Explain why alternatives were rejected. The decision file is free-form; the example in [algorithm design](references/algorithm-design.md) is an aid to reasoning.

Choose one dominant mechanism and add supporting operations only when they strengthen the work. The mechanism may use segmentation, tracked contours, luminance, motion estimates, texture, space-time sampling, learned representations, typography or editing. Write new code or change the graph when the source requires it. There is no mandatory palette, grid, particle system, font, flash, opening or ending.

Borrow focused mechanisms from other installed or bundled skills where useful: subject registration, sampled fields, masking, palette-led montage, typography and sound. This skill owns the source analysis and custom processing design; those packages supply particular operations. Read their returned instruction paths instead of assuming sibling installation.

For a [live-action music video](references/live-action-mv.md), mark performed phrases, compare a clean cut with registered moving exposures and time color or type to the action. For a dark oval with a lighter rim, [tracked reflections](references/tracked-reflections.md) can align an insert from sparse keys and a visibility mask. The MV guide also includes an AAC stream-copy check for a locked recording.

## Implement and render

Build a short prototype around the most uncertain part of the method. Use a locally authored renderer or the streaming harness:

```bash
python3 scripts/render-video.py INPUT \
  --recipe WORK/recipe.py --output WORK/study.mp4 \
  --fps 24 --width 640 --height 360 --duration 6 \
  --seed 17 --audio omit
```

The recipe must implement `process_frame(frame, index, time, context)` and return RGB bytes. The harness provides decoding, timing and encoding; it supplies no artistic effect. Read [runtime](references/runtime.md) before authoring the recipe, especially normalization, cut resets, audio and state. The harness can stream an aligned insert and visibility mask alongside the plate. Use another renderer for independent clocks, reverse time, tracked 3D, offline optimization or generative synthesis. Keep its commands and dependencies explicit.

Make pixels and time from the actual input drive the defining visible behavior. If geometry or motion is authored rather than extracted, label it as artistic construction. Do not call frame differences optical flow, luminance depth, or invented connectors measured relationships.

Follow [temporal coherence](references/temporal-coherence.md): keep sampling identities stable, distinguish camera motion from subject motion, reset histories at declared cuts, handle occlusion, and bound any temporal cache. Choose analysis and preview scale from the shot. Recheck source registration after crop, scaling or stabilization.

## Curate the encoded result

Compare the source, the candidate and a simpler candidate at matching times. Inspect focal identity, visual hierarchy, intentional negative space, the relationship between source and treatment, movement continuity and the ending. Review at normal speed as well as selected adjacent frames; record exactly which review scopes were performed.

Use [art review](references/art-review.md) to make keep, rework or remove decisions. Extra detail or stronger effects alone do not establish improvement. If the treatment obscures the useful feature, change the algorithm, representation, edit or framing and render again. Do not attach a disclaimer to a failed result and call it finished.

For a reusable method, use a materially different second input. Reinspect it and justify which decisions remain valid. Change the algorithm when its dominant feature changes. Reusing an appropriate mathematical operation is valid; applying the same scene structure without a fresh decision is not evidence of adaptation.

For reduced motion, use stable spatial abstraction, longer holds and continuous changes in density or color. Remove rapid alternation and abrupt full-frame brightness changes. A calm treatment can be the strongest artistic choice even when reduced motion was not requested.

## Deliver

Return the rendered work when a video is requested, its executable source, a compact account of the source-specific decisions and the review actually completed. Keep originals and rendered media outside the reusable package and outside Git. Use the collection's delivery workflow for an explicitly requested publication.

Use another workflow for lossless restoration, faithful evidence preservation, privacy redaction or an edit whose exact appearance is already specified. For those tasks, optimize the stated result directly. If no usable visual information survives in a clip, describe that finding and design an explicitly authored reconstruction only when the user's brief permits it.

The [neutral vector study](assets/templates/reference.svg) illustrates different ways of organizing the same underlying form. It is not a look to reproduce.
