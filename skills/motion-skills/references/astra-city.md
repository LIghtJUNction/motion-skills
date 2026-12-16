# Cinematic City Blender · 城市运镜

[原项目](https://github.com/Prithvi-Web/cinematic-city-blender/tree/8b8d66e5792df78ebb66903e53714f3e194b5532)的技能名是 [cinematic-blender-shots](https://github.com/Prithvi-Web/cinematic-city-blender/blob/8b8d66e5792df78ebb66903e53714f3e194b5532/skill/cinematic-blender-shots/SKILL.md)。可用任一名称查找。原版面向 Claude Code，按通用技能收录。Motion Skills 从固定提交获取建模、材质、灯光、反求和渲染代码，另加一条可编辑的街道跟拍。保留上游 MIT 许可。新增的街区跟拍代码随附 Motion Skills 许可。没有媒体、示例成片或预制的 .blend 文件。

## 选一个真实的镜头问题

| 工程 | 第一遍看哪里 | 下一步怎么改 |
| --- | --- | --- |
| `street` | 黄车穿过大楼阴影，在斑马线附近与公交车错身。近处的屋顶比远处窗格移动更快。 | 调 `assets/avenue.py` 的车速和起点，在 `shot.json` 改跟拍位置。切换固定机位比较相遇位置、遮挡与出画方向。 |
| `harbour` | 逆光里吊臂切过货轮的上沿，水面反光容易压掉吊索。 | 把相机横移几米再看吊臂与船头的间隙。分开试太阳高度和曝光，勿把反光整片剪白。 |
| `village` | 近处雪道弯向钟楼，窗灯由小到大，远山压住明暗边界。 | 按雪道转折移动视点，核对路人、树和屋檐尺度。开烟雾前先在无烟版本验证轮廓。 |

## 从空目录到可编辑工程

在 `motion-skills` 技能目录执行，目标目录不能已存在，父目录需存在。Node.js 20+ 只写入经摘要核对的选定文件和本地适配代码。加 `--offline` 可强制只读本地缓存。首次联网仅读取固定的 GitHub 文本文件，不运行上游安装器，不改其他助手的目录。

```bash
node scripts/motion.mjs astra city /tmp/ms-avenue street
node scripts/motion.mjs astra files cinematic-city-blender
node scripts/motion.mjs astra read cinematic-city-blender docs/02-matchmove.md
```

先核对新目录中的 `MOTION.txt`、`LICENSE`、`shot.json`、`env.sh` 及拟执行的脚本。Linux 上用 Bash、Perl、Blender、Python 3、NumPy 和 SciPy。生成贴图和视频编解码用 FFmpeg，后期合成还需 OpenImageIO，单独降噪检查 Open Image Denoise。`BLENDER` 与 `PYTHON` 可指定可执行文件。以下是街区试帧，港口和山村按各自 `MOTION.txt` 使用不同的模块列表。

```bash
cd /tmp/ms-avenue
python3 -B -c 'from lib.textures import ALL; [f(768) for f in ALL]'
./preview.sh avenue out/proof.png --frame 120 --w 960 --spp 8
./assemble.sh cinematic_city.blend
./pass.sh cinematic_city.blend beauty --frames 1-240:119 --w 960 --spp 8 --min 4 --out out/test --png
./pass.sh cinematic_city.blend beauty --frames 240 --w 960 --spp 8 --min 4 --out out/test --png
```

以上抽查 1、120、239、240 帧。`--frames` 末端包含在范围内，步长未落到最后一帧时单独取样。正式制作改用 `python3 lib/textures.py` 生成默认规格贴图，重建后检查路径。`pass.sh` 会跳过同名帧，改稿要选新输出目录。批量脚本默认用工程根目录里的 `cinematic_city.blend`。先估重帧耗时和磁盘空间。不得用示例直接交片。

## 有实拍参考时反求相机

只用有权处理的本地片段。先去掉黑边，切出一段有平移、没有剪切的镜头，纯旋转无法给出足够的深度依据。在新工程的 `matchmove` 目录运行。下例假定素材在 `refs/clip.mp4`，主运动是向前，俯角约 43 度。按实拍改参数。

```bash
cd matchmove
python3 track.py ../refs/clip.mp4 --fps 10 --start 0 --end 6 --width 1600 --out tracks.npz
python3 solve.py tracks.npz --pitch 43 --move forward --out raw_solve.npz
python3 level.py --help
```

1. 在同一时刻和同一图像尺寸量取地面框、至少三条分布开的建筑竖线、街道平行线和已知长度，交给 `level.py`。地上水平距离用 `--known`，从地面向上的高度用 `--tall`。不要照搬示例像素坐标。
2. 生成 `matchmove/solve.json` 后，在 `shot.json` 明确设置 `solve` 为该路径，`clip_range` 两端在解算时间内。先把 `float` 设为 0，排除额外摇摆。检查镜头是否实际读了解算文件。缺文件会退回 `camera_keys`。
3. 用 `pick.py`、`sun.py`、`rectify.py` 等选择测点、比较阴影与校正平面。17 份文档可用 `astra files` 列出，再用 `astra read` 查阅。在静止路角和楼顶同时验证重投影，车流、树梢和烟雾不作固定锚点。
4. 最后按[跨媒介制作与复审](astra-production.md)核对动作连续性，完整播放交给[观众审片](audience-review.md)。只看抽帧不能得出成片判断。

## 适配和检查记录

上游街角用 32 毫米广角时，首、中帧可见路面边缘外的空背景。原机位收至 52 毫米能去掉黑边，画面中心仍是空路。只改机位能看清楼间距离，路面却缺少可追踪的动作。保留屋顶水塔作近景，补两侧楼体，把镜头收至 52 毫米，跟拍车道上的黄车。车轮转角按行驶距离除以半径计算，右前轮按镜像轴反向。工程中保留原始 `example_block`，可独立试渲对照。

Blender 5.3、Linux 实测三种场景均能预览、组装，保存后重开都有相机和有效文件贴图。街区另查了 240 帧的车位、轮转和黄车投影范围，并检查首、中、尾试帧。未逐帧渲染全片，未验证特定用户实拍的反求精度、烟雾烘焙和最终混音。上游脚本在输出时使用无音频后台模式，渲染参数只解析字面量，Linux 另检查系统 OIDN 路径。

[返回 Astra 视频制作入口](astra-video.md)
