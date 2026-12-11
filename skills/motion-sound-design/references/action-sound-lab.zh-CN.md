# 少量声音，让动作成立

范围：Foley、UI 瞬态、声场、静默与剪辑同步。作为现有 [声音设计](sound-design.md)、[共享事件与混音清单](audio-plan.md) 和 [听音验收](listening-review.md) 的补充；不改变导演入口、配音默认项或现有音频工具。本文参数是原创练习的起点，不是对参考工程设置的测量。

## 三个高信号公开案例

核验日期：2026-12-11。以下仅链接和概括；商业作品与文章没有因此获得可重用资产许可，未下载或随包分发音频、画面、工程、脚本或商标。

| 官方来源 | 已核验的事实 | 可迁移原则与边界 |
| --- | --- | --- |
| [Disney：WALL·E 声音制作](https://news.disney.com/fun-facts-wall-e-sound)；[Skywalker 制作名单](https://www.skysound.com/projects/walle/) | 官方介绍以声音承担少对白段落的信息，列出 Ben Burtt 等制作人员 | 为物体建立可辨认的动作声词汇；不要提取标志音、模仿角色声线或复制叙事与镜头顺序。独立练习用抽象卡扣，不用机器人角色 |
| [Ableton：Lost and Found](https://www.ableton.com/en/packs/lost-and-found/) | 官方产品页介绍日常物件、Foley 与 DIY 乐器进入声音设计 | 材料可跨用途，但声音必须服务当前动作；这是商业音色包介绍，不是免费素材授权，也不是建议下载 1GB 以上包。练习全部用数学合成 |
| [Audiokinetic 中文：基础功能构建空间音频效果](https://blog.audiokinetic.com/zh/building-spatial-audio-effects-using-wwise/) | 原研究记录为 Wwise 基础功能讨论空间效果；集成环境无法打开该页面，细节待人工复核 | 把直达声与空间线索分别控制，再检查注意力与单声道；不把交互引擎工程直接当离线影片模板，也不引入 Wwise 依赖 |

资料核验不等于完整样片听音分析。本文没有声称听过未实际播放的片段，也不推断专有处理链。

## 六种操作，六个原创小例

这些例子可组合，但一个动作只保留一个主要攻击；不在每次切镜、每个字或每次鼠标经过时加音。

| 技法 | 适用 / 不适用 | 具体操作与原创可复现小例 | 验收 |
| --- | --- | --- | --- |
| Foley 的接触、实体、余韵 | 接触决定材质与重量 / 真实产品测量、需要证明实际噪声的实验 | 合成卡扣：270Hz 正弦占 70%，固定种子噪声占 30%；4ms 起音、35ms 指数衰减、最后 12ms 淡出；总长 220ms。smoke 的 contact 即该例。它是 Foley 占位，不能标成实录。若另获授权自录：20–30cm 距离录三种力度，先选表演再做 EQ | 与接触事件相对齐；闭眼能分出接触和余韵，看片不会误判为爆炸；保留原始录音与加工版，响度匹配试听 |
| UI 瞬态 | 明确完成或失败状态 / 悬停、滚动装饰、正在等待但尚未完成 | 确认例：1200Hz、4ms 起音、26ms 衰减、120ms 总长，只在结果实际成立的事件触发；smoke 的 confirm。不能把虚构反馈声当真实软件默认行为 | 普通音量下可辨认且不过尖；取消或失败不得触发成功声；连续十次操作听音不过劳，否则删减 |
| 直达与空间分离 | 空间距离或材料余韵需要解释 / 小 UI 要求精确清晰时的大混响 | 原创小房间示意：24/61/109ms 三次反射，线性幅度 .045/.027/.016，730/670/590Hz 衰减尾；尾常数 70ms，650ms 容器。smoke 的 space；不是实测 IR、不是物理准确房间模拟。声像只偏右 .25（等功率映射） | 关闭空间轨后事件仍清楚；单声道不丢主要信息；尾不盖住后一句话。必要时全部居中并减空间轨 6dB |
| 有意撤声 | 等待、发现、读结果与动作前蓄势 / 安全提示必须持续可闻的场景 | smoke 在 .8–1.2s 留数字零，前一尾先完成；真实场景可只撤音乐和装饰，保留房间底。连续环境底用 20–80ms 交叉淡化，不强切成真空 | 逐轨查静默范围；正常速度听边界无爆音且有叙事理由。静默不是缺素材，也不能靠整段响度判断其好坏 |
| 以可闻锚点剪辑 | 接触、落定、确认和选择结果 / 把自然语言与所有音乐都量化到视频帧 | 原创 30fps 例：contact 事件 .35s，源内锚点 .004s，放置 .346s；confirm 1.4s，放置 1.396s。按 existing helper 的 event + offset − asset_anchor。smoke 提供 plan.json 与 mix.json；锚点为设计包络标记，不自动等于听觉峰值 | 时间表与采样误差分别检查；在实际画面前后各移动一帧做 A/B，再回正常速度判断。禁止以文件开头替代攻击点 |
| 分轨与注意力混音 | 多人协作、对白及音乐需要留空间 / 为证明“全覆盖”而添加不存在的声音 | 保留 effects/contact、effects/confirm、ambience/space；voice/music 未使用则不造空内容。smoke 输出三条等长 stem、短源 WAV 和 mix；先关空间，再开低电平，最后与主动作比较 | 同采样率、同起点、尾完整；float 求和与 PCM 量化误差分开。主要动作在低音量及单声道仍成立，不能靠抬总线掩盖混浊 |

## 仅保留三个可选工具

默认 smoke 只用已有 Node 标准库；没有下载、安装或网络请求，不添加 package.json 依赖。以下工具只在已安装且版本来源可信时使用；记录版本及构建配置，不执行远程安装脚本，不保存凭据。工具许可证不授予第三方音效资产许可。

| 工具与官方证据 | 值得保留的任务 | 许可核验与缺失回退 |
| --- | --- | --- |
| [FFmpeg / FFprobe](https://ffmpeg.org/ffmpeg-filters.html#ebur128)；[许可证](https://ffmpeg.org/legal.html) | 使用仓库已有 audio-plan.py 做合成与编码后测量 | 多数 FFmpeg 文件 LGPL 2.1+，启用 GPL 部件可改变构建许可；以实际构建为准。缺失时保留 PCM 和计划，编码与真峰值记 not-performed，不偷偷换成 sample peak |
| [Audacity](https://manual.audacityteam.org/man/click_removal_using_the_spectrogram_view.html)；[源码许可证](https://github.com/audacity/audacity/blob/master/LICENSE.txt) | 听音、包络、频谱定位剪辑点击；修复后再次播放 | 官方 LICENSE 为 GPLv3，个别源码另有许可，以选定版本文件为准。缺失时保持可编辑 WAV 与时间表，交给已授权本地编辑器；不声称听音完成 |
| [SoX](https://sox.sourceforge.net/sox.html)；[源码 COPYING](https://github.com/chirlu/sox/blob/master/COPYING) | 已有环境的小批处理和声道/RMS交叉检查 | SoX 程序 GPL、库 LGPL，按实际分发文件核验。缺失时标准库报告样本峰值/RMS即可；不把 SoX 的峰值统计叫真峰值 |

## 运行原创 smoke，再走已有入口

从仓库根目录，选择一个不存在的输出目录；生成的二进制留在 /tmp 或项目输出目录，不入 Git：

```sh
node skills/motion-sound-design/scripts/sound-smoke.cjs /tmp/motion-sound-smoke-01
python3 skills/motion-sound-design/scripts/audio-plan.py compile \
  --plan /tmp/motion-sound-smoke-01/plan.json --mix /tmp/motion-sound-smoke-01/mix.json
python3 skills/motion-sound-design/scripts/audio-plan.py render \
  --plan /tmp/motion-sound-smoke-01/plan.json --mix /tmp/motion-sound-smoke-01/mix.json \
  --out /tmp/motion-sound-smoke-01/helper.mix.wav
python3 skills/motion-sound-design/scripts/audio-plan.py inspect \
  --media /tmp/motion-sound-smoke-01/helper.mix.wav
```

render/inspect 需要现有 FFmpeg/FFprobe；compile 不需要。比较 helper.mix.wav 与 mix.wav 时允许 16bit 源量化带来的差异，不能要求与未量化 float 严格相等。文件夹存在会报错保护结果；新建另一输出目录重跑。若写出途中遇到磁盘错误会留下部分新文件，保留检查并换新目录，不覆盖重试。

smoke 输出 48kHz、16bit stereo 的三条短源、三条 3 秒 stem 和 3 秒 mix，以及计划、清单、报告。它只验证声音时序，没有生成动画或成片；配画面时必须用真实产品事件替换练习事件，不把该三声序列当推荐片头。使用新声源和不同前景重新编排。

## 峰值、响度与听感分别验收

原始合成信号 sample peak 是最大离散样本值，单位 dBFS；PCM 量化后可略变。true peak 是重建信号峰值的估计，单位 dBTP，可高于 sample peak；不能由 RMS 或样本最大值替代。短暂信号加较长静默时 integrated LUFS 可能无代表性或不可用，不能强行推到统一数值。

smoke 的 report 原始 sample peak 约 −18.6951dBFS，RMS 约 −43.4024dBFS；这些是该练习设计产生的数值，不是交付阈值。true_peak_dbtp 与 integrated_lufs 保持 null，直到工具实际测量。最终 AAC/其他编码要重新测，不沿用中间 WAV 的结果。先由目的地和实际任务选目标，再测量和听音；没有目标时记录工作选择，别冒充平台规范。

交接记录至少列出：事件误差、每轨起止、数字静默区、编码流/时长/声道、sample peak 与 true peak 各自来源、响度可用性、完整播放/低音量/单声道/小扬声器的实际听音状态。数值通过不能替代刺耳、掩蔽、材质可信度和疲劳验收。

## 原研究会话与集成验证边界

云工作机启动失败，未使用用户其他设备。已在工具 JavaScript 隔离运行时执行脚本入口主体（去除 shebang，仅将 fs/path/process 适配为内存对象），检查 PCM WAV 头、576000 字节音频数据、.8–1.2s 编码样本为零、有限幅度、float 分轨求和、尾样本为零与已有目录防覆盖。结果详见同目录 sound-smoke-validation.json。

原研究会话未验证真实 Node 进程/文件系统、Python 与 FFmpeg 入口。后续集成已在真实 Node 文件系统运行本脚本，并通过现有 compile/render/inspect、AAC 编码和完整解码；详见[统一验证记录](../../motion-skills/references/production-playbook-verification.md)。实际画面同步及任何实际听音仍 pending；这个 fixture 不是已听音通过的最终音效作品。
