# Motion Skills

根据具体产品、使用场景与目标受众创作视频的动效技能库。复用技术原理，每次重新设计叙事、主体、构图与节奏。**必须打破定式，禁止千篇一律，禁止直接套用模板或仅做换皮。**

[English](README.md) · [观看 / 下载宣传片](https://github.com/LIghtJUNction/motion-skills/releases/latest) · [添加技能](CONTRIBUTING.md)

https://github.com/user-attachments/assets/adb30190-b0c1-4f99-9421-ee3ded08f22a

[下载高清 MP4 原片](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.3.0/motion-skills-fable.mp4)

**20 秒 · 1080p · 50fps · 原创立体声配乐。** 新片 *The Creative Thread* 将 Fable Promo 与六个已有动效技能组合：一条原创运动曲线贯穿纸层、金属、玻璃、构造线、文字、点云与空间反馈。查看[分镜说明](promo/fable-storyboard.json)、[场景源码](studio/fable-film.mjs)和[复现指南](docs/fable-film.md)。

[首版 36 秒演示片](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.1.0/motion-skills-promo.mp4)继续提供下载。

## 三款产品预览

SSMCP、ztty、LMM API 的独立创意回归场景。相同配色与字体，分别表达授权边界、终端交互、模型路由与用量回执。

[![SSMCP、ztty、LMM API 分镜预览](docs/creativity/contact-sheet.svg)](docs/creativity/contact-sheet.svg)

[查看完整分镜](docs/creativity/contact-sheet.svg) · [下载同步播放报告](https://github.com/LIghtJUNction/motion-skills/actions/runs/47965051269/artifacts/16125208609)（解压并打开 `report.html`） · [检测与评分结果](#创意多样性回归)

以上为可渲染测试场景的分镜与播放报告，并非产品实录或三支独立 MP4。手机 App 若不显示上方原宣传片播放器，可[在浏览器打开视频](https://github.com/user-attachments/assets/adb30190-b0c1-4f99-9421-ee3ded08f22a)。

## 技能目录

| 技能 | 解决的表达问题 |
| --- | --- |
| [Motion Skills](skills/motion-skills/SKILL.md) | 手动调用主技能，由模型根据产品自动选择、组合和验收子技能 |
| [Fable Promo](skills/fable-promo/SKILL.md) | 说“做一个 fable 宣传片风格的视频”即可调用：跨媒介轮廓匹配、逐步加速与留白收束，内容依据主题重新创作 |
| [Cursor-led UI Demo](skills/cursor-led-ui-demo/SKILL.md) | 用真实操作、可见响应和上下文回归展示产品怎么用 |
| [Synchronized Comparison](skills/synchronized-comparison/SKILL.md) | 以共同尺度展示实测或仿真差异，区分证据时间与分类图表的揭示顺序 |
| [Causal Scan Trace](skills/causal-scan-trace/SKILL.md) | 由同一处理状态驱动累积输出或多个派生视图，明确各自单位与坐标映射 |
| [Field Flow Overlay](skills/field-flow-overlay/SKILL.md) | 用明确的颜色标尺和方向表达空间数据 |
| [Semantic Atlas Camera](skills/semantic-atlas-camera/SKILL.md) | 在稳定的系统地图中聚焦、巡视并交代各部分关系 |
| [Reactive Icon Field](skills/reactive-icon-field/SKILL.md) | 真实事件的局部反馈、有限材质响应，以及共享状态驱动的辅助视图 |
| [Cinematic Point Cloud](skills/cinematic-point-cloud/SKILL.md) | 以稳定点身份组织产品几何，按需加入栅格材质与独立的可见性扫过 |
| [Spatial Interface Motion](skills/spatial-interface-motion/SKILL.md) | 展示具有实际含义的界面层级、空间与透视 |
| [Soft Type Reveals](skills/soft-type-reveals/SKILL.md) | 清晰的文字入场、局部语义替换，以及跨镜头保持稳定的句子 |
| [Palette-led Montage](skills/palette-led-montage/SKILL.md) | 用配色角色、取景关系和剪辑节奏组织有意义的素材 |
| [分层遮罩揭示](skills/layered-mask-reveal/SKILL.md) | 用稳定开孔或一致的覆盖层运动，逐步呈现有意义的隐藏内容 |
| [主体跟随标注](skills/subject-registered-overlays/SKILL.md) | 让特征标注与遮罩随主体运动，并正确处理遮挡和切镜 |
| [GitHub Video Embed](skills/github-video-embed/SKILL.md) | 将获准发布的视频嵌入 GitHub README 并验证播放 |

当前共 **15 个技能包：1 个主技能、13 个视觉技能、1 个发布技能**。视觉技能均包含原创中性矢量参考图；适合确定性计算的操作提供独立 JavaScript 辅助模块，剪辑与跟踪方法保留明确的操作和检查规则。分层遮罩揭示新增覆盖率与坐标计算辅助函数。每项也能单独使用。

| 操作演示 | 同步对比 | 因果过程 |
| --- | --- | --- |
| ![中性交互参考](skills/cursor-led-ui-demo/assets/templates/reference.svg) | ![中性同钟对比参考](skills/synchronized-comparison/assets/templates/reference.svg) | ![中性过程参考](skills/causal-scan-trace/assets/templates/reference.svg) |

| 空间场 | 语义地图 | 交互反馈 |
| --- | --- | --- |
| ![中性空间场参考](skills/field-flow-overlay/assets/templates/reference.svg) | ![中性地图参考](skills/semantic-atlas-camera/assets/templates/reference.svg) | ![中性反馈参考](skills/reactive-icon-field/assets/templates/reference.svg) |

## 安装与手动调用

克隆仓库，将技能复制到智能体的技能目录。完整保留每个技能的指令、参考资料、脚本、元数据和资源。

```bash
git clone https://github.com/LIghtJUNction/motion-skills.git
# Codex
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
cp -R motion-skills/skills/. "${CODEX_HOME:-$HOME/.codex}/skills/"
# Claude Code：目标目录改为 $HOME/.claude/skills。
```

**在 Codex 输入 `$motion-skills`，在 Claude Code 输入 `/motion-skills`，后面直接描述需求。** 主技能保持手动触发；调用之后，模型自行发现可用子技能、选择创意方向并完成组合。其他宿主可以明确要求“使用 motion-skills 技能”。将主技能和子技能放在同一技能根目录；缺少的子技能会明确提示。

最短的完整调用：

```text
$motion-skills 为当前项目制作一条 30 秒、16:9 的宣传视频。
先读取项目，理解它给目标用户解决什么问题。
自主设计创意方向，自动选择并组合合适的子技能，
渲染 MP4 并检查成片。
```

有界面录屏和测试数据时：

```text
$motion-skills 根据提供的界面录屏和成对性能记录制作宣传视频。
展示真实操作，用共同时间轴呈现测量结果。
根据这个产品决定叙事和转场，不复用上次的片头和分镜顺序。
```

查看可用技能：

```text
$motion-skills list
```

用户无需逐一指定子技能。已经明确表达方法时，也能直接调用 `$cursor-led-ui-demo`、`$semantic-atlas-camera` 等子技能。提供已有材料和证据即可；模型会为未指定的偏好采用说明过的合理默认值，遇到真正阻塞制作的材料缺口再询问。

### 自动选择与组合如何工作

主技能先确定观众需要理解的问题、产品的具体机制和可用证据，再比较不同创意方向并自主选定。每个镜头选择一个主要表达技能，按需要加入辅助技能。共享时间、坐标、镜头控制权、焦点身份和进出场状态，让技能衔接成完整作品。

仓库还提供零依赖的路由辅助脚本，用来检查声明的材料和实际安装的技能：

```bash
node skills/motion-skills/scripts/list-skills.mjs
node skills/motion-skills/scripts/route-skills.mjs /absolute/brief.json
```

输入格式见[需求与路由约定](skills/motion-skills/references/routing.md)，组合方式见[技能衔接规则](skills/motion-skills/references/composition.md)。创意判断由模型完成；脚本负责暴露缺少的条件，不生成虚构数据或固定分镜。

### 每个产品都有自己的设计

主技能会做“替换产品名检查”：如果换掉名字和标志后，所有镜头仍然适用于任何产品，就需要重新设计。叙事角度、视觉比喻、取景、节奏和转场都要有产品依据，并在有历史作品时检查重复。仅更换配色与标志，不能通过这个检查。

中性 SVG 用来说明运动关系，需要围绕实际产品重新构图。仓库原有的 36 秒宣传片保留为独立示例，拥有自己的场景代码和分镜。

## 制作 Fable 宣传片风格的视频

安装或更新技能集后，直接说 **“做一个 fable 宣传片风格的视频”**，也可以显式调用 **`$fable-promo`**。技能保留所要求的节奏和轮廓匹配方式，再根据当前产品重新设计主体、材质、叙事、文字和声音。禁止套固定分镜、套示例或替换名称后交付。

手动总入口 `$motion-skills` 也会识别这个风格，并按具体主题组合其他技能。参考[新的 20 秒项目宣传片与复现说明](docs/fable-film.md)。宿主若不支持自然语言隐式选择技能，可直接输入 `$fable-promo`。

## 每个产品都要重新设计

每次制作新视频，都必须打破惯用套路，让设计决定来自具体产品：

- 先明确产品为谁解决什么任务，用什么真实操作或证据表达价值。禁止编造功能、界面行为与性能数据。
- 动手制作前，比较叙事方式与主要视觉实质不同的方向，选择最能解释当前产品的一种。禁止固定创意菜单、固定镜头数量与固定开场顺序。
- 依据所选方向重新设计主体、关系、构图、节奏、转场与声音。保留明确的品牌要求，保持清晰、克制和可读性。
- 参考图与辅助代码只用于理解技术。禁止填入几个槽位、保留原构图，或重跑仓库演示后当作新片。只换产品名、logo、文案、颜色或随机种子，一律不通过。
- 执行换名检查：遮住品牌，换成不相关的产品，若主要镜头仍能原样成立，就必须重做叙事与画面。再与可访问的参考和近期作品比较，通过表达清晰度检查后才完整导出。

允许自行设计场景，也允许完全不用现有点云、面板和文字特效。随机变化、增加特效数量都不算完成创新要求。具体检查与返工规则见[制作流程](skills/motion-skills/references/workflow.md)。

### 渲染新场景

为新项目编写导出 `render(ctx, seconds, width, height)` 的模块，再明确指定场景与时长：

```bash
cd motion-skills
npm ci
npm run render -- --scene /absolute/product-scene.mjs --duration 30 --output dist/product.mp4
```

新场景可以调用选中的子技能模块，也能使用其他渲染器。指定自定义场景时必须提供 `--duration`，避免沿用示例片的时长。项目文案与成片放在技能包之外。需要发布时再调用 `$github-video-embed`，它可以直接处理已有视频。

## 创意多样性回归

SSMCP、ztty、LMM API 各有独立、可渲染的回归场景，三者统一使用**相同黑白灰配色与同一种字体**。新增检测对比叙事标注、实际构图、图形结构、镜头变换和相对节奏，与原有 `check:motion` 的几何及确定性测试并行。

[查看三款产品分镜预览](#三款产品预览)

| 产品 | 决定场景设计的机制 |
| --- | --- |
| SSMCP | 私有资源边界 → 显式授权 → 允许的路径 → 可检查的结果 |
| ztty | 输入 → 字符单元 → 输出行 → 滚动阅读 → 下一次输入 |
| LMM API | 请求 → 路由选择 → 不可用分支 → 选定路径 → 结果与用量回执 |

这些场景用于检测器回归，均为示意，不是实机录像或性能测试，也不能当作后续宣传片的固定分镜。[三份产品输入](tests/creativity/briefs)只规定产品事实与沟通目标，不预设上述镜头方案。

```bash
npm run test:creativity
npm run check:creativity

# 检查重新创作的三份候选，再提交对应的完整视觉评审。
node tools/check-creativity.mjs --candidates /absolute/candidates --output dist/creativity
node tools/check-creativity.mjs --candidates /absolute/candidates --review /absolute/review.json
```

打开 `dist/creativity/report.html`，可以同步播放、拖动时间轴并切换去色去字形的中性视图。`report.json` 保存三组两两比较，SVG 接触表用于检查构图。[独立 CI](.github/workflows/creativity.yml)会保存这些评审材料。

**基准场景的结构距离**，0 表示相同，数值越大表示差异越大：

| 产品对 | 叙事¹ | 构图 | 视觉语言 | 镜头 | 节奏 | 结构检查 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| SSMCP / ztty | 0.600 | 0.445 | 0.386 | 0.013 | 0.574 | 通过 |
| SSMCP / LMM API | 0.667 | 0.458 | 0.347 | 0.020 | 0.505 | 通过 |
| ztty / LMM API | 0.500 | 0.518 | 0.367 | 0.014 | 0.482 | 通过 |

¹ 叙事距离比较声明的镜头功能，不计入自动通过票数。每个产品对必须在**四个实测维度中至少三项**达到实质差异门槛，并包含构图或图形结构。三份场景有意保留较稳定的镜头，所以镜头距离很低。即使重排顺序，只要相似镜头覆盖双方至少 65% 的时长，也会失败。反例覆盖换色、换字体、改文案或名称、整体变速、轻微抖动、只换片头，以及装饰噪声叠加叙事标签改名。

[视觉评分标准与测量规则](docs/creative-diversity.md)另设五维 0–4 分：每对总分至少 15/20，叙事至少 3 分，另外至少两维达到 3 分，每项必须写双方时间戳及理由。产品准确性、可读性和产品针对性各自验收。[评审表](tests/creativity/review-template.json)初始未评分；缺少评审会明确保留 **pending**，不会自动算作创意验收通过。已完成的评分绑定候选源码、渲染器、检测规则和技能内容，修改后需要重新评审。

固定场景负责检测器回归。修改主技能的创意行为时，需要从相同产品输入重新创作三份候选，重新运行检测并完成视觉评审。机器距离用于发现结构复用，完整评审负责判断差异是否让产品表达更清楚。

## 渲染首版演示片

需要 Node.js 20 或更新版本、可以从 `PATH` 调用的 FFmpeg，以及 DejaVu Sans 或自行提供的 TTF/OTF 字体。渲染器只使用一个固定版本的 Node 依赖：`@napi-rs/canvas`。

Debian / Ubuntu 安装 `ffmpeg` 和 `fonts-dejavu-core`；Arch Linux 安装 `ffmpeg` 和 `ttf-dejavu`。字体文件保留在仓库之外。

```bash
cd motion-skills
npm ci
npm run validate
npm run check:motion
node tools/soundtrack.mjs dist/soundtrack.wav
npm run render -- --audio dist/soundtrack.wav --output dist/motion-skills-promo.mp4
```

默认输出为 1920 × 1080、60 fps、36 秒。发布版宣传片使用 `tools/soundtrack.mjs` 生成的原创合成配乐；省略 `--audio` 时导出无声视频。动画状态由时间直接计算，因此指定时间的静帧与视频对应帧使用相同构图。

```bash
# 渲染轻量预览。
npm run render -- --width 960 --height 540 --fps 30 --output dist/preview.mp4

# 导出第 12 秒的静帧。
npm run render -- --poster 12 --output dist/poster.png

# 添加自行准备的音轨。
npm run render -- --audio path/to/audio.wav --output dist/film-with-audio.mp4

# 提供 TTF 或 OTF 字体，注册到渲染器使用的字体别名。
npm run render -- --font path/to/font.ttf --output dist/custom-font.mp4

# 打开本地预览。
npm run preview

# 重新生成可编辑的 SVG 参考模板。
npm run templates
```

本地预览地址为 `http://127.0.0.1:4173`。原生渲染和动效检查也支持通过 `FONT_PATH` 选择字体。宣传片的项目名称与文案放在演示实现中，镜头安排见 [promo/storyboard.json](promo/storyboard.json)。

## 持续处理参考视频

可通过异步执行器把新参考视频转为新技能，或补充已有技能的具体方法。[参考摄取流水线](docs/reference-pipeline.md)提供可续跑队列、内容去重、运行租约、提取记录和远程保存回执。用户授权删除后，只有已经保存验证、且内容哈希仍相同的原视频才能进入删除步骤。

对于 Android 设备，[轻量取帧工具](tools/android/README.md)直接调用系统媒体解码器，输出元数据和低分辨率预览，减少原片传输。原始媒体与私有分析保留在 Git 之外。队列负责可靠记账，由已配置的 AI 执行器实际分析、提取和保存技能；它不会隐式启动模型服务。

## 仓库结构

```text
skills/             独立技能包
catalog.json        机器可读的技能目录
studio/             项目宣传片实现
promo/              宣传片分镜与时间安排
tools/              渲染、预览与验证命令
docs/               制作与扩展说明
```

每个技能包含简明指令、专项说明、智能体元数据和中性 SVG 模板。适合用代码复用的操作另附独立辅助模块。新增技能时，在 `skills/` 下增加同级目录并登记到 `catalog.json`，运行 `npm run catalog:sync` 同步总入口索引，再运行 `npm run validate`。已有技能继续独立使用。

## 制作原则

- 先让构图清晰，再加入运动。
- 时间使用秒，几何使用可缩放坐标。
- 连续变形保持元素身份与运动方向。
- 每次主要运动都要有明确落点和可阅读的停留。
- Git 保存可编辑模板与代码；渲染媒体通过 Release 分发。

制作细节见[生产说明](docs/production.md)，首次发布内容见[版本说明](docs/release-v0.1.0.md)，技能扩展规范见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

代码、技能说明与原创矢量模板使用 [MIT License](LICENSE)。渲染时自行引入的字体、音频遵循各自许可证。
