# One signal, three forms

[Watch the complete 18-second film](https://github.com/LIghtJUNction/motion-skills/releases/download/parameter-study-2026-12-09/one-signal-three-forms.mp4) · [Six-second GIF preview](https://github.com/LIghtJUNction/motion-skills/releases/download/parameter-study-2026-12-09/one-signal-preview.gif) · [Reusable method](../../skills/synchronized-comparison/references/parameter-linked-panels.md)

An original, deliberately silent mathematical motion study compares rotation, shear and reciprocal stretch. A centered cube and a spherical wire surface receive the same matrix in each column. All six views share one angle, fixed orthographic projection and fixed scale. Their matrix readouts, basis arrows, cube vertices and surface marker come from the same evaluated state.

## Render

Run from the repository root with the existing Canvas dependency and FFmpeg:

```sh
node tools/render.mjs --scene studio/parameter-study/scene.mjs --duration 18 --width 1200 --height 1200 --fps 60 --output dist/parameter-study/one-signal-three-forms.mp4
node tools/render.mjs --scene studio/parameter-study/overview.mjs --duration 6 --width 1200 --height 1200 --fps 30 --output dist/parameter-study/one-signal-overview.mp4
node studio/parameter-study/palette.mjs dist/parameter-study/palette.ppm
ffmpeg -i dist/parameter-study/one-signal-overview.mp4 -i dist/parameter-study/palette.ppm -filter_complex '[0:v]fps=15,scale=720:-1:flags=lanczos[v];[v][1:v]paletteuse=dither=none:diff_mode=rectangle' -loop 0 dist/parameter-study/one-signal-preview.gif
node --test studio/parameter-study/scene.test.mjs
```

`scene.mjs` exports `render`, `renderOverview` and `sceneState`. The full study keeps all columns readable, then directs attention to rotation, shear and stretch before returning to the full comparison. The overview shows one six-second cycle at full visibility for a short GIF. Both entry points use the same geometry and matrix evaluation; neither depends on frame history, randomness or wall time. Keep encoded media outside Git.

## Model

Use row-major matrices multiplying column vectors, with the origin fixed at the common center. The cube spans `[-0.8, 0.8]³`; the sphere radius is `0.95`. Basis arrows end at `A eᵢ`, and the surface marker is `A (0.95, 0, 0)`. A matrix column's color identifies the corresponding input axis.

The common parameter is `θ = 2π (t mod 6) / 6`. Rotation uses `Rz(θ)`. Shear uses `Hxy(k)` with `k = 0.85 sin θ`, meaning `x′ = x + k y`. Reciprocal stretch uses `diag(s, 1/s, 1)` with `s = exp(0.45 sin θ)`. Every displayed determinant is calculated from that column's matrix and equals one within floating-point precision. Rotation also preserves lengths and angles. Shear and stretch preserve volume while changing shape.

Attention changes opacity only. Every panel continues to evaluate from the current shared input while dimmed. The brief shifts over 0.5-second transitions: all columns, rotation, shear, stretch, all columns. The dimmed value is 0.34. Those presentation choices belong to this study and should be redesigned for another explanation.

The numerical checks cover volume, rotation length preservation, shear direction, the declared matrix convention, linked geometry, movement during dimming, loop closure, out-of-order sampling and panel bounds under the fixed camera. Encoded-frame review and playback remain separate visual checks. This is an analytic mathematical model, with no measured product or physical-performance claim.

The GIF uses an authored 24-color palette taken from the scene. It reserves shades for each axis so quantization retains the matrix-to-vector color relationships. The preview is 720 × 720 at 15 fps; use the full 1200 × 1200, 60 fps film to inspect fine grid lines.

## 中文制作说明

本示例用同一个角度比较旋转、剪切和保体积拉伸。每列的矩阵、基向量、立方体与曲面共用计算结果，六幅图使用同一固定正交相机与相同的比例。聚焦只改变亮度，其他图形仍在同步运动。

制作顺序是先确定公式与坐标约定，再生成顶点和曲线，最后用视觉层级帮助读图。三种变换的行列式都为 1；旋转同时保持长度。球面上的红色标记位于原始 x 轴方向，因此在此剪切下保持不动，展示该方向的不变性。

这种方法已经纳入 `synchronized-comparison` 0.2.0，并包含在单一主技能中。可以让 `$motion-skills` 制作“科学小多图”或“参数联动”讲解；根据新的问题选择面板数量、几何对象、公式和聚焦顺序。

完整版为 1200 × 1200、60 fps、18 秒；GIF 为 720 × 720、15 fps、6 秒。两者都是静音数学模型示例。源码与可编辑矢量留在仓库，成片作为 Release 附件发布。
