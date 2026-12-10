# Motion Skills · 逐日

[**Watch / 观看完整版（88 秒，1080p，30 fps）**](https://github.com/LIghtJUNction/motion-skills/releases/download/sun-2026-12-10/Motion-Skills-Sun.mp4) · [Release](https://github.com/LIghtJUNction/motion-skills/releases/tag/sun-2026-12-10)

<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/sun-2026-12-10/Motion-Skills-Sun.mp4">
  <img src="https://github.com/LIghtJUNction/motion-skills/releases/download/sun-2026-12-10/Motion-Skills-Sun.gif" alt="A silent 12.54-second preview of the original film. Click to watch the complete film with sound." width="100%" />
</a>

[Source ZIP](https://github.com/LIghtJUNction/motion-skills/releases/download/sun-2026-12-10/Motion-Skills-Sun-source.zip) · [中文字幕](https://github.com/LIghtJUNction/motion-skills/releases/download/sun-2026-12-10/Motion-Skills-Sun.zh-CN.srt) · [Owner review / 优秀案例](review.json)

橙点从字母 i 上落下，穿过折纸、轴承、海岸和鸟喙。尾声把前面渲染的画面装回一张圆形图谱，再一次选中灯塔。

[分镜与技能索引](Guide.md)列出全部视觉和声音方法。片长 88 秒，共 2,640 帧。

## 复现

在单独的项目目录运行。构建脚本会重写同名渲染结果。环境为 Linux x86-64、Python 3.12、G++（C++20 与 OpenMP）、FFmpeg 7.1 和 ffprobe。FFmpeg 需含 libx264、AAC、mov_text。字体采用 Nimbus Sans Bold，默认路径在 sol.py 中，另可设置 SUN_FONT 指向本机的 NimbusSans-Bold.otf。字体和第三方依赖由本地环境提供。

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
bash build.sh
```

视频使用程序化几何、笔触、网格和合成音色，画面与声音不需要下载素材。构建时的编译器、字体、平台浮点计算和编码器差异可能改变个别像素。

## 调整镜头

| 程序 | 内容 |
| --- | --- |
| sol.py | 字标、折纸、选择交互、波形和双轨粒子 |
| machine.cpp、machine-render.sh | 工程线稿与机械拆装，含光照、材质、景深和标注 |
| world.py | 画笔纹理、岛屿、灯塔、分层运镜与像素景观 |
| craft.py、craft.cpp | 黏土造型、鸟的表演、粉笔与模拟广播 |
| silk.cpp、last.py | 发光线束、织物、空间曲线与泛光 |
| end.py | 读取前面渲染的片段，生成空间图谱、折射及片尾字标 |
| sound.py | 按全片时间编排和合成 48 kHz 立体声音乐与动作声 |
| cue.py、encode.sh | 生成章节、技能索引和外挂字幕，转色、修正接缝、合成 MP4 |
| preview.py | 从成片剪出无声预览，逐帧检查 GIF |

修改某一段后可单独运行 build.sh 中对应的命令。若更改了前五段的画面，请同时重新运行 end.py。仅更改字幕时可编辑 cue.py 后运行 bash encode.sh。时间均以秒或从零起算的帧号记录。预览的剪点在 preview.py 中。
