# 最后一处 / One Last Change

27.6 秒的中文动漫动态漫画。两位成年朋友在深夜聊“最后一处修改”，到说晚安时才发现窗外已经天亮。成片规格为 1920 × 1080、30 fps，带 9 段中文配音、原创合成配乐和硬字幕。

**状态：candidate_awaiting_user_review。** 这是对用户否定幼儿卡通画风后的新尝试，不代表用户已接受。旧片保留为[反面教材](../chinese-nailed-it/README.md)；本片使用正常成年比例的细腻动漫立绘与真实摄影素材。

## 画面与声音

人物来自本次原创生成的两张透明三表情图集。场景使用实际下载的夜景、机械键盘、咖啡桌、晨窗照片及纸张纹理；精确来源、作者、许可和文件哈希见 [asset-manifest.json](asset-manifest.json)。这些图片是摄影静帧，通过镜头裁切、缓慢推移和合成参与叙事，不是实拍视频片段。

表演采用表情切换、极轻微呼吸和正反打，不主张逐字口型或完整角色动作动画。单人镜头保留完整主角面部，双人镜头交代共同空间。晨光直到 22.9 秒才出现，位于“哦。”和“早安。”之间。

配音使用 Microsoft Edge Read Aloud 的 `zh-CN-XiaoxiaoNeural` 与 `zh-CN-XiaoyiNeural` 预设声线，保留原音高。配乐、键盘、杯子和时钟声由 `audio/compose_mix.py` 合成；不宣称为实录，也未沿用参考视频的音轨。19.85–23.55 秒配乐静默，给结尾留出停顿。

## 重现

需要 Node.js、Python、FFmpeg 和 Noto CJK 字体。此案例使用 `@napi-rs/canvas` 0.1.100、edge-tts 7.4.2、NumPy 2.3.5、SciPy 1.17.0；依赖版本在 `package.json` 与 `requirements.txt` 中固定。

Git 中仅保留文本源码、时轴和素材清单。精确使用的图片及音频另随私有制作素材包保存，避免把二进制素材写进仓库。将素材包中的文件解压到本目录后运行：

```bash
npm install
python3 -m pip install -r requirements.txt
python3 fetch-assets.py --check-only
node render.mjs
```

默认输出 `last-change-at-dawn.mp4`。`fetch-assets.py` 可以下载清单中的 5 个摄影/纹理素材；角色图没有公开下载地址，必须从原始素材包补入。脚本会校验哈希，拒绝悄悄替换人物。只渲染画面时可使用：

```bash
node render.mjs --still 13.4 --output frame.png
```

若需重新生成配音并混音：

```bash
python3 audio/render_dialogue.py
python3 build-timeline.py
python3 audio/compose_mix.py
node render.mjs
```

`timeline.json` 统一管理对白起点、实测时长、字幕、音乐静默和效果声事件。重新生成的声线时长可能变化；`build-timeline.py` 更新字幕并检查预留时段，超出时段时要求调整剪辑。场景仍使用本片的固定镜头切点，改台词后须检查这些切点。

Linux 默认字体位于 `/usr/share/fonts/opentype/noto/`。其他平台可通过 `CJK_FONT_PATH`、`CJK_BOLD_FONT_PATH`、`CJK_SERIF_FONT_PATH` 指向对应字体文件。渲染器要求偶数宽高；画面按 16:9 构图。

## 审阅范围

`review.json` 记录最终成片的哈希、实际编解码检查、抽帧检查和审阅边界。已进行关键帧视觉检查及波形/响度测量；**未进行实际听觉审听，用户尚未反馈本片是否合意。** 技术可播放、文字不被裁切和风格方向判断，不能替代用户的审美意见。

本案例的可复用方法见 [asset-based-anime-dialogue](../../skills/elastic-character-performance/references/asset-based-anime-dialogue.md)。
