# 乐器音色与盲听 · Instruments

从技能目录运行。Python 3.10+ 需 NumPy 和 SciPy。只有盲听命令还需要带 loudnorm 和 libmp3lame 的 FFmpeg。所有音色都由公式合成，不读取录音或模型权重。每次导出给一个新路径。

```sh
node scripts/motion.mjs instruments list
node scripts/motion.mjs instruments note undertow 57 /tmp/a.wav --seconds 1.6 --velocity 0.68
node scripts/motion.mjs instruments audition /tmp/listen-01
node scripts/motion.mjs instruments sfz /tmp/keys-01
```

## 一口气演奏一整句

默认先试连奏。用 `silk` 拉一弓、`haze` 吹一口气、`throat` 改变共鸣腔。三种都是合成器音色。每句只起音一次，音高平滑移动，压力单独变化。需要停顿时分句渲染。

将下例保存为 `line.json`。每个点依次是到达时间（秒）、MIDI 音高、压力（0–1）。第一点从零开始，点间至少 0.05 秒，音高 28–88，整句 0.4–60 秒。末尾留出约 0.65 秒收音。

```json
{"duration": 5, "points": [[0,57,0.3],[1.5,64,0.7],[2.7,62,0.6],[4,60,0.32]]}
```

```sh
node scripts/motion.mjs instruments line silk line.json /tmp/silk.wav
```

## 逐音比较

**先听再选。** 盲听目录的 `index.html` 内含音频，可离线打开。点另一个编号在同一拍切换，点当前编号从头听。选一到五分，写下想保留或删掉的细节，再揭晓名称与调用 ID。关页前复制评分。文件旁有编号 WAV 和顺序播放的 `blind.wav`。

每段八秒，共用七个音的起点、音高、时值和力度。按整段测量的响度调节固定增益，给最响的瞬态留出余量。没有混响或伴奏。统一音区会让贝斯偏高，选定后在目标音区复听。`list` 列出每件乐器的推荐 MIDI 音域。

| 想听的动作 | 试用 ID |
| --- | --- |
| 软槌按下，或指尖离弦 | `felt`、`cedar`、`tine` |
| 持续吹奏或拉弓 | `reed`、`bamboo`、`cello` |
| 低音推进、掌根止音、木条或钢面受击 | `velvet`、`mute`、`rosewood`、`bronze` |
| 翼齿刮擦、双膜滑向同一音高 | `moth`、`orbit` |
| 旋转遮住泛音、喉腔改变口型 | `fold`、`vesper` |
| 松键时弦束合拢、气柱散开 | `undertow`、`cloud` |

## 把音色放进曲子

用 [歌曲试听](songwriting.md) 导出的 `01.score.json` 换一次乐器。保持时间轴不动，听气口是否太短。逆潮弦的重音落在松键附近，需要把起音提前。高音区避开连续的短促亮音，特别是拨弦、手碟和电钢。渲染后复听分轨与混音。

```sh
node scripts/motion.mjs instruments score /tmp/songs/01.score.json /tmp/lead.wav --voice reed
```

也可在谱内逐个指定音色。只读取绝对秒数的音乐音符，适用于器乐示范。音效、画面事件、声像和人声闪避交给[配乐与分轨](../resources/techniques/motion-soundtrack/references/score-contract.md)处理。一个和弦共用一次按键时长。为尾音在总时长末尾留出约 1.5 秒。

```json
{"duration": 4, "cues": [
  {"at": 0, "duration": 1.8, "voice": "felt", "notes": [45, 52, 60], "velocity": 0.48, "gainDb": -8},
  {"at": 0.58, "duration": 1.7, "voice": "undertow", "notes": [64], "velocity": 0.8, "gainDb": -6}
]}
```

`note` 和 `score` 输出 48 kHz 单声道 PCM16。音高为 MIDI 24–96，可用小数。按键 0.04–12 秒，力度 0–1。用同一 `--seed` 和相同环境重现细节。写配乐脚本时从 `scripts/` 导入 `from timbres import note`，调用 `note("cloud", 60, 2.4, velocity=.6, sr=48000, seed=17)` 得到包含松键尾音的浮点数组。

**在采样器里弹奏。** 保持 `samples/` 和 16 个 SFZ 文件相邻。每个映射只覆盖推荐音域，力度 1–79 触发轻奏，80–127 触发重奏。采样不循环，音色变化录在固定时间。需要让松键动作随乐句移动时，直接用合成脚本。
