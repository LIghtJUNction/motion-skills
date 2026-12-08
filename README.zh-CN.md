# Motion Skills

可复用的视频视觉风格与动效技能。每个技能包含独立的视觉规则、时间参数和中性模板参考图，可以应用到新的内容与项目。

[English](README.md) · [观看 / 下载宣传片](https://github.com/LIghtJUNction/motion-skills/releases/latest) · [添加技能](CONTRIBUTING.md)

https://github.com/user-attachments/assets/49b422c0-364d-483e-9b22-e76a08ba23ab

[下载高清 MP4 原片](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.1.0/motion-skills-promo.mp4)

**36 秒 · 1080p · 60fps。** 宣传片直接使用仓库中的动效模块制作，可以修改[分镜](promo/storyboard.json)、查看场景代码并自行渲染。

## 技能目录

| 技能 | 控制的内容 |
| --- | --- |
| [Motion Skills](skills/motion-skills/SKILL.md) | 手动总入口：按需求选择、组合、调度与验收技能 |
| [Cinematic Point Cloud](skills/cinematic-point-cloud/SKILL.md) | 连续点云变形、稀疏网格、克制的明暗关系与深灰舞台 |
| [Spatial Interface Motion](skills/spatial-interface-motion/SKILL.md) | 弧形卡片阵列、分层面板、透视与镜头连续性 |
| [Soft Type Reveals](skills/soft-type-reveals/SKILL.md) | 文字由虚到实、小幅位移、逐行错峰与阅读时间 |
| [GitHub Video Embed](skills/github-video-embed/SKILL.md) | 通过 GitHub 附件原生播放视频，更新 README 并验证，不引入 Git LFS |

每个技能都能独立使用，也能组合。技能描述不依赖特定渲染器；仓库附带的宣传片渲染器展示了一种具体实现。

| 点云构图模板 | 空间面板模板 | 文字时序模板 |
| --- | --- | --- |
| ![中性点云构图](skills/cinematic-point-cloud/assets/templates/reference.svg) | ![中性分层面板](skills/spatial-interface-motion/assets/templates/layers.svg) | ![中性文字时序](skills/soft-type-reveals/assets/templates/timing.svg) |

## 使用技能

克隆仓库后，将 `skills/` 中需要的技能目录复制到所用智能体的技能目录，完整保留其中的 `SKILL.md`、`references/`、`scripts/`、`agents/` 和 `assets/`。视觉技能附带独立的 Canvas2D 模块；总入口和发布技能提供各自的工作流程与辅助脚本。

```bash
git clone https://github.com/LIghtJUNction/motion-skills.git
```

**推荐手动调用总入口 `$motion-skills`（Claude Code: `/motion-skills`）。** 总入口不会自动触发，根据需求读取技能目录，只加载所需子技能。请将总入口与所需子技能安装到同一个技能根目录；仅安装总入口可以查看目录，不能执行尚未安装的子技能。

```bash
# Codex：安装整套技能，保留现有目录结构。
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
cp -R motion-skills/skills/. "${CODEX_HOME:-$HOME/.codex}/skills/"
# Claude Code：使用 $HOME/.claude/skills 作为目标目录。
```

调用时提供内容、时长、画面比例和交付格式。也可以直接调用 `$cinematic-point-cloud`、`$spatial-interface-motion` 或 `$soft-type-reveals`。对已完成的视频，显式调用 `$github-video-embed` 可发布到指定 GitHub README；无需重新渲染，不自动公开文件或强制推送。

技能中的参数是可调整的制作建议。替换文案与几何形态时，保留所选风格的层级、运动关系和明暗结构。

## 渲染项目宣传片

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

## 仓库结构

```text
skills/             独立技能包
catalog.json        机器可读的技能目录
studio/             项目宣传片实现
promo/              宣传片分镜与时间安排
tools/              渲染、预览与验证命令
docs/               制作与扩展说明
```

每个技能包含简明指令、专项说明、智能体元数据和中性 SVG 模板；视觉技能提供可复用绘制模块。新增技能时，在 `skills/` 下增加同级目录并登记到 `catalog.json`，运行 `npm run catalog:sync` 同步总入口索引，再运行 `npm run validate`。已有技能继续独立使用。

## 制作原则

- 先让构图清晰，再加入运动。
- 时间使用秒，几何使用可缩放坐标。
- 连续变形保持元素身份与运动方向。
- 每次主要运动都要有明确落点和可阅读的停留。
- Git 保存可编辑模板与代码；渲染媒体通过 Release 分发。

制作细节见[生产说明](docs/production.md)，首次发布内容见[版本说明](docs/release-v0.1.0.md)，技能扩展规范见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

代码、技能说明与原创矢量模板使用 [MIT License](LICENSE)。渲染时自行引入的字体、音频遵循各自许可证。
