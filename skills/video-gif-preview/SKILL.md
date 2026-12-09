---
name: video-gif-preview
description: Convert a deliberately chosen excerpt of a finished video into a compact animated GIF preview. Use for video-to-GIF, 视频转 GIF, a README teaser, a silent motion preview, or fixing GIF timing, palette, transparency and byte-budget problems. Inspect the footage, choose excerpt, crop, scale, cadence, palette and loop behavior, then verify exported bytes and decoded frames. This skill creates local preview files; GitHub publication belongs to the delivery skill.
---

# Video GIF Preview

Make a preview whose short visible action earns the download. Select its content and export settings from the source and destination. Keep the original film intact, including its audio and longer development.

## Preserve the input's privacy

Classify the source before conversion. A private learning reference may have a local inspection preview when needed, but that GIF, its frames and its source/hash sidecar remain private. Keep them outside public or distributable directories and never hand them to a publication workflow. Do not use external conversion services for private references.

A request to learn from a video or update skills authorizes generic method text, not a media teaser. Respect a methods-only scope throughout this workflow. Use the public-delivery steps below only for a finished work explicitly authorized for that destination; inherited confidentiality remains in force.

## Choose the excerpt

1. Inspect the finished video and its duration, display orientation, aspect ratio and audio. Identify the subject, the action that best represents the film, and any essential details or text. Distinguish a source preview from a new montage; editing several disjoint moments is a separate production decision.
2. Choose explicit start and duration values that show a meaningful action and a resolved state. Do not convert a long film in full merely because a GIF was requested. A very short selection can also fail when it hides the relationship the viewer should see.
3. Inspect the first frame at the intended display size. Choose a crop only when it keeps the subject and its important motion inside the frame. Preserve aspect ratio after the crop; do not stretch the image to fill a slot.
4. Decide how the excerpt ends. Choose an infinite loop when the end-to-start relationship is deliberate, or a single playback when repetition would misrepresent the action. An optional final hold changes preview timing and must be intentional. Never silently reverse motion, add a crossfade, reorder frames or alter playback speed to conceal a poor seam.

A static source interval can produce several identical GIF frames. The helper reports that condition; choose another interval if visible animation is the preview's purpose. GIF has no sound, so preserve the full film separately when sound carries the experience.

## Set a visible quality and size target

Choose width, frame rate, palette policy, color allowance, dithering, background/alpha policy and an exact byte budget. State what each protects: subject contour, fine text, gradients, temporal rhythm, transparent edges or loading cost. Set both per-file and whole-page budgets when several previews load together. No width, duration or frame rate is a universal preset.

Use a global palette for consistent color relationships across the excerpt. Consider per-frame palettes when local color variation earns their additional size and possible color instability. Treat a palette's color allowance separately from its encoded table size. Decide whether to flatten transparency against a chosen background or preserve binary alpha; GIF cannot preserve smooth fractional transparency.

Read [conversion and iteration](references/conversion.md) for parameter meanings, timing limits and a concrete refinement procedure. The [neutral selection study](assets/templates/reference.svg) illustrates an excerpt becoming a smaller sequence; it is not a required composition.

## Convert one declared candidate

Use Python 3, FFmpeg and ffprobe. The helper has no Python package dependencies and contains no publication operation. Resolve its path relative to this installed package.

```bash
python3 scripts/video-gif-preview.py convert /absolute/film.mp4 \
  --output /absolute/preview.gif --start 3 --duration 6 \
  --width 960 --fps 15 --palette global --colors 160 \
  --dither bayer --bayer-scale 3 --background 000000 \
  --loop infinite --max-bytes 6000000
```

The numbers above are a command example, not recommended defaults. Replace them with the selected excerpt and delivery decisions. The command requires each consequential export choice. It does not automatically trade away quality to meet the budget.

The source, output GIF and sidecar report paths must be distinct; output and report must be new files. The helper uses temporary files and preserves the original. Global-palette conversion uses two decode passes so it does not retain an entire excerpt waiting for a palette. Per-frame palettes use one streaming graph. Source audio is omitted by the format.

If a candidate exceeds its budget, the command exits with code 2, prints actual bytes, budget ratio and parameters, and writes no final GIF. Review the problem, change explicit parameters, and run a new candidate. Keep the preview's purpose intact while refining. Do not report an over-budget temporary render as delivered.

## Verify encoded evidence

The converter inspects the actual GIF signature, blocks, dimensions, image-frame count, centisecond delays, repeat extension, color tables, transparency indices and disposal modes. It then decodes every image frame, verifies the count and reports pixel hashes and transparent-pixel counts. The sidecar records the source hash, conversion parameters, actual byte count and delivery-byte SHA-256.

Recheck a file independently with:

```bash
python3 scripts/video-gif-preview.py inspect /absolute/preview.gif --max-bytes 6000000
```

Technical checks do not establish visual quality. Inspect the first frame, complete animation, end-to-start seam, text and fine detail at the target mobile size. Compare with the chosen source interval. Check whether quantization breaks gradients, dithering crawls, color varies between frames, or transparent motion leaves trails. Inspect over both intended backgrounds when alpha is preserved. A first/last pixel-hash match alone does not prove a smooth loop.

Keep unperformed checks pending. The helper reports pixel decoding separately from playback review. GIF timing uses a centisecond grid, and a viewer may clamp short delays or suppress animation; verify the destination before claiming its playback behavior.

## Deliver or hand off

Return the preview and measured size, dimensions, frame count, duration and loop policy, together with the actual review scope. Retain the conversion report with production evidence. Keep generated media outside Git; retain editable source and text manifests when working in a repository.

When the user also requests a GitHub README update and the underlying finished work is authorized for public delivery, hand the verified GIF and its size/hash to `github-video-embed` through the director. That skill owns authorized Release upload, stable asset URLs and full-width README placement. Creating a local preview does not publish it. A README image may link to the complete film, whose audio and higher quality remain available there.

Prefer ordinary video delivery when continuous audio, exact color fidelity, high bit depth, smooth alpha, long duration or controllable playback is central. Use a static poster when motion is unnecessary or a reduced-motion destination is required.
