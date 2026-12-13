# 中文自然配音：先有说话的理由，再锁定时钟

本页是 [voiceover](voiceover.md)、[explainer voice](explainer-voice.md) 和 [Voicebox](voicebox.md) 的可选补充。现有 API 包装器、默认模型与核心入口保持原状。没有需要补充的因果、判断或人物关系，就让画面与声音说话。不要为了展示配音能力加慢速口号、固定角落说明或逐字朗读画面。

## 配音返工

禁止沿用已被否决的表演。先找失去语气的那句话，连同上下句一起重录。试两种说话目的，一版让听众赶快留意，另一版让听众自己发现。用相近响度对比。听不出意图变化、每句等长等重、句末一律掉气或故意喊叫，都要重录。声线不合适就换。时长不够先删冗词，禁止按字幕逐条合成后机械变速填满镜头。

用试听表的 `naturalness` 记录语气与节奏，用 `mixed` 记录成片里转折能否听清。两版都不合格时保留失败记录，重新选稿或换声。可选旁白可以撤掉，明确要求的人声需要补录。没有听过的项目保留 `pending`。

## 分流与授权

| 路径 | 适用 | 不适用 / 回退 |
| --- | --- | --- |
| 授权真人录音 | 对话的回应、犹豫、亲近感很重要；已有获准演员或用户录音 | 未取得使用范围、渠道、期限、剪辑许可时先留空；录音许可不等于训练、克隆或第三方上传许可 |
| 本地预设合成 | 可重复修改的解释、无真人身份要求的草稿；服务和已核验权重可用 | 不模仿名人、同事或来源视频说话者。缺模型时保留原稿和待录标记；不自动下载、切换云服务或安装依赖 |
| 不配音 | 材料、动作和音乐已能传递信息 | 必须口述的教学、无障碍说明仍需完整意思与字幕 |

录音授权记录只留项目私有目录：权利人、用途、渠道、期限、撤回约定与证据位置；仓库只保存通用方法。演员姓名、授权合同和音频不进入示例。此次方法更新不生成任何人声。

## 三个可迁移的官方案例

以下研究的是制作控制，不复刻商业镜头、文案或声音。核查日期 2026-12-11；参数均为本页原创试听起点，不是原案例的制作参数。

1. **Voicebox 的无参考预设表演**：[README](https://github.com/jamiepine/voicebox#readme) 中 Qwen CustomVoice 无须参考音频且支持自然语言指令，Kokoro 可做轻量预设草稿。迁移方法：同一完整句，A 为清楚演示，B 为发现问题后向一个人解释；仅改一个意图，保留原速，比较断句和结尾。适合反复改稿，不适合精确指定真人身份。验收：遮住字幕后仍听懂关键否定，末尾不唱调，每个重音有语义理由。模型自然度须实际听，文档不能证明。
2. **Audacity 的克制降噪**：[官方手册](https://manual.audacityteam.org/man/noise_reduction.html) 要求先取纯噪声，再试听被移除的 Residue；适合稳定底噪，不适合突发敲击。迁移方法：在获准录音的副本上从 3 dB 降噪开始，对比 6 dB 与未处理版，只在需要时增加；若残差中听见字音或呼吸断裂，退回更低值或重录。原创例：同一“先把阀门关小一点”句在电扇关闭前后各录一次，先选安静版本，再决定是否处理。此例不要求开启任何录音设备。
3. **中文 SSML 的显式停顿与能力边界**：[微软中文官方文档](https://learn.microsoft.com/zh-cn/azure/ai-services/speech-service/speech-synthesis-markup-structure) 区分 break 与句段结构，并提示语音支持范围不同。迁移方法：把导演停顿存成旁注，只有服务明确支持时才转换为标记；不能把 SSML 原样送入 Voicebox。原创例：“别急，/先看右边那条线。”在意群间试 180 / 280 ms，比较是否像提醒。适合停顿含糊的服务，不适合每个字强制切开；验收是关系清楚且无标签被读出。这里只借鉴文档，不接入 Azure、不上传文本。

## 三种值得保留的可选工具

| 工具 | 最小用途与许可核对 | 缺失时 |
| --- | --- | --- |
| Voicebox | 沿用现有 `scripts/voicebox.py`；只调用已安装服务与已核验预设 | 导出原稿和导演记录，合成状态 pending；不启动用户其他设备上的服务 |
| Audacity | 人工试听、整句修补、残差检查；[源代码 GPL-3.0](https://github.com/audacity/audacity/blob/master/LICENSE.txt)，插件另查 | 保留干声、记录修补点；不替代为未知在线降噪 |
| Python 3 标准库 | 本页 `scripts/voice-audition-review.py` 离线检查 A/B 时钟和试听记录；不依赖音频包 | 人工按同一记录表复核 |

不新增强制依赖，不给一键安装链。正式使用时固定来源版本，核对发布者、下载校验与权重卡；未知许可资产不接入。

## Voicebox 当前核验与保守预设

审阅源码快照 `b7e28f30bb10a5dc8a5ff1d5f886ec86f78258f1`（后续版本须重新核对）：

- [LICENSE](https://github.com/jamiepine/voicebox/blob/b7e28f30bb10a5dc8a5ff1d5f886ec86f78258f1/LICENSE) 是 MIT；[README 许可段](https://github.com/jamiepine/voicebox/blob/b7e28f30bb10a5dc8a5ff1d5f886ec86f78258f1/README.md#license) 说明分发二进制含 GPL-3.0 组件。应用源码许可不能代替权重和声音权利。
- 同一 README 与上游 [Qwen 权重卡](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice)、[Kokoro 权重卡](https://huggingface.co/hexgrad/Kokoro-82M) 列权重 Apache-2.0；OmniVoice 权重非商用且另含 tokenizer 条款；TADA 有 Llama 条款。商业方法示例优先已核验预设，拒绝未知许可权重；本次没有下载权重。上游还列有无许可证声明的 MLX tokenizer，不能因主模型许可证宽松便放行整条依赖链。
- [RESPONSIBLE_USE](https://github.com/jamiepine/voicebox/blob/b7e28f30bb10a5dc8a5ff1d5f886ec86f78258f1/RESPONSIBLE_USE.md) 明示软件无法独立验证声音所有权。确认提示不是授权证据。本方法不做克隆。
- [backend/main.py](https://github.com/jamiepine/voicebox/blob/b7e28f30bb10a5dc8a5ff1d5f886ec86f78258f1/backend/main.py) 默认绑定 loopback；[request_guard.py](https://github.com/jamiepine/voicebox/blob/b7e28f30bb10a5dc8a5ff1d5f886ec86f78258f1/backend/utils/request_guard.py) 检查 Host/Origin，这不是所有客户端的身份认证。保留 loopback、不设通配白名单、不开放预览端口、不启用远程模式。
- [config.py](https://github.com/jamiepine/voicebox/blob/b7e28f30bb10a5dc8a5ff1d5f886ec86f78258f1/backend/config.py) 的 Cloud 开关默认关闭；保留关闭，不配置备份、外部 LLM 或第三方处理。README 的本地隐私描述不能扩大成所有可选功能都绝不联网的保证。
- SECURITY.md 的版本表仍写 0.3.x，而 README 已描述 0.7，存在文档滞后；不能据此宣称当前版本已完成安全认证。

## 原创中文连贯小稿与导演操作

场景：演示一个虚构的水流调节器。说话者看见听者误把大水流当作高效率，所以开口纠正。下文无品牌、真人身份或来源台词。

**纯口播稿**：“先别把阀门开满。你看，右边的水已经溅出来了。关小一点，杯子反而接得更稳。这里比的是接住多少，不是流得多快。”

**导演旁注，绝不送入正文**：第一句是及时提醒，不责备；“溅出来”给一个发现；“反而”改变预期；最后只强调“接住”，把“不是”说完整。看图是否已足够；若只做感官短片，整段可删除。

| 技法 | 操作起点 | 适用 / 不适用 | 验收与原创复现 |
| --- | --- | --- | --- |
| 意群与重音 | 每个意群选 1 个信息重音；句内试 150–280 ms，判断后试 300–450 ms；量词、否定和其对象不断开 | 解释因果；不用于诗歌或急促争吵的统一规范 | 录完整“关小一点，杯子反而接得更稳”，A 重“关小”，B 重“稳”，选能传递当前画面问题的一版 |
| 呼吸与接话 | 真人麦距可从 15–20 cm、偏轴 15–30° 起；同位置录 2 次连贯段落，前后各留约 1 秒房间声。呼吸只在思想边界轻修，剪口用约 5–15 ms 淡化试听 | 已授权干声；不靠人工加喘息伪装真人，不逐字拼接 | “先别把阀门开满”与下句不断气抢读；听不到剪口、尾音完整，呼吸仍服务表意；爆破音多则先调麦位 |
| 连贯 A/B | 同原稿同声线，A 清楚演示，B 更快地向身边一人提醒；先重录/删冗词，保留原速；每版 10–20 秒只是试音预算 | 机械慢旁白修复；不把全段 1.2 倍速当唯一解决方案 | 先干声盲听，再同等主观响度听混音；记更自然的一版及具体原因，允许都失败，不能预设 B 胜 |

用 [Voicebox](voicebox.md) 合成同一句话后，先对照两份 JSON 的 `pacing`。若较慢的一版只有首尾留白更长，调整入点和出点即可。若 `internal_quiet` 列出了句中停顿，按干声时间戳回听前后几个字。保留让人看清动作的停顿，把拆散词组的句子连起来重录。

脚本按约 20 毫秒分窗，标出比最响一窗低超过 40 dB、持续至少 300 毫秒的句中低声段。轻声也可能落在其中，脚本不裁音。`han_per_second` 统计原稿里的汉字，时长剔除首尾低声段，保留句中停顿。只用它对照同稿的节奏，重音、拖腔和情绪仍需试听。

## A/B 验收与使用入口

从仓库根运行：

```sh
python3 skills/motion-sound-design/scripts/voice-audition-review.py --self-test
python3 skills/motion-sound-design/scripts/voice-audition-review.py skills/motion-sound-design/assets/voice-audition.example.json
```

示例使用假设的时间点，运行后输出 pending 并退出 2。把 JSON 复制到项目私有目录，填写实测的 start/end/stress 和 `audio_files` 路径。先用 `--bind` 输出绑定后的记录，保存在同一目录，再填写听测结果和选择理由。复核工具只在本地读取所列文件来检查版本，录音或时间点改变后要重新绑定并试听。退出码 0 表示记录完整，1 表示格式错误，2 表示待核验，3 表示听测失败。

正常速度不看字幕听 A/B；复述“比什么，不比什么”；分别记术语/数字/否定是否完整、拖慢点、连贯感和取舍理由。然后在混音、低音量、单声道及最终编码片中复听。每项只能用 heard / failed / pending；任何 failed 返工，缺试听或选定 take 时维持 pending。实测关键重音决定画面事件与字幕，返录后重标，不能按字符均分。复用现有 narration-captions 工具生成字幕，不添加第二套字幕引擎。

本次仅核验公开文档、源码与离线记录入口；没有安装模型、合成人声、连接录音设备或完成真实听测。本页通过现有音频技能和导演制作手册加载；既有 Voicebox 合成入口保持不变。
