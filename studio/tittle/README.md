# Motion Skills · The Wandering Dot / 出走的点

The red dot over the first **i** leaves the word, rises over paper mountains and a pixel harbour, then looks back at us. A cloud of points spells the name again.

「motion」里 i 上的红点跳出字面，变成纸山和像素港湾上空的太阳。眼睛一眨，虹膜散成光丝，再聚回片头的字。

[Film with sound / 有声版](https://github.com/LIghtJUNction/motion-skills/releases/download/tittle-2026-12-17/Motion-Skills.mp4) · [Loop / 循环动图](https://github.com/LIghtJUNction/motion-skills/releases/download/tittle-2026-12-17/Motion-Skills.gif)

## Follow the dot / 分镜

| Seconds | Action | Edit the scene | Related skill |
| --- | --- | --- | --- |
| 0–2.5 | The lowercase letters stretch in sequence. The first tittle breaks free. | [Hand-drawn glyphs](letter.h) | [Expressive type](../../skills/soft-type-reveals/SKILL.md) |
| 2.5–5.625 | A folded crane swings its wings across seven moving ridges. | [Creases and layers](ranges.h) | [Paper folds](../../skills/paper-fold-engineering/SKILL.md) |
| 5.625–8.75 | The sun stays in place as the paper gives way to a 384 × 192 harbour. | [Parallax and water](city.h) | [Pixel worlds](../../skills/pixel-world-cinema/SKILL.md) |
| 8.75–12.5 | Eyelids close around the skyline. The sun becomes an iris. | [Print screen](iris.h) | [Halftone](../../skills/halftone-focus-stage/SKILL.md) |
| 12.5–16.5 | The ring turns in depth, stretching into a shell of 422 filaments. | [Projection](filament.cpp) | [Luminous fibers](../../skills/luminous-fiber-volumes/SKILL.md) |
| 16.5–20 | Samples from the same strands fly back into the glyphs. The dot lands, reversing the ink and paper. | [Particle targets](filament.cpp) | [Point clouds](../../skills/cinematic-point-cloud/SKILL.md) · [Figure and ground](../../skills/figure-ground-inversion/SKILL.md) |

## Render / 重新渲染

Use Linux with Bash, g++ with C++17 and OpenMP, pkg-config, Cairo development headers, FFmpeg with libx264rgb, libx264 and AAC, ffprobe, FluidSynth, Python 3.10+ with NumPy and SciPy, and [video-shell](https://github.com/LIghtJUNction/video-shell/tree/d2d1b41094118d4d789df144b60f17a3d0862501). The original score uses S. Christian Collins’ [GeneralUser GS](https://www.schristiancollins.com/generaluser.php) 2.0.3. Supply your own copy of the SoundFont. The project contains no font files, recordings or third-party sample banks.

Start in the repository root or the extracted source directory. Use an absolute path for the instrument bank and a fresh output directory outside the repository.

在仓库或解压后的工程根目录执行。先安装 video-shell 和上述依赖，并指定本机的音色库。输出目录需尚未创建。

```bash
bash studio/tittle/render.sh /tmp/motion-dot /path/to/GeneralUser-GS.sf2
```

[render.sh](render.sh) builds two C++ renderers, writes five lossless takes with overlapping handles and invokes [edit.vsh](edit.vsh) to trim, join, attach the [eight-bar score](music.py) and export the 20-second MP4 at 1920 × 960, 24 fps. The GIF helper renders the entire loop at 576 × 288, 12 fps. The last half-second holds the original wordmark. Edit the frame ranges in both files together. [plan.json](plan.json) describes the intended cuts and review frames.

For the full repository, run the delivery inspector with Node.js 20+ and a fresh review folder. The [audience review](../../skills/motion-skills/references/audience-review.md) covers how the dot reads at phone size and whether the ending rewards a second look.

```bash
node skills/motion-skills/scripts/inspect-delivery.mjs \
  --plan studio/tittle/plan.json --video /tmp/motion-dot/Motion-Skills.mp4 \
  --out /tmp/motion-dot/review --strict-timing
```
