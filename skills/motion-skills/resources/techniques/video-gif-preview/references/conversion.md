# Excerpt conversion and deliberate iteration

## Contents

- [Declare the candidate](#declare-the-candidate)
- [Choose palette and alpha](#choose-palette-and-alpha)
- [Read actual GIF evidence](#read-actual-gif-evidence)
- [Refine without hiding tradeoffs](#refine-without-hiding-tradeoffs)
- [Checks and limits](#checks-and-limits)

## Declare the candidate

Run `scripts/video-gif-preview.py convert INPUT --output OUTPUT.gif` with the required choices below. Each invocation makes one candidate. It neither discovers an excerpt automatically nor changes settings after a budget failure.

| Parameter | Meaning |
| --- | --- |
| `--start S` | Nonnegative source start, in seconds |
| `--duration D` | Chosen source interval, in seconds; rounded down to complete output frames |
| `--width W` | Actual output pixel width; height follows the chosen crop's aspect ratio |
| `--fps F` | Explicit output sampling rate, greater than zero and at most 100 |
| `--palette global` | One quantization palette derived from the chosen excerpt; two decode passes |
| `--palette per-frame` | A separate palette per frame; one streaming pass with possible temporal color variation |
| `--colors C` | Quantizer color allowance, 2–256; not a promise that GIF table entries equal C |
| `--dither none`, `bayer`, `floyd_steinberg` or `sierra2_4a` | Declared palette-error treatment |
| `--background RRGGBB` | Flatten source alpha against exactly this RGB color |
| `--background transparent` | Preserve binary transparency using the declared threshold |
| `--loop infinite` | Write a repeat extension with loop count zero |
| `--loop once` | Omit the repeat extension; do not promise how an external reader handles reloads |
| `--max-bytes N` | Exact positive delivery-byte budget |

Optional controls have narrow, explicit meanings:

| Parameter | Meaning |
| --- | --- |
| `--crop X,Y,W,H` | Integer crop in normalized, display-oriented source pixels; no crop uses the full source |
| `--bayer-scale 0..5` | Required only for Bayer dithering; lower values make a stronger ordered pattern |
| `--palette-stats full` | Global palette uses full-frame histograms; default |
| `--palette-stats diff` | Global palette emphasizes changed areas; inspect stationary and moving regions for color loss |
| `--alpha-threshold 0..255` | Binary-alpha threshold; default 128, relevant when preserving transparency |
| `--hold-last S` | Explicit added hold in seconds on the final frame; default zero |

FFmpeg applies display rotation. The helper normalizes sample aspect ratio before measuring the actual decoded dimensions, validates the crop in that coordinate space, and scales it proportionally. The output has at most 8192 pixels per side and 32 megapixels. The selected interval must produce at least two complete frames and at most 100000 frames. These are processing bounds, not aesthetic recommendations.

The source is sampled onto an output time grid; this is a preview, not an exact preservation of variable-frame-rate timestamps. GIF stores delays in hundredths of a second. The helper sets the final delay to align the sequence with its quantized duration, including a requested end hold, then checks the actual exported delays. The sidecar records requested duration, source interval duration and actual GIF duration separately.

An inspected source can have a meaningful loop without identical endpoint images. Conversely, identical endpoints can still hide a pause, velocity jump or duplicated terminal pose. Judge the motion across the join. Preserve a once-only action when reversing or repeating it would change its meaning.

## Choose palette and alpha

A global palette makes the same color relationships available throughout the excerpt. A per-frame palette can assign more of its allowance to the current image, but adjacent frames can quantize the same object differently. Compare moving gradients, skin tones, fine lettering and large flat fields before adopting that policy. A global GIF can still include a local table on one image; inspect actual tables instead of inferring them from the requested policy.

GIF palette tables have power-of-two sizes and may contain repeated or unused entries. The report distinguishes encoded entries from unique RGB colors in those tables. `--colors` controls quantization, not the storage table's exact length or the number of colors visibly used in a decoded frame.

Ordered Bayer dithering is deterministic but may make a visible grid. Error diffusion can preserve gradients while producing crawling noise and larger files. No dithering suits some flat graphics but can band continuous shading. Compare at the final display scale; judging a greatly enlarged still can favor a treatment that fails in motion.

Transparent GIFs have binary alpha. A threshold can damage thin, antialiased edges or reveal colored halos. Flatten against the intended background when smooth edges matter more than flexible placement, or inspect a preserved-alpha candidate over every supported page background. The converter uses full frames for transparent output and checks decoded alpha and disposal metadata so a moving subject does not silently accumulate old silhouettes. These checks cannot decide whether the intended edge is visually acceptable.

Flattened output disables transparency-difference encoding and must decode with no transparent pixels. Opaque frame rectangles may still be offset for compression. A transparency flag in a GIF control block and visible transparent canvas pixels are different facts; the inspector reports both rather than equating them.

## Read actual GIF evidence

The converter saves `<name>.gif` and `<name>.preview.json`. The JSON contains:

- Source file identity, normalized geometry, selected crop and every conversion parameter.
- Actual GIF byte count and SHA-256 of those delivery bytes.
- Dimensions, image-frame count, summed delay duration and repeat-loop extension.
- Global and local palette metadata, per-frame bounds, disposal modes and transparency indices.
- Decoded frame count, distinct frame hashes, complete decoded-pixel hash and transparent-pixel counts.
- Separate pending fields for first-frame, full-playback, seam, mobile-size and artistic review.

`first_last_identical` is only a byte-level image comparison. `animation_has_pixel_changes` establishes that at least two decoded images differ, not that the change is meaningful or pleasant. The inspector validates supported GIF container structure and performs a full FFmpeg pixel decode. It does not render GIF plain-text extensions, certify a browser's behavior or listen to the source audio.

The recorded FFmpeg command arrays are execution evidence. Their private temporary palette paths no longer exist after completion; rerun the converter with the recorded parameters to reproduce a candidate. Keep the source and its edit decisions available. A hash identifies a file but cannot recreate it.

Before handing a local GIF to another delivery tool, compare the returned file's actual byte count and hash against this report. After remote publication, that delivery tool must inspect the fetched bytes or a trusted server digest. An HTTP success code, `.gif` filename or asset listing alone does not verify the image payload.

## Refine without hiding tradeoffs

On exit code 2, read the JSON budget diagnostic. The failed candidate and temporary palette are removed and no final output or success report is installed. Change only settings whose consequences you are willing to inspect, then rerun with a new or still-unused output path. The helper never reduces width, rate, color allowance or duration on its own.

| Observed problem | Candidate change | Evidence to recheck |
| --- | --- | --- |
| Too many bytes from an uninformative opening or tail | Select a tighter complete action | First-frame recognition, causal context and resolution |
| Too many bytes from spatial detail that is not visible on the destination | Reduce width or choose a better crop | Focal contour, thin structures and text at display size |
| Too many bytes from high-frequency temporal noise | Revisit dithering, palette stability or the selected interval | Motion texture, gradients and color consistency |
| Smooth motion matters less than local detail | Test a lower explicit frame rate | Stutter, fast edge motion and actual encoded delays |
| A low color allowance collapses distinct surfaces | Increase colors, change palette policy or simplify the chosen source edit | Material separation and contour contrast |
| A loop visibly jumps | Choose new boundaries, an intentional final hold or once-only playback | Complete join at normal speed |
| Transparent edges trail or halo | Inspect disposal/alpha; compare flattening to the intended background | Every moving boundary over supported backgrounds |

Keep a concise candidate record: parameters, actual bytes, observed defects and decision. Prefer the smallest candidate that preserves the preview's purpose, rather than pursuing a byte target after the image stops working. Consider a shorter teaser linked to the complete video when the requested size and useful fidelity cannot coexist.

## Checks and limits

Run the focused tests from the package root:

```bash
python3 -B -m unittest discover -s scripts -p 'test_*.py' -v
```

They create tiny original moving fixtures and verify actual palette exports, binary transparency without trails, disposal, crop geometry, once/infinite loop metadata, centisecond timing, a final hold, malformed container rejection, raw-byte budgets and source preservation. They do not substitute for review of a new film's preview.

The runtime uses only the Python standard library, FFmpeg and ffprobe. Each GIF conversion is silent and 8-bit palette-based. GIF is unsuitable for preserving source audio, HDR, smooth alpha or a long film's full quality. Destination software may clamp very short frame delays, suppress autoplay or reload a once-only image; check the actual page before describing that experience as verified.
