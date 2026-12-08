```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

安装或重新运行此命令更新**唯一的全局主技能**。按提示选择你的智能体；主技能在内部按需路由、组合技法，无需全量安装子技能。

# Motion Skills

根据具体产品、使用场景与目标受众创作视频的动效技能库。复用技术原理，每次重新设计叙事、主体、构图与节奏。**必须打破定式，禁止千篇一律，禁止直接套用模板或仅做换皮。**

[English](README.md) · [观看 / 下载宣传片](https://github.com/LIghtJUNction/motion-skills/releases/latest) · [添加技能](CONTRIBUTING.md)

https://github.com/user-attachments/assets/e4fe2b5b-26d7-4407-b4eb-aa8d132c8a95

[下载高清 MP4 原片](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.4.0/motion-skills.mp4)

**24 秒 · 1080p · 50fps · 原创立体声配乐。** *One intent. Open possibilities.* 从一个入口出发，跟随带有身份的光点穿过三条立体技法路径，再编织汇合为新的对象。摄影机跟随、拉远与环绕，人的选择完成最后一次转变。查看[分镜说明](promo/promo-storyboard.json)、[场景源码](studio/promo-film.mjs)和[复现指南](docs/promo-film.md)。

[首版 36 秒演示片](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.1.0/motion-skills-promo.mp4)继续提供下载。

## 风格预览

新增 [16 种风格及完整 SVG 图谱](docs/style-atlas.md)。每项拥有独立制作规则、输入条件与组合约定，均随唯一主技能内置，按需读取。

| [折纸结构](skills/paper-fold-engineering/SKILL.md) | [水墨字形](skills/ink-fluid-type/SKILL.md) | [复古电视广告](skills/retro-broadcast-design/SKILL.md) | [像素世界](skills/pixel-world-cinema/SKILL.md) |
| --- | --- | --- | --- |
| [![折纸结构](skills/paper-fold-engineering/assets/templates/reference.svg)](skills/paper-fold-engineering/assets/templates/reference.svg) | [![水墨字形](skills/ink-fluid-type/assets/templates/reference.svg)](skills/ink-fluid-type/assets/templates/reference.svg) | [![复古电视广告](skills/retro-broadcast-design/assets/templates/reference.svg)](skills/retro-broadcast-design/assets/templates/reference.svg) | [![像素世界](skills/pixel-world-cinema/assets/templates/reference.svg)](skills/pixel-world-cinema/assets/templates/reference.svg) |

六张原创矢量研究图，分别展示形态、空间、节奏与焦点的不同组织方法。点击图片可查看完整、可编辑的 SVG。这些是静态构图，制作视频时需要根据主题重新安排画面关系与时间。

| [点云形态](skills/cinematic-point-cloud/SKILL.md) | [空间层级](skills/spatial-interface-motion/SKILL.md) | [文字节奏](skills/soft-type-reveals/SKILL.md) |
| --- | --- | --- |
| [![点云形态研究](docs/styles/point-cloud.svg)](docs/styles/point-cloud.svg) | [![空间层级研究](docs/styles/spatial-layers.svg)](docs/styles/spatial-layers.svg) | [![文字节奏研究](docs/styles/type-rhythm.svg)](docs/styles/type-rhythm.svg) |

| [流场线条](skills/field-flow-overlay/SKILL.md) | [地图聚焦](skills/semantic-atlas-camera/SKILL.md) | [配色构成](skills/palette-led-montage/SKILL.md) |
| --- | --- | --- |
| [![流场线条研究](docs/styles/flow-field.svg)](docs/styles/flow-field.svg) | [![地图聚焦研究](docs/styles/orbital-map.svg)](docs/styles/orbital-map.svg) | [![配色构成研究](docs/styles/palette-composition.svg)](docs/styles/palette-composition.svg) |

## 技能目录

当前共 **33 个技能包：1 个主技能、30 个视觉技能、1 个发布技能、1 个创作技能**。

| 技能 | 解决的表达问题 |
| --- | --- |
| [Motion Skills](skills/motion-skills/SKILL.md) | 唯一全局入口；根据产品自动选择、组合和验收内置技法 |
| [Create Motion Skill](skills/create-motion-skill/SKILL.md) | 探索新机制、制作原型和预览，交给人类审核，批准后再入库 |
| [Fable Promo](skills/fable-promo/SKILL.md) | 通过主路由请求此风格：跨媒介轮廓匹配、逐步加速与留白收束，内容依据主题重新创作 |
| [Cursor-led UI Demo](skills/cursor-led-ui-demo/SKILL.md) | 用真实操作、可见响应和上下文回归展示产品怎么用 |
| [Synchronized Comparison](skills/synchronized-comparison/SKILL.md) | 以共同尺度展示实测或仿真差异，区分证据时间与分类图表的揭示顺序 |
| [Causal Scan Trace](skills/causal-scan-trace/SKILL.md) | 由同一处理状态驱动累积输出或多个派生视图，明确各自单位与坐标映射 |
| [Field Flow Overlay](skills/field-flow-overlay/SKILL.md) | 用校准的颜色、表面几何和有依据的方向表达空间量 |
| [Semantic Atlas Camera](skills/semantic-atlas-camera/SKILL.md) | 在局部与整体视野间保留空间关系、构建状态和对象身份 |
| [Reactive Icon Field](skills/reactive-icon-field/SKILL.md) | 真实事件的局部、边界与材质反馈，区分活动提示和实测进度 |
| [Cinematic Point Cloud](skills/cinematic-point-cloud/SKILL.md) | 稳定几何与静止坐标变形，按需组合栅格材质和独立可见性 |
| [Spatial Interface Motion](skills/spatial-interface-motion/SKILL.md) | 用共享坐标组织单元、层级和空间显示面，让内容、反射与环境响应共用时间 |
| [Soft Type Reveals](skills/soft-type-reveals/SKILL.md) | 清晰的文字入场、局部语义替换，以及跨镜头保持稳定的句子 |
| [Palette-led Montage](skills/palette-led-montage/SKILL.md) | 把窗口遮罩、内部取景和剪辑分开组织，保持素材关系清晰 |
| [分层遮罩揭示](skills/layered-mask-reveal/SKILL.md) | 用稳定开孔或一致的覆盖层运动，逐步呈现有意义的隐藏内容 |
| [主体跟随标注](skills/subject-registered-overlays/SKILL.md) | 让特征标注与遮罩随主体运动，并正确处理遮挡和切镜 |
| [图底反相](skills/figure-ground-inversion/SKILL.md) | 通过互补遮罩，让有意义的轮廓在双明暗区域中保持可辨识 |
| [折纸结构](skills/paper-fold-engineering/SKILL.md) | 用面、折痕与连接关系表达结构展开。 |
| [黏土定格](skills/clay-stop-motion/SKILL.md) | 用停格姿态、替换形体和接触关系表达变化。 |
| [纤维微观世界](skills/fiber-macro-worlds/SKILL.md) | 以线圈、缝线和一致的纤维尺度组织形体。 |
| [透光布料](skills/fabric-light-sculpture/SKILL.md) | 用固定点、褶皱与透射光表现布料。 |
| [水墨字形](skills/ink-fluid-type/SKILL.md) | 让墨流汇聚到原创轮廓并稳定可读。 |
| [粉笔手绘](skills/chalk-drawn-motion/SKILL.md) | 让粉笔颗粒随关节姿态和绘制进度运动。 |
| [工程手稿](skills/archival-schematic/SKILL.md) | 让原创工程线稿、关节状态和标注一致。 |
| [复古电视广告](skills/retro-broadcast-design/SKILL.md) | 以清楚的图形表达组织克制的模拟电视质感。 |
| [微缩景观](skills/miniature-diorama/SKILL.md) | 用微缩空间与局部事件解释有含义的关系。 |
| [弹性角色表演](skills/elastic-character-performance/SKILL.md) | 以角色意图、接触约束和弹性形变表达响应。 |
| [机械装配编排](skills/mechanical-assembly-choreography/SKILL.md) | 按部件依赖与间隙展示连接界面。 |
| [连续地形穿行](skills/continuous-terrain-flight/SKILL.md) | 用连续空间和镜头路线表达距离与尺度。 |
| [笔触场景](skills/painterly-scene-motion/SKILL.md) | 让色块与笔触附着于运动中的立体表面。 |
| [像素世界](skills/pixel-world-cinema/SKILL.md) | 以栅格、剪影、离散姿态和分层纵深组织场景。 |
| [科学微距](skills/scientific-macro-cinema/SKILL.md) | 以稳定焦点、明确尺度与证据边界解释微小结构。 |
| [抽象场雕塑](skills/abstract-field-sculpture/SKILL.md) | 让连续表面或轮廓承担有意义的形态变化。 |
| [GitHub Video Embed](skills/github-video-embed/SKILL.md) | 将获准发布的视频嵌入 GitHub README 并验证播放 |

仓库包含 **33 个源技能包：1 个主路由、30 个视觉技法、1 个发布流程、1 个技能创作流程**。默认只安装 `motion-skills`；其余 **32 个方法**随主技能作为内部资源提供，不会注册为一组全局入口。源码包仍可按明确需求单独安装。每个方法保留自己的指令、参考资料和必要脚本。

## 安装、更新与调用

使用页面最上方的命令即可下载安装主路由。需要 Node.js 22.20 或更新版本。`--skill motion-skills` 指定唯一安装项，`--global` 让它跨项目可用；交互提示用于选择智能体。[Skills CLI 安装选项](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)说明了这些参数。

已经安装后，只更新这个主技能：

```bash
npx skills update motion-skills --global
```

也可以重新运行顶部的 `add` 命令。若只使用 Codex，可指定目标，仍只安装主技能：

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global --agent codex
```

**在 Codex 输入 `$motion-skills`，在 Claude Code 输入 `/motion-skills`，后面直接描述需求。** 主入口保持手动触发，随后自动选取概念、读取所需的内置技法并组合。内部资源可离线读取，不要求给每个子技能另建全局目录。若此前手动装过多个子技能，先确认其来源，再用 `npx skills remove <明确的技能名> --global` 卸载重复入口。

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

用户无需逐一指定子技能。已有明确的表达方法时，直接告诉主路由“使用操作演示”或“使用语义地图镜头”。单独安装过子技能的用户仍可显式调用它们。提供已有材料和证据即可；模型会为未指定的偏好采用说明过的合理默认值，遇到真正阻塞制作的材料缺口再询问。

### 自动选择与组合如何工作

主技能先确定观众需要理解的问题、产品的具体机制和可用证据，再比较不同创意方向并自主选定。每个镜头选择一个主要表达技能，按需要加入辅助技能。共享时间、坐标、镜头控制权、焦点身份和进出场状态，让技能衔接成完整作品。

主技能提供零依赖的路由辅助脚本，用来检查声明的材料以及可用的内部资源或单独安装包。在仓库根目录运行：

```bash
node skills/motion-skills/scripts/list-skills.mjs
node skills/motion-skills/scripts/route-skills.mjs /absolute/brief.json
```

输入格式见[需求与路由约定](skills/motion-skills/references/routing.md)，组合方式见[技能衔接规则](skills/motion-skills/references/composition.md)。创意判断由模型完成；脚本负责暴露缺少的条件，不生成虚构数据或固定分镜。

### 从镜头时间到成片检查，共用一份计划

主技能新增可执行的[制作计划](skills/motion-skills/references/production-plan.md)：画面和音效共享语义事件，文字单独记录完全清晰后的连续阅读时间，最后核对真实视频的输出规格。[视觉设计指南](skills/motion-skills/references/art-direction.md)把视觉关系、随主题改变的设计决定与实际渲染证据连起来。

```bash
# 检查项目自己的时间安排、阅读停留与音效事件引用。
npm run plan:check -- /absolute/project/plan.json

# 使用计划中的尺寸、帧率和时长渲染原创场景。
npm run render -- --scene /absolute/project/scene.mjs \
  --plan /absolute/project/plan.json --output dist/project.mp4

# 检查实际视频流，并按关键时刻提取带时间标注的画面。
npm run inspect:delivery -- --video dist/project.mp4 \
  --plan /absolute/project/plan.json --out dist/inspection
```

以上 npm 命令在完整仓库中运行；`npm run render` 使用仓库的渲染引擎。单独安装主技能时，自带计划编译器 `scripts/production-plan.mjs` 和成片检查器 `scripts/inspect-delivery.mjs`，可通过 Node 直接运行，渲染则使用项目自己的引擎。媒体检查使用 FFmpeg 和 FFprobe，没有新增 npm 依赖。报告分别记录技术检查、视觉审阅、完整播放和音画对齐，尚未执行的审阅保持待检查。镜头数量、相机运动、配乐结构与风格均由具体作品决定。

本轮吸收 Lemo-Opuscar 与 iart.ai Motion Skills 的制作方法，具体来源版本、实现映射和复用边界见[研究整合记录](docs/research-integration.md)。

### 每个产品都有自己的设计

主技能会做“替换产品名检查”：如果换掉名字和标志后，所有镜头仍然适用于任何产品，就需要重新设计。叙事角度、视觉比喻、取景、节奏和转场都要有产品依据，并在有历史作品时检查重复。仅更换配色与标志，不能通过这个检查。

中性 SVG 用来说明运动关系，需要围绕实际产品重新构图。仓库原有的 36 秒宣传片保留为独立示例，拥有自己的场景代码和分镜。

## 制作 Fable 宣传片风格的视频

调用 **`$motion-skills 做一个 fable 宣传片风格的视频`**。主路由读取内置的 `fable-promo` 方法，保留所要求的节奏和轮廓匹配方式，再根据当前产品重新设计主体、材质、叙事、文字和声音。禁止套固定分镜、套示例或替换名称后交付。作品文件统一使用产品名称，例如 `motion-skills.mp4`，不附加风格后缀。

参考[24 秒项目宣传片与复现说明](docs/promo-film.md)。仅在明确需要独立入口时，再单独安装并调用 `$fable-promo`。

## 创作新的 Motion Skill

```text
$motion-skills 为这个尚未被现有技能覆盖的表达需求创建一个新 motion skill：……
先探索不同机制，做出可运行原型和可播放预览，整理给人类审核。
```

主路由会调用内置的 [Create Motion Skill](skills/create-motion-skill/SKILL.md)。流程先比较至少三个实质不同的概念，再制作两个不同用途的原型和审核材料。仅换颜色、字体、名称或镜头顺序不算新技能。

审核材料包含新能力与现有方法的区别、源码、预览、验证结果和拟提交补丁。人类审核通过并明确授权提交推送后，才注册进目录和仓库；自动测试或模型自评不会代替人的决定。任何修改都会使旧审核失效。详见[创作与审核指南](docs/creating-motion-skills.md)。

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

新场景可以调用选中的子技能模块，也能使用其他渲染器。指定自定义场景时必须提供 `--duration`，避免沿用示例片的时长。项目文案与成片放在技能包之外。需要发布时通过 `$motion-skills` 提出请求，由主路由读取内置 `github-video-embed` 流程处理已有视频；单独安装过该技能的用户也可直接调用 `$github-video-embed`。

## 创意多样性回归

回归测试使用三套原创几何运动研究：形态组装、等高线流动、分层聚焦。检测可见结构、构图、镜头运动和相对节奏；颜色、字体、文案与整体变速不会被计为结构差异。

```bash
npm run test:creativity
npm run check:creativity
```

打开 `dist/creativity/report.html` 可同步播放并切换中性几何视图，`report.json` 保存每对候选的实际测量结果；[创意回归工作流](.github/workflows/creativity.yml)保留生成的检查材料。固定输入用于检查比较代码。验收新创作的视频时，还需要它自己的需求说明、完整播放和有记录的视觉评审。

[测量方法与视觉评分标准](docs/creative-diversity.md)说明自动检查、人类评审及各自边界。[评审表](tests/creativity/review-template.json)初始为空；完成后的评审绑定实际检查的源码。原有 `check:motion` 几何与确定性检查继续参与验证。

## 渲染当前宣传片

在仓库根目录运行以下命令。需要 Python 3、Node.js、FFmpeg 和 DejaVu Sans；素材由本地源码生成，不依赖预渲染图片。

```bash
npm ci
npm run render:promo
npm run preview
```

输出为 `dist/motion-skills.mp4`。打开 `http://127.0.0.1:4173` 播放当前 24 秒成片，包含原生进度、音量和下载控件；首次渲染前会提示生成文件。完整制作说明见[复现指南](docs/promo-film.md)。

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

# 启动预览服务；本首版演示位于 /studio/index.html。
npm run preview

# 重新生成可编辑的 SVG 参考模板。
npm run templates
```

首版交互预览地址为 `http://127.0.0.1:4173/studio/index.html`；根地址播放当前 MP4。原生渲染和动效检查也支持通过 `FONT_PATH` 选择字体。宣传片的项目名称与文案放在演示实现中，镜头安排见 [promo/storyboard.json](promo/storyboard.json)。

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

每个技能包含简明指令、专项说明、智能体元数据和中性 SVG 模板。适合用代码复用的操作另附独立辅助模块。新技能通过人类审核后，在 `skills/` 下增加同级目录并登记到 `catalog.json`，运行 `npm run catalog:sync` 同步索引和内置资源，再运行 `npm run bundle:check` 与 `npm run validate`。已有技能继续独立使用。

## 制作原则

- 先让构图清晰，再加入运动。
- 时间使用秒，几何使用可缩放坐标。
- 连续变形保持元素身份与运动方向。
- 每次主要运动都要有明确落点和可阅读的停留。
- Git 保存可编辑模板与代码；渲染媒体通过 Release 分发。

制作细节见[生产说明](docs/production.md)，首次发布内容见[版本说明](docs/release-v0.1.0.md)，技能扩展规范见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

代码、技能说明与原创矢量模板使用 [MIT License](LICENSE)。渲染时自行引入的字体、音频遵循各自许可证。
