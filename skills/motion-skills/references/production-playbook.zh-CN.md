# 制作手册：案例、音效、合成、配音与交付

[English](production-playbook.md)。在明确观众、沟通目标和美术方向之后，按当前问题选读。以下是既有能力的扩展，不增加全局技能，不规定默认镜头组合，不强制安装工具。

| 当前问题 | 先做的决定 | 详细方法 |
| --- | --- | --- |
| 微电影看不懂、结尾仓促 | 先剪出选择和回应，用 `story_beats` 记录结果最早看清的时刻。在抽帧页先看画面，再展开导演备注，最后按正常速度回看片尾 | [微电影与收尾](short-film.md) |
| 字幕重叠 | 用最终排版的坐标检查同帧可读区域。分别开关播放器外挂字幕，确认没有与压制字幕重复显示 | [字幕区域和时间](production-plan.md#measure-the-readable-state) |
| 手机外放丢声 | 查看 `mono_fold_down.windows`，定位左右声道相加后声音抵消的时段，再分别听人声、音乐和音效 | [音频检查](../resources/techniques/motion-sound-design/references/audio-plan.md) |
| 动作不够可信、声音过密 | 确定接触、确认与余韵的主次，把攻击锚点接到共享事件；比较撤掉声音的版本 | [动作音效实验](../resources/techniques/motion-sound-design/references/action-sound-lab.zh-CN.md) |
| 遮挡、粒子与反光争夺主体 | 主体与遮罩同坐标，固定前后层次与接剪锚点；先让无粒子版成立 | [场景驱动合成](vfx-compositing/production.md) |
| 中文旁白机械、慢、像朗读 | 给说话一个真实理由，同句连贯 A/B，先听再选，再按实测重音锁定画面与字幕 | [中文自然配音](../resources/techniques/motion-sound-design/references/natural-mandarin-direction.md) |
| 素材、字幕或导出时间不确定 | 分开素材时钟和轨道时钟，核对资产声明和单轨 SRT，再检查编码成片 | [轻量生产工具](production-tools/workflow.md) |
| 案例学得多但影片没有重点 | 选择因果、预测停顿、主体反应或即时反馈中的一个关系，为当前主体重写，再比较减法方案 | [案例到导演决策](director-cases/field-guide.md) |

## 从用户入口开始

使用 `$motion-skills` 加真实需求；无需记住每个子技能。导演先决定画面、声音或静默的职责，再加载本表对应资料。新配音复用现有 Voicebox，不创建第二套语音服务或字幕引擎。仅安装主技能也包含离线参考；独立安装的同名音频技能可能优先，必须使用 resolver 返回的 `path` 和 `package_root`，不能猜兄弟目录。

完整命令与依赖边界见 [English portable workflow](production-playbook.md#resolve-audio-before-running-a-helper)。音效生成器只需 Node 标准库；资产预检、配音记录与混音编译只需 Python 标准库；编码混音与测量需要现有 FFmpeg/FFprobe。Canvas 视频渲染器属于完整仓库，不随单入口安装；SVG/PPM 只证明状态，不能冒充播放验收。

配音 JSON 示例没有合成人声、没有听审，正常输出 `pending`、退出 2。`record_complete` 只证明记录自洽，不能认证填写属实或自然度。素材清单的权利声明也不是授权证明。SRT 严格预检不适用于有意重叠的多人对白，不能删对白来通过检查。

## 来源、许可与验收

每份资料列出官方来源、适用与不适用、原创小例、参数与验收。链接不代表复制授权；工具、二进制、模型权重、字体、音色包和录音分别核对。没有随包分发任何第三方样片、声音或重建镜头。继续遵守[私有参考边界](private-reference-boundary.md)。Blender Studio/中文手册与 Audiokinetic 部分页面在集成复核中无法访问，相关细节与许可保持待核；Sprite Fright 仅按导演反应与分层实现分工交叉引用。

分别记录技术、感知与首看/权利证据。帧数、采样、路径安全、解码和断链检查不证明美术、自然度、材质可信度、音画对齐、低音量/单声道体验或观众惊奇。原创小例均为诊断练习；没有听过或完整播放的范围继续 pending。新注册视觉技能仍需既有人工审阅合同，方法更新不授权媒体发布。
