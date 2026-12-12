# 归档：已否定的三组动效研究

[English](motion-studies.md) · [使用指南](guide.zh-CN.md)

## 审片状态：已否定

2026-12-08，用户对本页这组影片明确评价：“现在这个是最丑的”。这组作品已退出 README 推荐展示，原片与源代码作为技术研究归档。具体问题见[画面复盘与重做要求](motion-studies-critique.zh-CN.md)。

这次反馈针对本组作品的展示效果。下文保留原制作过程的技术记录；技术检查通过不构成审美认可。再次进入推荐展示，需要重新设计画面并重新审片。

这组三段归档示例用六个原创场景演示可复用的方法。每段音乐都按自己的画面事件重新编排。图形与合成声音属于机制演示，不声称是真实产品录屏或物理模拟结果。

| 示例 | 带声音的视频 | 学到的制作方法 | 配乐处理 |
| --- | --- | --- | --- |
| 手势与响应 · 12 秒 | [播放 MP4](https://github.com/LIghtJUNction/motion-skills/releases/download/motion-studies-2026-12-08/gesture.mp4) | 两个独立输入留下光迹，再用连续控制改变接触场；输入结束后余迹仍然存在 | 稀疏拨弦音句、少量触碰提示、较轻的材质摩擦声 |
| 表示转换 · 24 秒 | [播放 MP4](https://github.com/LIghtJUNction/motion-skills/releases/download/motion-studies-2026-12-08/representation.mp4) | 轮廓样本转为径向特征图；记录转为散点，再按明确分组计算数量 | 两段克制的音句；读取标签和结果时留出空间 |
| 一次材质事件 · 16 秒 | [播放 MP4](https://github.com/LIghtJUNction/motion-skills/releases/download/motion-studies-2026-12-08/material.mp4) | 带状体与放射薄壳分别经历准备、释放和消散；碎片从原位置接续运动 | 持续和声、选择性的释放重音，以及较长的材质余音 |

## 可检查的底层方法

- [Abstract Field Sculpture](../skills/abstract-field-sculpture/SKILL.md)：补充输入坐标映射、独立手势身份、持续历史和参数连续变化。
- [Representation Flow](../skills/representation-flow/SKILL.md)：转换表示时保留对象对应关系，明确拆分、合并和统计口径。
- [Material Event Cinema](../skills/material-event-cinema/SKILL.md)：让一次材质变化完整发生，保留碎片脱离前后的连续性与余波。
- [Motion Soundtrack](../skills/motion-soundtrack/SKILL.md)：按画面事件编排原创音符、音效和停顿，输出可分别编辑的分轨。

这些方法已经打包进主技能的离线资源。通过[安装更新流程](guide.zh-CN.md)更新一个 `motion-skills` 入口即可使用。

## 复现与修改

上方归档影片保留原配乐。当前脚本用摩擦声跟随手势，用一段乐句覆盖一组变化，薄壳脱开时只留一声短促的闷响。原版配乐源码见提交 `65dc636`。

在已安装渲染依赖的仓库中运行：

```bash
npm run render:studies
```

输出位于 `dist/motion-studies/`：三段 MP4、可编辑乐谱 JSON、画面共同时间线、音乐与音效分轨、混合 WAV、母带 WAV 和交付测量记录。追加 `-- --only gesture`、`representation` 或 `material` 可单独制作一段。命令会先测量混音，再进行两遍响度处理，最后重新测量 AAC 成片。本组示例采用 −18 LUFS 综合响度和 −2 dBTP 真峰值上限；它们是本次制作目标。

修改[原创编排源代码](../studio/motion-studies-scores.mjs)及相应的[手势场景](../studio/gesture-material-study.mjs)、[表示转换场景](../studio/representation-study.mjs)、[材质事件场景](../studio/material-event-study.mjs)。声音事件直接来自场景导出的时间线。换题材时，需要重新设计视觉论点、构图、音句和段落。

## 验证范围

定向检查覆盖坐标映射、持续历史、对象身份、分组统计、碎片接续、声音落点、实际 PCM 统计，以及仅压低音乐的旁白避让。成片已经过全时间线抽帧和关键转换帧检查；三段均为 48 kHz 双声道 AAC，时长与计划一致，编码后综合响度约 −18 LUFS。声音信号测量已完成，实际听感另行标记，未用测量结果代替听审。

原 README 预览随历史版本保留，本组作品已退出推荐展示。成片位于[发布页](https://github.com/LIghtJUNction/motion-skills/releases/tag/motion-studies-2026-12-08)，Git 保留可编辑代码、技能说明和通用矢量示意。
