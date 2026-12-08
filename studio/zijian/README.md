# 字间

[观看完整有声影片 / Watch the film](https://github.com/LIghtJUNction/motion-skills/releases/download/zijian-2026-12-09/zijian-1080p60.mp4) · [Release](https://github.com/LIghtJUNction/motion-skills/releases/tag/zijian-2026-12-09)

[![字间 · Between Glyphs — silent preview](https://github.com/LIghtJUNction/motion-skills/releases/download/zijian-2026-12-09/zijian-preview.gif)](https://github.com/LIghtJUNction/motion-skills/releases/download/zijian-2026-12-09/zijian-1080p60.mp4)

README preview: 6.58 seconds, 640 × 360, silent loop.

A 20-second original typography film, made for a Fable-style pure-text flash
brief. The shared 门 radical provides the visual anchor while 问、间、闷、闻
change their internal structure and material. The final 字间 title has a fully
sharp 2.4-second hold.

The edit opens with a quiet deformation, develops outline history and local
refraction, then tightens into microtype, a dense character wall, strips and
bounded twists. Every visible foreground mark comes from the authored glyphs.
Warm paper, near-black and cobalt carry the material contrast. The original
electronic score builds from a sparse pitched contact into syncopated pulses,
then releases under the final title. There is no narration or caption layer.

## Reproduce

Requirements: Node 22 or newer, Chromium with WebGL2, FFmpeg, the repository's
`@napi-rs/canvas` dependency, and Python with NumPy, SciPy and Pillow. The included
glyph outlines remove the font-installation dependency. FontTools is needed
only to regenerate `glyphs.json` from the original font collection.

Run from the repository root:

```bash
node studio/zijian/prepare.mjs
python3 studio/zijian/prepare.py --sdf
python3 studio/zijian/score.py --output studio/zijian/dist/score.wav
node studio/zijian/render.mjs --width=1920 --fps=60 --output=dist/picture-final.mp4
ffmpeg -y -i studio/zijian/dist/picture-final.mp4 -i studio/zijian/dist/score.wav -map 0:v:0 -map 1:a:0 -c:v copy -af volume=-0.4dB -c:a aac -b:a 256k -ar 48000 -movflags +faststart studio/zijian/dist/zijian-1080p60.mp4
python3 studio/zijian/inspect-film.py
```

Set `CHROMIUM_PATH` if Chromium is installed elsewhere. The renderer launches
its own temporary headless process and talks to its native DevTools endpoint;
it does not need Playwright or a signed-in browser. All frames are addressed by
absolute time, so proof frames and final export use the same scene function.

To inspect individual frames:

```bash
node studio/zijian/render.mjs --proof --width=1280 --times=0,3.5,6.7,11.45,14.95,17.6,19.983333
```

## Source map

- `plan.json`: the integer-frame-compatible edit, invariant, palette and holds.
- `glyphs.json`: editable vector outlines derived from Noto Sans CJK SC Bold.
- `scene.mjs`: source sampling, typography compositing and the shared clock.
- `prepare.mjs` and `prepare.py`: vector mask and signed-distance texture cache.
- `score.py`: original deterministic stereo score, mix and signal measurements.
- `render.mjs`: native Chromium capture and H.264 encoding.
- `inspect-film.py`: decoded-frame checks and encoded contact sheets.
- `review.json`: performed checks and explicitly pending perceptual checks.

WebGL2 performs the field deformations. The recorded export backend is ANGLE /
SwiftShader (software Vulkan); it is not evidence of physical GPU rendering or
an optical glass simulation. Generated PNG, WAV and MP4 files remain in the
ignored `dist/` directory. The editable source is kept in Git.

## Attribution

Visual composition, edit, field animation and score are original for this brief.
The Fable influence is the registered shape through material changes and the
tightening cadence. No reference video or audio is embedded. The Noto-derived
outlines retain their SIL Open Font License; see `NOTICE.txt`.
