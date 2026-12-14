# 从分镜到交付：轻量工具与证据链

核验日期：2026-12-11。范围是原创项目的可复现生产；公开案例仅学习方法，不下载其素材。默认不安装依赖、不联网处理素材、不合成声音。这个补充不改变主入口或现有计划格式。

## 先复用仓库入口

`references/production-plan.md` 已有共享事件钟、秒/帧和阅读保持；`scripts/production-plan.mjs` 编译计划；`scripts/inspect-delivery.mjs` 已用 FFprobe 校验编码流并用 FFmpeg 提取关键帧；`references/temporal-review.md` 与 `scripts/measure-motion.mjs` 已检查帧间变化。声音字幕应复用 `motion-sound-design/scripts/narration-captions.py`。不要给同一事实维护第二份时间表。本目录只补资产清单与交付前 SRT 检查。

所有命令从 `skills/motion-skills` 运行。项目媒体、字幕和预检输出留在 Git 外的授权云端项目目录。不要把真实资产清单、路径、哈希、源片字幕或检查报告提交到仓库。

## 三个值得学习的官方工作流案例

1. **OTIO 的源时钟与轨道时钟分离。** [Time Ranges](https://opentimelineio.readthedocs.io/en/latest/tutorials/time-ranges.html) 明确区分素材可用范围、裁剪范围与父轨道位置。适合有剪裁/变速/交叉淡化的 animatic；一段自绘连续镜头不必引入它。操作时保留 `source_in_frames`、`duration_frames`、`timeline_in_frames` 和明确的有理数 fps，区间一律 `[in, out)`；例如原创纸环素材从第 12 帧取 48 帧，24fps，放在轨道第 72 帧，源区间是 `[12,60)`、轨道区间是 `[72,120)`，不是 12 秒后入场。验收：首尾差均为 48 帧，轨道占 2 秒，切换 fps 不改变素材选择语义。仅用仓库计划即可手工复现；需要往返 NLE 才启用 OTIO，不手写其内部 JSON，[官方格式文档](https://opentimelineio.readthedocs.io/en/latest/tutorials/otio-file-format-specification.html)建议使用库。

2. **Kdenlive 字幕作为独立轨。** [中文官方字幕手册](https://docs.kdenlive.org/zh_TW/effects_and_filters/subtitles.html)支持字幕导入/导出与时间线编辑。适合已经确定台词的原创短片；纯感官片默认用[艺术题字](../kinetic-lyrics.md#art-captions)呼应一次动作，其余段落留白。原创小例：一个纸环从展开到闭合，2 秒中仅在 0.100–1.900 秒显示“纸环合拢”；先导入下方 SRT，在实际输出尺寸观看，避免字幕遮挡接合点；若 1.8 秒不够读，简化文字或延长镜头。验收：UTF-8 往返文本一致、首尾在片内、不重叠、实际可读。多人同时说话的重叠字幕不适用本目录的严格单轨预检，改用 NLE 与人工检查，不能删掉必要对白来让检查通过。

3. **FFprobe 机器可读预检与 FFmpeg 画面检查分层。** [官方 ffprobe 文档](https://ffmpeg.org/ffprobe.html)支持 JSON 和定向 `show_entries`。适合批量交付；数值过关不能证明美术、音画对齐或真正恒定帧率。原创小例：声明 24fps、2 秒的纸环 animatic，应有 48 帧；使用现有 `inspect-delivery.mjs --probe-only` 先检查计划，再去掉该选项抽帧。故意把计划宽度改错应失败；恢复后应通过技术检查，视觉/播放/听审仍为未审。验收分别记录技术状态、完整播放、接合点连续性和听审，不能用容器时长替代轨道时长。需要完整解码的交付，可在项目目录运行 `ffmpeg -v error -nostdin -i /absolute/project/final.mp4 -map 0:v:0 -an -f null -`；这是可选本地解码检查，不写媒体，失败需阻断交付。

## 保留三个可选工具

| 工具 | 何时值得启用 | 默认与失败回退 | 许可证/供应链核验 |
| --- | --- | --- | --- |
| FFmpeg / FFprobe | 成片流检查、解码与抽帧；现有 inspector 已接入 | 无工具时只做清单检查，编码/解码 QA 保持 pending，不伪报通过 | [官方许可](https://ffmpeg.org/legal.html)：通常 LGPL-2.1-or-later，启用 GPL 部件则 GPL；记录本机 `ffmpeg -version`、`ffmpeg -buildconf`，不随仓库打包二进制 |
| OpenTimelineIO | 跨编辑器交换剪辑关系 | 默认仓库计划 JSON；适配器缺失或丢失效果时导出剪辑表并人工核对，不自动平铺丢弃效果 | [官方代码许可证](https://github.com/AcademySoftwareFoundation/OpenTimelineIO/blob/main/LICENSE.txt)：Apache-2.0；按项目锁定版本和适配器，安装前核对来源/哈希，不执行一键安装脚本 |
| Kdenlive | 人工 animatic 与字幕时间线复审 | 不要求 GUI；不可用时文本计划+SRT 检查，实际播放审查保持 pending | [官方 COPYING](https://github.com/KDE/kdenlive/blob/master/COPYING)：GPL v3 文本；使用已审计发行来源，插件和素材另审，软件许可不授予素材权利 |

## 只读 CLI：资产与 SRT 预检

Python 3 标准库，无第三方依赖。它只读文件、stdout 输出 JSON，不下载、不运行媒体、不创建文件，不跟随逃逸到项目目录外的路径或 symlink。退出码：`0` 检查通过，`1` 内容检查失败，`2` 参数/JSON/输入不可读或格式错误。`rights` 与 `evidence` 仅检查声明是否齐全，**不认证授权真实性**。同一解析路径重复、文件缺失、未知权利、可选 SHA256 不匹配、严格 SRT 编号/时间错误会阻断。SRT 按毫秒；不接受 ASS、VTT、定位扩展或重叠对白，也不解析 SMPTE drop-frame。特别大的字幕请先分段，工具会把字幕读入内存。

原创可复现例：在 Git 外新建项目目录，写 `captions.srt`：

```srt
1
00:00:00,100 --> 00:00:01,900
纸环合拢
```

同目录写 `manifest.json`：

```json
{"duration_seconds":2,"assets":[{"path":"captions.srt","role":"captions","rights":"original","evidence":"本项目原创文字，作者已确认。"}]}
```

```sh
python3 -B references/production-tools/preflight.py /absolute/project/manifest.json
python3 -B -m unittest discover -s references/production-tools -p 'test_*.py'
```

验收：第一条返回 0、`assets_checked: 1`；把字幕结尾改为 `00:00:02,100` 返回 1；把 `duration_seconds` 改为 `true` 返回 2。测试还覆盖缺失文件、逃逸路径、symlink、未知权利、哈希不一致和输入不被改写。失败回退是修正声明或人工核实，不能跳过失败后称已完成交付。

清单通过后复用成片入口：

```sh
node scripts/inspect-delivery.mjs --video /absolute/project/final.mp4 --plan /absolute/project/plan.json --out /absolute/project/inspection --probe-only
```

删除 `--probe-only` 并使用全新输出目录才会抽帧；完整播放、字幕遮挡、听审、艺术判断与授权审核仍需要实际证据。以上方法参数和文字均为独立原创，不携带商业样片资产或镜头组合。
