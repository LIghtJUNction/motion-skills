# Observational macro study

This original 14-second study follows one capillary input into a resting droplet. A cyan structure develops from the input location and remains visible after the tool withdraws. The camera stays fixed so the contact, local change and result can be compared in the same frame.

The sample uses the existing `scientific-macro-cinema` and `material-event-cinema` methods. It is a visual experiment for review; it has not been selected for the README showcase.

## Render

Run from the repository root with Blender, Python 3 and FFmpeg installed:

```bash
python3 studio/macro-droplet/render.py --device auto
```

The default output is `dist/macro-droplet/macro-droplet-study.mp4`: 720 × 1280, 24 fps, 14 seconds, H.264, deliberately silent. The renderer uses 16 samples and denoising. Select `--device optix` or `--device cuda` when that Blender installation supports the device. A CPU build without a denoiser can use `--device cpu --no-denoise` and a larger sample count.

Use a fresh `--output` directory for another render. The program preserves existing frame directories, writes a production plan from the scene's shared `TIMELINE`, renders every one of the 336 timeline frames, and verifies the encoded duration and frame count. The output directory is generated media and stays outside Git.

Inspect the main states before rendering the whole film:

```bash
blender -b --python studio/macro-droplet/scene.py -- \
  --device optix --denoise --samples 16 --width 720 --height 1280 \
  --frames 1 81 241 336 --output 'dist/macro-proof/frame-{frame}.png'
```

Inspect the encoded film against its generated plan:

```bash
node skills/motion-skills/scripts/inspect-delivery.mjs \
  --video dist/macro-droplet/macro-droplet-study.mp4 \
  --plan dist/macro-droplet/plan.json --out dist/macro-inspection
```

## Scene and timing

`scene.py` owns geometry, materials, lights and the seconds-based timeline. `render.py` reads that same literal timeline when building the delivery plan and encoding the video. Changing the frame rate preserves event times.

| Time | Visible event |
| --- | --- |
| 0–1.6 s | A resting droplet establishes the support, shaped reflection and depth of field. |
| 1.6–3.3 s | The metal capillary approaches the right-hand contact region. |
| 3.3–3.8 s | The input reaches its injection position; local pigment begins to appear. |
| 3.8–5.3 s | The tool withdraws while the entered material persists. |
| 5.3–10 s | The thin pigment structure grows across the interior. |
| 10–14 s | The developed form remains in view with restrained relaxation. |

The scene uses a sealed fibrous support, persistent printed marks, a liquid cap, an internal density field and a thin irregular folded mesh. A shaped key light and negative fill establish the transparent silhouette. The support marks provide qualitative size and refraction cues; they do not supply a calibrated measurement scale.

## Model boundaries

This is authored 3D imagery. The pigment follows a prescribed growth field and mesh deformation, with no numerical fluid solver or verified chemical reaction. The host liquid is lightly tinted. The paper-contact interface and transmitted shadow are optical approximations chosen for the image. Scene units and the depth-of-field setting are artistic controls, not measurements of a physical camera or specimen.

The source supplies a reproducible rendering setup, not a reusable shot template for unrelated products. Rebuild the subject, support, contact mechanism and temporal structure for a different brief. Image inspection and a successful encode do not establish aesthetic acceptance; review the delivered sample in context.
