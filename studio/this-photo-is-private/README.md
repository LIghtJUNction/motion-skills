# 这张不许发 / This Photo Is Private

15 秒中文角色短片。女孩向摄影师保证这次不会眨眼，摆好姿势，却在快门前打了喷嚏；发现照片已经拍下后，她伸手遮挡镜头，再收回手。成片规格为 **960 × 1280、24 fps、360 帧**。

**状态：`render_verified`，待用户评审。** [review.json](review.json) 记录了完整解码、编码与信号检查，以及指定帧序列的视觉审阅；实际试听、实时完整播放均未进行，用户接受仍为 `pending`。此前的[幼稚卡通负例](../chinese-nailed-it/README.md)与[立绘动态漫画负例](../last-change-at-dawn/README.md)仍然有效。

## 实际制作方法

这是带权重蒙皮的原生 3D 角色表演。身体、手指、面部骨骼和相机在同一秒制时间轴上逐帧求值，再渲染完整场景。身体包含预备动作、重心变化、喷嚏动作、恢复及头发跟随；右手在结尾前伸，局部遮挡面部，再收回。口型使用实际选定的中文 WAV，经 MFA 声学对齐后映射到下颌和嘴唇控制。画外摄影师的倒数不会驱动可见角色的语音口型；角色可以保持摆拍笑容。[源码：`blender/body.py`、`blender/face.py`、`blender/film.py`。]

模型、绑定和贴图来自 **Rain Rig (CC) Blender Foundation | studio.blender.org，CC BY 4.0**。本次创作包括剧情、身体动画、中文语音口型映射、摄影棚、相机及材质适配。原角色资产和本次改编分别记录，完整出处见 [rain-provenance.json](assets/rain-provenance.json) 与 [署名文本](assets/rain/LICENSE-ATTRIBUTION.txt)。

源文件在 Blender 4.3.2 中检查到 515 个 armature 驱动；Blender 5.3 渲染环境加载后观察到 519 个有效驱动。应按实际软件版本记录数量及无效路径，不能把 515 当作所有版本的固定断言。当前数据不足以单独确定新增驱动的原因。新动画只替换 action，保留绑定驱动和约束引用的矫正 action。Rain 的单个缺失目标修复见 `blender/rig_fixes.py`；眼目标使用 ROOT 父空间、静止矩阵方向及世界坐标到骨架空间的转换，避免重复求值时旋转累积。

## 源码与输入

| 文件或目录 | 用途 |
| --- | --- |
| `timeline.json`、`captions.srt` | 对白、事件、字幕及输出规格 |
| `blender/{body,face,stage,rig_fixes,film}.py` | 表演、面部适配、场景、精确修复与烘焙 |
| `blender/render_baked.py` | 读取已打包的表演，逐帧渲染并导出原配乐 |
| `finish.py` | 合成字幕、快门闪光、署名与 H.264/AAC 成片 |
| `audio/` | 选定声音的参数与 manifest，原创程序化配乐及拟音脚本 |
| `lipsync/` | MFA 输入整理、发音选择、TextGrid、口型曲线、来源及中间检查 |
| `assets/download_rain.py` | 下载固定版本的官方资产并核对 SHA-256 |
| `blender/final-bake-audit.json` | 保存后的场景与口型控制技术检查；范围不包括听觉或用户审美 |

仓库保存文本源码、时间数据和审阅记录。模型、贴图、音频、渲染帧、`.blend` 和视频通过交付或官方下载取得，均不纳入 Git。

## 复现选定版本

从本目录运行命令。需要 Python 3.11+、NumPy、SciPy、FFmpeg（含 libass）和 Noto Sans CJK SC 字体。制作时使用 Blender 4.3.2 烘焙；打包后的场景在 Blender 5.3 中渲染。`BLENDER_AUTHORING` 与 `BLENDER_RENDER` 分别指向这两个可执行文件。源场景烘焙脚本使用 4.3 的 action API，不将其兼容性等同于已烘焙场景的渲染兼容性。

1. 下载并校验 Rain。官方 ZIP 的固定 SHA-256 已写入 provenance，下载脚本只提取记录中的模型与贴图文件。

   ```bash
   python assets/download_rain.py
   ```

2. 将**选定的四份 WAV** 放到 `audio/phrases/01.wav` 至 `04.wav`。它们必须与 `lipsync/qa.json` 的 `audio_sha256` 一致，才能复用已提交的 TextGrid、口型曲线和时间轴。仅有 TTS 文本及参数不能保证重现相同声音。随后生成混音：

   ```bash
   python audio/compose_mix.py
   ```

3. 在 4.3.2 中烘焙表演，保留原绑定，并将贴图及混音打包到新的制作文件：

   ```bash
   "$BLENDER_AUTHORING" -b "assets/rain/Rain v3.3/rain_v3.2.blend" --disable-autoexec --python blender/film.py -- --bake --samples 32
   ```

4. 从打包场景生成逐帧画面。输出目录必须对应当前同一份场景；脚本会跳过已存在的帧，因此场景改变后应使用新的输出目录。

   ```bash
   "$BLENDER_RENDER" -b this-photo-is-private.blend --disable-autoexec --python blender/render_baked.py -- --output renders/final
   python finish.py --render-root renders/final --output renders/final/this-photo-is-private.mp4
   ```

`render_baked.py` 会把场景内打包的混音导出为渲染目录下的 `mix.wav`，供 `finish.py` 使用。最终文字与署名由 `finish.py` 从计划生成；`captions.srt` 是便于检查的对白字幕副本。

## 重新生成语音

`audio/render_dialogue.py` 使用现成合成声线，制作记录的客户端为 `edge-tts 7.4.2`。重新调用服务得到的是新的候选音频。确认新音频后，更新 manifest、`timeline.json` 中的时长、结束点和相关表演节拍，再重新对齐、混音、烘焙和渲染。

MFA 使用 3.3.8，普通话声学模型和词典均固定为 v3.0.0。模型地址、哈希、作者和 CC BY 4.0 许可见 [model-sources.json](lipsync/model-sources.json)。安装 MFA 后执行：

```bash
python lipsync/download_models.py
python lipsync/align.py --mfa /path/to/mfa
```

该流程用实际 WAV 和转录文本确定发音边界；服务词时间戳不作为声学边界。口型是人工设计的发音动作映射，不能称为面部动作捕捉。新音频必须生成新的对齐和审阅证据，旧 `qa.json`、旧 TextGrid 与旧口型曲线不能自动继承为新版本的验证结果。

## 审阅边界

`blender/final-bake-audit.json` 记录 Blender 4.3.2 对保存后场景的专项检查：106 个可见对白帧、115 个总采样帧，嘴部通道与预期插值匹配，所检查的 515 个驱动有效，打包混音与源 WAV 一致。该报告的 `pass` 只适用于这些技术项目。

最终 [verification.json](verification.json) 的 9 项技术检查通过：360 帧完整解码且帧内容各异，视频和音频均为 15 秒，解码音频相对原混音的互相关偏移为 0，测得 −16.50 LUFS、−2.35 dBTP。另实际查看了故事关键帧、喷嚏前后 12 帧序列、闭唇到 u／ü／f／a 的 5 个口型帧，以及加大字幕后的最终编码画面。上述检查不包含实际试听和实时完整播放。是否可爱、自然、有趣以及是否达到用户期望，仍待用户评价。可复用方法见[角色骨骼表演流程](../../skills/elastic-character-performance/references/rigged-acting-workflow.md)。

最终成片文件为 `this-photo-is-private.mp4`，3,155,110 字节，SHA-256：`aec0fe6c949d6f1f72f1c7134921852b1fa4e4207acb27b7d119cd472bc621aa`。

入库的 TextGrid 与 CSV 只规范了行尾空白及换行符，解析后的音素、时间和统计值保持一致。source-manifest.json 同时记录原始证据与规范副本的哈希；visemes.json 中的 alignment_sha256 仍指生成口型时使用的原始对齐文件。
