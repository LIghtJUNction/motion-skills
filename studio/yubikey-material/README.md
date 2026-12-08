# YubiKey — Material / 01

An 8.5-second, 1080 × 1920, 30 fps product study. The exterior opens into connected black shells and fine material tethers. Macro views move through the touch contact, USB-C opening and separated seams, then resolve to the intact silhouette in an empty pale studio.

## Visual method

The scene combines `fiber-macro-worlds` for anchored material separation, `scientific-macro-cinema` for optical scale and focus, and `motion-sound-design` for an original restrained score. Geometry is generated in Blender; the reusable tether sampler is imported from the repository's fiber skill. The scene uses no downloaded models, textures or audio recordings.

The exterior is an authored approximation based on the supplied photograph of a YubiKey 5C NFC. The [manufacturer's product page](https://www.yubico.com/product/yubikey-5c-nfc/) supplies the product identity. Split shells and filaments are an illustrative treatment, not a depiction of the device's electronics or internal construction. The score is also illustrative.

## Reproduce

Use Blender 5.3, Python with NumPy and SciPy, and FFmpeg/FFprobe. An NVIDIA OptiX device was used for the reviewed render. The source keeps compute selection explicit and does not change saved Blender preferences.

```bash
python studio/yubikey-material/produce.py \
  --device OPTIX --denoise --samples 128 \
  --output dist/yubikey-material
```

For an existing complete image sequence, pass `--reuse-frames` to synthesize the score and encode the same delivery. For a single geometry or lighting check:

```bash
blender --background --python-exit-code 1 \
  --python studio/yubikey-material/render.py -- \
  --device OPTIX --denoise --frames 74 --width 720 --samples 64 \
  --output dist/yubikey-material/proof
```

CPU and CUDA are explicit alternatives. Enable denoising only when the selected Blender build provides the corresponding denoiser. The generic material sampler has no third-party Python dependencies; Blender owns surface transforms, curve geometry, materials and camera projection.

## Editable sources

| File | Role |
| --- | --- |
| `plan.json` | Shared shot times, semantic events, camera values and delivery contract |
| `render.py` | Procedural exterior, thin metal connector, material tethers, focus and lighting |
| `soundtrack.py` | Original stereo score, material accents and loudness measurements |
| `produce.py` | Explicit render, audio and H.264/AAC encode steps |
| `review.json` | Delivered-file identity, technical measurements and performed review scopes |

The geometry and score read the same production plan. Fine curves retain their endpoint identities across separation and closure. A complete exterior replaces the segmented representation only after the opening reaches zero.

## Review

Inspect the encoded file at the intended phone size. Check the whole silhouette at the opening, the capsule-shaped USB-C opening, both endpoints of fibers through the seam views, and the transition to the closed exterior. Review the actual exported fine lines for shimmer and crawling. A successful renderer or metadata check does not approve the film's visual quality.

The [review record](review.json) identifies the separately delivered film by SHA-256 and records the measured 1080 × 1920, 30 fps, 255-frame H.264/AAC output. All 59 opening frames passed the dark-silhouette edge check, with a minimum 14-pixel margin at the 540-pixel measurement width. The retained later sequence has sampled macro, cut-boundary and closure review evidence.

Complete real-time playback and auditory review of the final file remain unperformed; human aesthetic acceptance remains pending. The source reproduces the authored scene and delivery format. Its output need not be byte-identical to the delivered file because rendering and encoding versions can differ.

Generated frames, audio and video belong under `dist/yubikey-material/` and remain outside Git. This study's timing is specific to this commission; the reusable skill does not prescribe its six-shot sequence.
