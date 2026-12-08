# Microcosmic Bloom · 微观绽放

一段液滴视频，被加工成了生长中的立体薄膜：金色卷片、蓝紫折叠、青蓝层片，最后收束为带有玻璃珠的蓝色曲面。原片中的颜色边界和生长过程决定了主体形状；厚度、弯折、材质与镜头由这段视频专用的算法构造。

32 秒影片包含原创配乐。前 24 秒展示艺术化画面，最后 8 秒把原片局部与处理结果按相同源时间并排呈现。对比左侧只作裁切和缩放，右侧展示艺术化结果；“ORIGINAL / DETAIL”明确表示原片的局部放大。

## 观看

[播放或下载完整影片（32 秒，含配乐和原片对比）](https://github.com/LIghtJUNction/motion-skills/releases/download/microcosmic-bloom-2026-12-09/microcosmic-bloom.mp4) · [GitHub Release](https://github.com/LIghtJUNction/motion-skills/releases/tag/microcosmic-bloom-2026-12-09)

[![原片与艺术化结果的同步对比](https://github.com/LIghtJUNction/motion-skills/releases/download/microcosmic-bloom-2026-12-09/microcosmic-bloom-preview.gif)](https://github.com/LIghtJUNction/motion-skills/releases/download/microcosmic-bloom-2026-12-09/microcosmic-bloom.mp4)

| 文件 | 实际规格 |
| --- | --- |
| 完整影片 | 1920 × 1080，30 fps，32 秒，23,471,172 字节；H.264 与立体声 AAC |
| GIF 预览 | 720 × 405，10 fps，7 秒、70 帧，6,357,252 字节；256 色全局调色板 |

预览选取影片的 25–32 秒，首帧从已经展开的金色形态开始。末尾回到开头采用明确的剪辑跳转。较小的 96 色候选出现了明显色阶断层，因此最终保留更多颜色，采用 8 MiB 的预览预算。

完整像素解码、关键帧、同源时间映射和音轨数值检查已执行；完整正常速度播放、主观试听和用户审美验收没有记作完成。[审查记录](../studio/microcosmic-bloom/review.json)将这些范围分别保存。

## 从素材到作品

| 原片里真实存在的特征 | 这次采用的处理 |
| --- | --- |
| 逐渐变宽的金色前沿 | 提取暖色区域，让它成为有厚度、受光照影响的卷曲表面 |
| 蓝色薄膜与内部红色区域 | 保留两者的位置关系，以蓝紫材质展开连续折叠 |
| 清晰的青蓝界面 | 把同一形态分成相互对应的细层，逐渐展开深度 |
| 蓝色区域中的明亮微结构 | 在真实亮点位置建立稳定采样，小珠随所在区域的生长出现 |

这些三维形态是艺术解释。它们保留素材中的位置和生长信息，不代表测得的真实深度，也不是化学过程的物理模拟。算法先处理这段素材的具体条件，再选择表现形式；换一段视频，需要重新分析。

## 制作与复现

[完整制作源码与命令](../studio/microcosmic-bloom/README.md)包含素材提取、原生场景、原创分轨配乐和同步对比合成。[设计记录](../studio/microcosmic-bloom/decisions.md)解释候选方向、实际改动、取样范围和判断依据。

这次使用的通用能力是 [Adaptive Video Art](../skills/adaptive-video-art/SKILL.md)。新增的 [Video GIF Preview](../skills/video-gif-preview/SKILL.md)负责从影片中选择片段、控制 GIF 的调色板与大小，并检查实际帧数、时间、循环和像素解码。转换与公开发布是两个独立步骤。

## 可直接调用

```text
使用 motion-skills，把这个视频加工成一件艺术作品。
先分析素材，再为它定制算法；成片加入同一源时间的原片与结果对比。
```

```text
使用 video-gif-preview，从这个视频里挑一段适合 README 的动态预览。
保留关键动作，控制文件大小，检查循环和实际导出结果。
```

主技能内置了 GIF 转换包，也可单独安装：

```bash
npx skills add LIghtJUNction/motion-skills --skill video-gif-preview --global
```
