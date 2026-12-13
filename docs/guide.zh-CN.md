# Motion Skills 使用指南

[回到动态展厅](../README.zh-CN.md) · [English](guide.md)

Motion Skills 是一套可按需查阅的影像、动作和声音资料。可以只借用其中一个做法，也可以从零设计。剧情、画风、时长和节奏由这次创作决定。

## 安装主技能

先安装一个手动调用的主技能，安装器会让你选择使用的 agent：

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

需要项目级安装时，去掉 `--global`。检查并更新已安装的主技能：

```bash
npx skills check
npx skills update motion-skills
```

主技能已经内置离线技术资料库。全局只注册这一个入口，模型就可以按任务读取和组合其中的制作方法；子技能的说明、脚本和模板作为主技能内部资源保存，无需把每种风格都加入全局技能列表。更新时保留整个技能目录，详见[安装与资料发现规则](../skills/motion-skills/references/installation.md)。

## 按需使用

Codex 用 `$motion-skills`，Claude Code 用 `/motion-skills`。可以直接描述成片，也可以只问一个细节。

> $motion-skills 拍一段追逐。镜头始终留在终点线，靠声音交代谁在领先。

> $motion-skills 角色踩上正在转动的平台后脚底打滑。只帮我找出原因。

[剧情与节奏](../skills/motion-skills/references/short-film.md)、[动作与重量](../skills/motion-skills/references/character-direction.md)和[声音](../skills/motion-skills/references/sound-direction.md)可以分开看。[主题索引](../skills/motion-skills/references/index.md)收录其他资料。示例不规定镜头顺序，制作计划和选型工具也都可选。

[按画面和声音找素材](resources.md) · [工具与样片](../skills/motion-skills/references/installation.md)

在主技能目录运行 `node scripts/motion.mjs board motion.html`，打开生成的网页即可离线看图。也可以用 `node scripts/motion.mjs find 角色表演` 搜文件。

## 改善一个制作片段

打开[制作手册](production-playbook.zh-CN.md)，按音效、合成、自然中文配音、资产/字幕预检或导演关系选读。中英文入口随单一主技能携带，包含原创可运行诊断，不增加全局技能或强制软件。

## 把普通视频加工成艺术作品

```text
$motion-skills 把这段普通视频加工成一件艺术作品。
先分析它的主体、运动、纹理和空间关系，
为这段素材定制算法、构图和节奏，完成渲染并筛选成片。
```

主技能会选择 [Adaptive Video Art](../skills/adaptive-video-art/SKILL.md)。它先找出值得放大的素材特征，再比较图像重编码、时间重组、局部材料替换或剪辑构图等方向，编写这一次的处理程序。算法可以随素材改变；单个输入视频就能成为完整创作的原材料。

技能包含素材检查和逐帧渲染工具，要求显式提供自定义算法。成片要与原片及更简单的方案比较，检查主体、留白、节奏和时间连续性；效果弱的部分继续改写或删除。[两组可复现研究](../studio/video-art-studies/README.md)使用不同主体和不同算法，并记录素材性质与实际检查范围。

## 制作科学小多图

使用“科学小多图”“参数联动”或“同步参数面板”描述这种制作方向，主技能会选择[同步比较方法](../skills/synchronized-comparison/references/parameter-linked-panels.md)。先明确公式和要比较的问题，再用同一份输入计算图形、矩阵与读数。焦点以外的面板继续运动，保持同步关系。

```text
$motion-skills 用科学小多图解释这些算子如何响应同一个输入。
固定镜头和比例，让公式、线框与基向量同步变化。
根据要解释的问题设计布局，检查几何关系与循环连续性。
```

该方法已经包含在单一主技能中。每次根据内容决定面板数量、几何对象和聚焦顺序。

## 让运动可复现、可检查

按[可测量的导演方法](../skills/motion-skills/references/measurable-direction.md)，为当前镜头确定主体大小、接触位置、焦点和运动目标，并在手机等实际观看尺寸下检查。场景可以直接求出任意时刻的状态；复杂物理效果也可以读取确定性的模拟缓存。画面和声音共用事件时间，减少两套时间表各自修改造成的偏差。

[弹性表演方法](../skills/elastic-character-performance/references/closed-form-motion.md)新增解析弹簧工具，可独立计算任意时间的位置与速度，保留初始动量。自然频率、阻尼和接触规则分别定义，反弹次数根据实际运动判断。

[连续画面检查](../skills/motion-skills/references/temporal-review.md)提供逐帧变化测量工具，同时检查整幅画面和指定区域，辅助定位“背景在动、主体却停住”的情况。输出报告与变化曲线，区分有意停留、异常低变化、连续循环和剪辑循环。测量完成后，正常速度播放和声音试听仍需分别进行。

这些方法随单一主技能一起提供。源码仓库可运行 `npm run check:temporal` 验证合成视频和解析运动案例。

## 给视频配音与设计声音

参见 [音频安装核验与可运行入口](audio-entry.md)，区分音轨混音与语音生成的运行前提。

```text
$motion-skills 给这段剪好的视频配音，保留画面剪辑。
先判断哪里需要旁白，哪里适合动作音效、音乐或留白。
让重读词和声音冲击点对准具体动作，
保留独立音轨，检查最终成片的声音。
```

[Motion Sound Design](../skills/motion-sound-design/SKILL.md) 已内置到主技能，涵盖口语脚本、发音表、声线与表演、动作音效、音乐衔接、留白和混音。已有影片使用 `score-existing` 路由；新片可把 `voiceover` 或 `sound-design` 与视觉目标组合。

声音文件可能先有空白、吸气或渐强。时间轴用 `asset_anchor` 标记裁剪后素材内部真正需要对齐的重音，再计算文件放置位置。[配音工具说明](../skills/motion-sound-design/references/audio-plan.md) 提供共享时间轴、素材清单、混音及成片测量方法；依赖 Python 3、FFmpeg 和 FFprobe。

工具会把音轨、响度和峰值检查与实际试听分开记录。发音是否自然、音乐是否遮住人声、手机小音量下是否清楚，需要听过再判断。README 的 GIF 只展示静音预览，完整声音随 MP4 等带音轨的成片交付。

学习参考片或给连续镜头设计声音时，先按[参考分析方法](../skills/motion-sound-design/references/reference-analysis.md)检查整段发展，再用[本地分段报告](../skills/motion-sound-design/references/reference-audio.md)分别查看音量、频谱与立体声变化。根据这些关系设计新片的配器、自动化曲线和少量动作重音。具体乐器、音乐主拍和听感仍由实际试听确认；分析只需现有的 Python 与 FFmpeg，无需服务账号。

## 学习材质揭示与动作声音

用[材质事件](../skills/material-event-cinema/references/shell-reveal.md)处理外壳、内腔、截面和下一主体的接力，用[重复材质动作声音](../skills/motion-sound-design/references/repeated-material-actions.md)分别设计预备声、释放重音、材质余响和留白。声音和画面读取同一组事件时间，材质变化同时体现在起音、质感与衰减上。

[9.6 秒原创技术示例](shell-reveal-study.md)包含三次不同的材质释放，以及可独立修改的声音分轨。它演示共同时间轴、空心壳体和音频内部锚点的做法；制作自己的影片时，需按产品重新选择形体、开合机制、材质与节奏。方法和示例已随主技能打包，无需再安装多个全局技能。

## 从展厅继续探索

每幅 GIF 都可以整体点击，进入对应技能；安装展区链接到可复制命令。图片提供完整的替代文本。本页是展厅的纯文字阅读入口。

- [全部技能目录](../catalog.json)：以这里的当前内容为准。
- [双语风格图谱](style-atlas.md)：探索新增的 16 种方向，包括材质、图形、空间和角色表演。
- [技能说明与场景选择](guide.md#explore-the-collection)：逐项查看每种方法的作用。
- [主技能](../skills/motion-skills/SKILL.md)：创意判断、路由和组合。
- [制作与渲染](guide.md#produce-a-new-scene)：自定义场景与命令。
- [GIF 展厅的制作方法](gallery.md)：场景源码、编码、Release 和页面生成。
- [GitHub GIF Gallery 技能](../skills/github-video-embed/SKILL.md)：把全宽 GIF 发布流程用于自己的项目；调用名仍是 `$github-video-embed`。
- [创建新技能](../skills/create-motion-skill/SKILL.md)：从独立创意出发，准备人类审核所需的材料。
- [贡献指南](../CONTRIBUTING.md)：添加新的运动语言。
- [参考素材流水线](reference-pipeline.md)：持续提取通用方法。
- [历史成片下载](https://github.com/LIghtJUNction/motion-skills/releases)：保留以前的完整影片。

## 聚焦、选择与局部讲解

| 想表达的关系 | 制作方法 |
| --- | --- |
| 让半调背景适时退后，保留清晰的前景主体 | [Halftone Focus Stage](../skills/halftone-focus-stage/SKILL.md) |
| 在固定窗口中选择对象，并让选中对象连续进入下一步 | [Selection Reel Handoff](../skills/selection-reel-handoff/SKILL.md) |
| 把原位置的局部内容连续提取到可读的讲解区域 | [Context Detail Handoff](../skills/context-detail-handoff/SKILL.md) |

GIF 内的字、按钮外观和图形都属于图像。真正的导航由包裹图片的链接实现，每幅图只有一个目的地。GitHub 的 README GIF 没有页面级暂停控制；需要静态阅读时，可直接使用本指南。

代码、技能文字和原创矢量模板使用 [MIT 许可证](../LICENSE)。外部字体和媒体遵循各自的许可证。

## 让画面与配乐共同表达

[已归档的三组有声研究](motion-studies.zh-CN.md)保留持续输入、对象身份和材质事件时序的技术示例。用户已否定这组作品的视觉呈现，它们已退出推荐展示；复用构图前应先阅读[画面复盘](motion-studies-critique.zh-CN.md)。[Motion Soundtrack](../skills/motion-soundtrack/SKILL.md) 使用画面的共同事件时间线编排原创音乐和音效，输出可分别修改的音乐、音效分轨。每个题材都需重新设计音句与段落。
