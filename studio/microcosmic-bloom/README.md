# Microcosmic Bloom · 微观绽放

A supplied droplet video becomes a sequence of growing metallic and translucent sculptures. The coloured fronts in the actual footage determine the silhouettes and growth; authored depth, folding, thin sections and lighting provide the artistic interpretation. The 32-second film includes original synthesized sound and eight seconds of synchronized source/result comparison.

[Watch the film and its GIF preview](../../docs/microcosmic-bloom.md). Read the [source-specific design decisions](decisions.md) for the alternatives, measurements and interpretation limits.

## Reproduce

Use the original supplied video as a local input. The source footage and rendered binaries are not stored in Git. This production uses Python 3.11+, NumPy, SciPy, Pillow, FFmpeg/ffprobe, and Blender 5.3. The final native scene uses EEVEE on an NVIDIA RTX 4060 Laptop GPU; the scene also exposes a Cycles option for alternate renders. Install the dependencies in your normal environment before running these commands.

```bash
python3 studio/microcosmic-bloom/prepare.py \
  --input /absolute/source.mp4 --output dist/microcosmic-bloom/fields

blender --background --threads 8 --python-exit-code 1 \
  --python studio/microcosmic-bloom/scene.py -- \
  --data dist/microcosmic-bloom/fields \
  --output dist/microcosmic-bloom/frames --frames 1:720 \
  --width 1920 --device OPTIX --engine BLENDER_EEVEE

ffmpeg -framerate 30 -i dist/microcosmic-bloom/frames/%04d.png \
  -vf 'colorspace=ispace=bt470bg:irange=pc:iprimaries=bt709:itrc=iec61966-2-1:space=bt709:range=tv:primaries=bt709:trc=bt709:format=yuv420p' \
  -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p \
  -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 \
  -movflags +faststart -an dist/microcosmic-bloom/art-picture.mp4

python3 studio/microcosmic-bloom/score.py \
  --output-dir dist/microcosmic-bloom/audio

python3 studio/microcosmic-bloom/finish.py \
  --source /absolute/source.mp4 \
  --art dist/microcosmic-bloom/art-picture.mp4 \
  --audio dist/microcosmic-bloom/audio/score.mix.wav \
  --output dist/microcosmic-bloom/delivery
```

For a keyframe check, replace `--frames 1:720` with `--frames 12,120,300,480,660,720` and use a separate output directory. EEVEE uses the active graphics device; `--device` checks availability of the corresponding Cycles backend and selects that backend when `--engine CYCLES` is used. The command never launches an additional agent.

`prepare.py` records the source hash, retained times and crop centres. `scene.py` records its source hash, Blender version and render settings. `finish.py` appends paired frames using the same retiming rule and then adds the 32-second score. It verifies decoding and writes a delivery report. Use new output directories for revised versions and retain the generated manifests with the media.

## Reusable skills

This is one custom application of [Adaptive Video Art](../../skills/adaptive-video-art/SKILL.md). Its particular chemistry subject, palette and sculpture sequence belong to this project. Another source requires its own inspection and algorithm.

[Video GIF Preview](../../skills/video-gif-preview/SKILL.md) converts an explicitly chosen excerpt into a silent preview. Set the actual excerpt, dimensions, cadence, palette, dither, loop and byte budget; its CLI verifies the resulting GIF and reports a budget failure without silently degrading the requested quality. Publication remains the job of [GitHub GIF Gallery](../../skills/github-video-embed/SKILL.md).

The published GIF is reproduced with the independent converter:

```bash
python3 skills/video-gif-preview/scripts/video-gif-preview.py convert \
  dist/microcosmic-bloom/delivery/microcosmic-bloom.mp4 \
  --output dist/microcosmic-bloom/delivery/microcosmic-bloom-preview.gif \
  --start 25 --duration 7 --width 720 --fps 10 \
  --palette global --colors 256 --dither bayer --bayer-scale 3 \
  --background 030609 --loop infinite --max-bytes 8388608
```

The preview begins with an established gold form and returns to it through an intentional editorial cut. Its 6,357,252 bytes fit the chosen 8 MiB budget. The actual source/result comparison remains eight seconds in the full film. The [review record](review.json) binds both media files to their hashes and keeps static inspection, decoding, playback and listening separate.
