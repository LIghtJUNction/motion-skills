# Local video processing runtime

Use the helpers to inspect media and execute a newly authored recipe. They provide decoding, time, state, metadata and encoding. They do not choose an aesthetic, infer meaning, implement optical flow, or certify artistic quality. The runtime requires Python 3.10 or newer, FFmpeg and ffprobe. A recipe may declare additional installed dependencies such as NumPy or Pillow; report those requirements before running it.

## Inspect an input

```bash
python3 scripts/inspect-video.py /absolute/input.mp4 \
  --output /absolute/new-inspection-directory --samples 24 --width 192
```

Use a new output directory. The command writes `report.json`, the original `probe.json`, and a color `contact.png`. The sheet reads left to right, then top to bottom; its ordered samples and requested source times are in the report. Add `--keep-samples` to retain the sampled PPM images. The default removes these intermediates. Sample count is bounded to 2–96 and thumbnail dimensions to 640 pixels per side.

The helper samples across the reported duration through the final nominal frame. It reports brightness, contrast, adjacent-pixel edge fraction and the mean absolute luma difference between sparse samples. Luma is an 8-bit, display-referred approximation, not linear radiance. `--edge-threshold` changes the neighbor-difference threshold, in luma levels, and defaults to 20. Interpret these measurements as descriptive hints at the chosen sampling resolution; they do not select an artistic treatment.

**Sparse frame difference is not optical flow.** It responds to camera movement, exposure changes, foreground action and cuts. Candidate cut intervals use a conservative threshold of `max(0.12, median + 4 × MAD)` across the sparse differences. They may miss short shots and must be inspected in consecutive frames before becoming declared cut times. The inspector does not output a verified cut list.

The report retains coded dimensions, sample aspect ratio, rotation and color metadata. FFmpeg applies display rotation and the helper normalizes sample aspect for its previews. A mismatch between average and nominal frame rate only flags suspected variable frame rate; matching values leave the result unknown. Actual presentation timestamps are not recovered. A contact sheet is not evidence of complete playback, precise source-frame correspondence, listening or scene interpretation.

## Author the recipe

Create a local `.py` file for the current video. Define this function:

```python
API_VERSION = 1

def process_frame(frame, index, time, context):
    # Decode the RGB bytes using a declared implementation, then execute
    # the artistic method designed from the inspected footage.
    return processed_rgb_bytes
```

`frame` is immutable RGB24 bytes, row-major from the top-left, with exactly `width × height × 3` bytes. Its channels are 8-bit values. `index` starts at zero and `time = index / fps` is output-local seconds. Return bytes, bytearray or a one-byte memoryview of exactly the same length. With NumPy, use `np.frombuffer(frame, dtype=np.uint8).reshape(height, width, 3)` and return the deliberately clamped uint8 result's `.tobytes()`. The runtime rejects wrong types, lengths and multi-byte memoryviews; it cannot infer the intended geometry of a raw byte buffer.

The callback receives these context fields:

| Field | Meaning |
| --- | --- |
| `width`, `height`, `fps` | Normalized callback frame geometry and output sampling rate |
| `start`, `duration`, `frame_count` | Source start, actual output duration and expected frame count |
| `time` | Current output-local seconds, also passed as the third argument |
| `source_time` | `start + time`; nominal source time after CFR resampling, not recovered source PTS |
| `seed` | User-declared integer seed |
| `rng` | Seeded `random.Random` for this shot; resets deterministically at declared cuts |
| `state` | Mutable history for the current shot; replaced with an empty dict at each cut |
| `shared` | Mutable resources surviving cuts; suitable for assets, prepared constants and explicit cross-shot data |
| `cut` | True on frame zero and the first sampled frame at or after each declared cut |
| `shot_index` | Zero-based shot number |
| `shot_start`, `shot_time` | Output-local shot start and elapsed seconds within this shot |
| `requested_cut` | Requested cut time; it can precede the sampled shot start by less than one frame |
| `insert` | Optional RGB24 bytes for the current frame of `--insert`, center-cropped to fill the output |
| `visibility` | Optional 8-bit gray bytes for `--visibility`, one per output pixel, black protects and white permits the effect |
| `source`, `recipe_root` | Absolute source path and recipe directory for explicitly referenced local assets |

Treat runtime metadata as read-only. Store derived data in `state` or `shared`. An optional `prepare(context)` runs once before decoding; `on_shot(context)` runs after each shot reset, including frame zero; `finish(context)` runs once after successful processing and encoding. All three names must be callable if present. Record any external model, cache, font or data dependency in the production materials. The local Python recipe is trusted executable code, not a sandboxed configuration format.

Use `state` for trails, integration and running normalization that must stop at a cut. Use `shared` for stable assets and deliberate cross-shot relationships only. The runtime bounds its own buffers; the recipe must also bound history, avoid accumulating every source frame, and declare any disk cache budget. Seed other random libraries explicitly. A fixed runtime seed cannot make undeclared libraries or models deterministic.

## Render the declared interval

```bash
python3 scripts/render-video.py /absolute/input.mp4 \
  --recipe /absolute/production/recipe.py --output /absolute/new-film.mp4 \
  --fps 24 --width 1280 --height 720 --start 0 --duration 8 \
  --seed 17 --cuts '[3.25, 6.5]' --fit contain --audio omit
```

`--cuts` accepts an inline JSON array or a local JSON file containing an array of **output-local seconds**. Values must be finite, strictly increasing and greater than zero. The first sampled output frame at or after a cut starts the new shot. Cuts at or beyond the final frame and multiple cuts mapping to the same frame are errors. Rebase verified source cuts by subtracting `--start` before supplying them. Do not pass the inspector's candidate interval objects directly.

`--duration` rounds down to complete output frames. The report records both requested and actual duration; requesting fewer than one complete frame fails. `--start` must be nonnegative and the actual source interval must fit within the video's reported duration. The runtime explicitly converts the source to CFR, so a recipe needing true source-frame PTS or exact VFR timing must use another decoder and document its mapping.

Geometry normalization happens before the callback. FFmpeg applies display rotation, the helper normalizes sample aspect ratio, then `--fit contain` preserves the full image with centered black padding. `cover` crops centrally to fill the canvas; `stretch` changes proportions explicitly. Choose the operation from the subject and delivery requirements; default padding is preprocessing, not an artistic design. Width and height must be positive even integers, at most 8192 per side and at most 32 megapixels together. Output rate must be 0.1–240 fps. Processing is RGB24 and delivery is H.264/yuv420p MP4; this is not an HDR, alpha or high-bit-depth preservation pipeline.

For [tracked reflections](tracked-reflections.md) or another aligned composite, add `--insert FILE`, `--visibility FILE` or both. Use local video clips starting on the same clock as the plate. Each decoder applies the same `--start`, frame rate and frame count. The mask uses the plate's `--fit` mode and needs matching framing. Neither layer supplies audio. A short input aborts the render.

Layer keys are present only for supplied files and their bytes are available from `on_shot` and `process_frame`. The recipe controls how to use them. Cuts reset shot state while the layers keep advancing. The local report records each extra path, fit, pixel format and decoded digest under `layers`. Keep this report private.

Audio is explicit. `--audio omit` writes a silent film. `--audio source` takes the source's first audio stream from the same start, resets its timestamps, encodes AAC and trims or pads it to the output duration. It fails when no audio exists. This mode performs no retiming, beat matching, sound design or source separation. Use a separate audio workflow for a changed edit or authored score.

The output and its `<stem>.render.json` sidecar must both be new paths. The input and existing files are preserved. Encoding uses a temporary sibling and installs the completed film without clobbering a concurrently created destination. Decoder truncation, recipe errors and encoder failures abort instead of substituting untouched frames. Failed inspection can leave partial diagnostic samples; failed rendering removes its temporary film.

## Verify the result

The sidecar records frame count, dimensions, time mapping, seed, cuts, recipe hash and SHA-256 hashes of decoded and processed RGB sequences. Repeated runs with identical decoded frames and a deterministic recipe should have the same processed RGB hash. This checks sample output, not encoded-container byte identity or artistic success. Archive the actual recipe and its local dependencies with the production source; a hash alone cannot recreate it.

Run the focused tests from the package root:

```bash
python3 -B -m unittest discover -s scripts -p 'test_*.py' -v
```

They check truncated reads, malformed output, cut rounding, state reset, deterministic output, no input overwrite, actual encoded frame count, audio presence and the inspector's stated sampling limits. Then inspect the delivered video separately: frames around cuts, temporal stability, complete normal-speed playback and listening when audio is included. Rendering leaves those artistic review scopes pending.
