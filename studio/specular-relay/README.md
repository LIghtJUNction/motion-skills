# Specular Relay

A 30-second chrome and glass film, built as a complete example of the [reflective object staging method](../../skills/motion-skills/references/reflective-object-staging.md). A close bevel reveals a segmented sculpture. The segments separate into an opening, the camera travels through nested apertures, and a gathering of glass facets leads into reassembly. Moving reflections and star streaks punctuate the changes.

## Reproduce

The published render uses Blender 5.3, Cycles and an NVIDIA RTX 4060 Laptop GPU through OptiX. The scene includes an older compositor API branch, but the final production was rendered with Blender 5.3. Python 3 with NumPy and an FFmpeg build containing `zscale` and `libx264` are required for the score and export.

From the repository root:

```bash
python3 studio/specular-relay/render.py \
  --output dist/specular-relay/render \
  --samples 64 --device OPTIX
```

Use `--device CUDA` for a CUDA device or `--device CPU` for a CPU render. An unavailable requested GPU backend fails explicitly. The source generates all geometry and sound; it does not download textures, models, music or samples.

For a quick native frame inspection:

```bash
blender --background --threads 8 --python-exit-code 1 \
  --python studio/specular-relay/scene.py -- \
  --output dist/specular-relay/keyframes \
  --frames 1,180,345,465,615,750,870 \
  --width 960 --samples 32 --device OPTIX \
  --plan studio/specular-relay/plan.json
```

`render.py` records the Blender version, device, sample count, dimensions and scene/plan hashes before rendering. Resume requires the same render contract and complete PNG files. Use a new output directory after a scene change. The finished sequence is 900 frames at 1920 × 1080 and 30 fps. The runner converts the displayed sRGB PNG transfer to limited-range BT.709, encodes H.264 with AAC sound, creates the GIF excerpt and decodes both exports in full.

## Timing and construction

| Time | Picture |
| --- | --- |
| 0–4 s | A moving reflection traces the edge; the camera reveals its thickness and curvature. |
| 4–9 s | An orbit changes the overlap of chrome, a glass core and foreground fragments. |
| 9–14 s | The eight segments open and the core clears the camera path. |
| 14–18.5 s | The camera passes through metal and glass apertures. |
| 18.5–23 s | A deliberate cut introduces a stable set of converging facets. |
| 23–27.5 s | The original segments close while the facets move aside. |
| 27.5–30 s | The complete contour settles; the score has room to decay. |

`plan.json` holds the event times used by both picture and sound. `scene.py` separates object motion, camera motion, lighting and compositor finish. Actual lights produce the bright surface reflections; compositor glare extends those highlights into streaks. Cyan and magenta light accents are art direction, not a spectral-dispersion simulation. Refractive caustics are disabled in this production setup.

`score.py` synthesizes the music and effects from oscillators, envelopes and seeded noise. It exports separate music/effects stems, a stereo mix and measured loudness metadata. The output is original synthesis with no narration or third-party audio samples.

## Publication and review

[Watch or download the film, inspect its preview and read the completed review](../../docs/specular-relay.md). The GIF is an eight-second, 720 × 405 silent excerpt at 10 fps, with an intentional cut at its loop boundary. The exporter enforces an 8 MiB preview budget. The full MP4 includes the score. Generated frames, WAV files, MP4 and GIF files belong under ignored `dist/`; only source and compact review metadata are tracked in Git.
