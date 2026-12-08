# Specular Relay · 折光接力

**30 seconds · 1920 × 1080 · 30 fps · original stereo score**

[Watch or download the complete film](https://github.com/LIghtJUNction/motion-skills/releases/download/specular-relay-2026-12-09/specular-relay.mp4)
 · [Media release](https://github.com/LIghtJUNction/motion-skills/releases/tag/specular-relay-2026-12-09)
 · [Source and reproduction](../studio/specular-relay/README.md)

<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/specular-relay-2026-12-09/specular-relay.mp4">
  <img src="https://github.com/LIghtJUNction/motion-skills/releases/download/specular-relay-2026-12-09/specular-relay-preview.gif" alt="Specular Relay: a chrome sculpture opens into a reflective corridor before glass facets gather and the original structure returns. Click for the full 30-second film with sound." width="100%" />
</a>

A moving highlight reveals the edge of a chrome sculpture. Its segments open, the camera passes through nested metal and glass apertures, and a constellation of cut facets gathers before the sculpture closes again. Cyan and magenta reflections travel along the edges; localized star streaks punctuate the movement. The original synthesized score follows the same event times as the picture.

《折光接力》从一道金属边缘的亮光开始。完整形体逐步展开，镜头穿过金属与玻璃构成的通道；散开的切面随后聚拢，让原来的结构重新合拢。青色与洋红色反射沿着边缘移动，星芒集中在亮面与转折处。原创合成配乐与画面共用一份时间表。

The README preview is an eight-second silent excerpt. Its return to the first frame is an intentional excerpt cut; the complete film contains the opening, reassembly, resolved ending and sound.

README 中展示的是 8 秒无声节选，循环边界采用明确切换。完整影片包含开场、重组、收尾及声音。

## Construction

The film applies the [reflective object staging method](../skills/motion-skills/references/reflective-object-staging.md) in a native Blender/Cycles scene. Geometry, camera, lighting and compositor finish are authored separately. Real area and point lights produce the surface highlights; glare processing extends those existing highlights into streaks. Colored reflections come from the lights, rather than a spectral-dispersion simulation.

The scene uses generated geometry and materials. The score uses oscillators, envelopes and seeded noise, with no narration or external samples. [The production source](../studio/specular-relay/README.md) includes the scene, shared timing plan, audio synthesis and export runner.

## Export and review

| Export | Duration | Picture | Sound | Size |
| --- | --- | --- | --- | --- |
| Full MP4 | 30.00 s | 1920 × 1080, 30 fps, 900 frames | AAC, 48 kHz stereo | 52.84 MiB |
| README GIF | 8.00 s | 720 × 405, 10 fps, 80 frames | Silent | 7.99 MiB |

Both exports decoded in full without errors. Visual inspection covered one decoded frame per second across the film, plus 16 samples around the aperture reveal, the deliberate 18.5-second cut, reassembly and the ending. The preview's first and last frames were also inspected. Encoded audio measured −16.06 LUFS integrated loudness and −1.79 dBTP true peak. The linked record defines the review scope.


[Machine-readable production record](../studio/specular-relay/review.json) records the exact source hashes, export sizes, media checks and review scope. Generated media is distributed through the linked release; the repository contains its editable source.
