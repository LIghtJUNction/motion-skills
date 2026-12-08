# Open Frame — Motion Skills 宣传片

[English](showreel.md) · [返回动态展厅](../README.zh-CN.md)

**[观看或下载完整的 72 秒影片](https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v1/motion-skills-film.mp4)**

<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v1/motion-skills-film.mp4">
  <img src="https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v1/motion-skills-film.gif" alt="Open Frame：一个可编辑画框经历折纸、黏土、水墨、纤维与空间变化。这段 12 秒无声预览可点击打开完整的 72 秒有声影片。" width="100%" />
</a>

**一个可编辑画框，多种运动方式。** *Open Frame* 让一对方括号经历折叠、压塑、编织、装配与空间变化。全片用 27 个镜头组合 20 项动效技法，以 Fable 风格的剪辑保留轮廓的连续性，让材质与动作不断变化。[制作计划](../studio/showreel/plan.json)记录了镜头、所用技法和文字阅读区间。

完整影片为 72 秒、1920 × 1080、30 fps，包含原创配乐。上方 GIF 是 12 秒无声预览。[Release 清单](https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v1/manifest.json)记录渲染所用的源代码提交及媒体校验值。

## 片中展示了什么

| 技法分工 | 可见的动作 |
| --- | --- |
| 材质与绘制 | 纸张折叠、黏土换姿、墨迹沉积、纤维生长；透光布料、笔触、像素与工程线稿继续解释同一画框。 |
| 剪辑与揭示 | 匹配剪辑保留轮廓，配色变化、图底反转与分层遮罩改变画框的呈现方式。 |
| 形体与空间 | 零件装配、层级展开、稳定点样本保持形状，连续场改变表面。 |
| 选择与修改 | 六个真实技能 ID 说明各自职责；共用时间线协调形体、材质和声音；修改 `depth` 后，同一时钟下的两个视图呈现实际几何差异。 |

这些画面是原创视觉示意，包括路由图和参数控制，并非真实产品界面录屏或物理测量。手动调用、选择技法和组合方法的规则见[主技能](../skills/motion-skills/SKILL.md)；这支影片如何实现这些示意见[制作记录](../studio/showreel/README.md)。

## 为自己的项目制作影片

先安装主技能：

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

手动调用主技能，说明项目、观众、片长和发布位置。主技能随后自动选择并组合适合的可用技法。你可以直接指定风格，无需逐个列出子技能。不同工具中的调用方式见[安装与使用说明](guide.zh-CN.md#安装主技能)。

```text
$motion-skills 为这个项目制作一支 72 秒的宣传片。
先阅读仓库，用运动展示项目实际解决问题的方式。
采用 Fable 风格的匹配剪辑、材质变化和由舒缓转向紧凑的节奏。
自动选择并组合适合的技法，设计原创画面，
渲染影片，并在交付前检查完整时间线。
```

## 编辑与重新渲染

影片画面源码位于 [film.mjs](../studio/showreel/film.mjs) 和 [materials.mjs](../studio/showreel/materials.mjs)，时间安排位于 [plan.json](../studio/showreel/plan.json)，配乐源码位于 [showreel-score.mjs](../tools/showreel-score.mjs)。其中 19 个物体音效从与画面共用的命名事件解析起始时间。可编辑源码保留在仓库，MP4 和 GIF 保存在固定版本的 Release 中。

安装 Node.js 20 或更新版本、FFmpeg、DejaVu Sans 和 Noto Sans CJK 字体后，在仓库根目录运行：

```bash
npm ci
node tools/render-showreel.mjs
```

命令会下载固定版本并核对校验值的 Space Grotesk 字体，然后在 `dist/showreel/` 生成影片、README 预览、渲染清单和技术检查结果。[制作记录](../studio/showreel/README.md)说明技法分工、素材来源及已完成检查的范围。[发布工作流](../.github/workflows/showreel-release.yml)将 Release 绑定到渲染所用的源代码提交，并在复用上传文件前核对校验值；影片内容改变时，需要使用新的 Release 版本。

[打开 Release](https://github.com/LIghtJUNction/motion-skills/releases/tag/showreel-2026-12-08-v1) · [阅读使用说明](guide.zh-CN.md)
