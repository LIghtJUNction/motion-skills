# 抽帧蒙太奇 · Stepped montage

有些动作只用几次姿势变化就能看懂。把换姿势的节奏延续到别的镜头，观众就能从「怎么做」看到「留下了什么」。如果关键在口型、手指触弦的时差或一次不能省略的操作，保留那段连续运动。

## 从动作剪到结果

1. **先剪一版直切。** 在录音上标出起句、意思转折和尾音，在画面上找准备、接触和结果。先留出看清结果的时间。按动作需要决定一句里换几次画，别让每一拍都触发切镜。
2. **换内容，延续节奏。** 逐帧挑出方向明确的姿势。某个姿势可以换成另一处发生的结果，沿用原来的换画时间。让视线落在相近位置。需要精确接触时，把它设成新区间的起点。漏掉接触就重选素材或缩短停格。
3. **让图形接手动作。** 从主体分离出一条有用的边，跟着姿势一起停。动作改变另一个物体时，把强调交给受力处。再出现时，让同一个形状带着变化回来。关掉描边后也要看得出前因后果。

例如拍木刻套印，先看手把纸角对准定位线，再切到纸上同一位置缺了一角的色块。第二块版印上去，颜色正好补齐缺角，这时撤掉线。把两次印迹并排看，若只看到纹理，就让缺角在画面里占得更大。

**把比喻放进画面里。** 先问这句词里谁在做什么，再挑一个能改变的物件。比如要唱出反复试错的感觉，可以把几次错位的印迹放进同一面放大镜。镜框不动，纸从镜下抽过，每次只换镜内的印迹。到对齐的那次，移开镜子，露出实物全貌。比喻再次出现时要能看出事情有了进展。

## 可运行的试剪

把下面的代码存到项目目录的 `proof.py`。例子按 24 fps 试剪两秒，起止帧和姿势数都可以换。更改姿势数时同步调整描边的索引。先把自己的素材剪到输出时间线上。用 [PoseStrip](../scripts/pose_strip.py) 的 `starts` 查看每个姿势的首帧，将要替换的镜头对准其中一个位置。

```python
import numpy as np
from exposure import expose, outer_edge
from pose_strip import PoseStrip

strip = PoseStrip(start=6, stop=43, poses=7)

def process_frame(frame, index, time, context):
    picture, matte = strip.sample(frame, index, context)
    if matte is None or not strip.starts[2] <= index < strip.starts[4]:
        return picture
    size = context["height"], context["width"]
    mask = np.frombuffer(matte, np.uint8).reshape(size) / 255.0
    rgb = np.frombuffer(picture, np.uint8).reshape(*size, 3)
    ink = np.full_like(rgb, [245, 224, 167])
    return expose(rgb, ink, outer_edge(mask, pixels=2)).tobytes()
```

从本技法目录运行，示例文件名均相对于该目录。实际使用时把路径换成仓库外的项目路径。需要 Python 3.10+、NumPy、FFmpeg 和 ffprobe。示例的素材在第 27 帧切镜。按自己的剪辑修改 `--cuts`，单位为输出秒。没有切镜时去掉该参数。

```bash
python3 -B scripts/render-video.py plate.mp4 --recipe proof.py --output proof.mp4 \
  --fps 24 --width 960 --height 540 --duration 2 --cuts '[1.125]' --audio omit
```

- **画面**用输出帧编号，起点包含，终点排除。每次换画都从区间起点独立取整，长短相差至多一帧。逐帧调用一次。遇到声明的切镜，[渲染器](runtime.md) 会清空旧姿势，下一次换画仍按原表执行。区间外直接输出当前帧。
- **描边**可选。用 `--visibility matte.mp4` 传入对齐的蒙版，主体白、背景黑。示例只给两个姿势画外沿。[outer_edge](../scripts/exposure.py) 用方形笔刷，半径按输出像素计。遮挡物要另用 `expose` 的 `protect` 保护。没有蒙版就只看节奏。
- **歌词和音乐**按原录音的时间走。把文字留到停格和遮罩之后再合成，换镜时保留同一句的排版。若一句跨过短暂的黑场，让声音和阅读继续。试剪输出无声，需要原样保留录音时，另行[封装并校验原曲](live-action-mv.md#keep-a-locked-song-intact)。

## 看片时怎么取舍

静音并隐藏文字，看换镜前后的动作能否连起来。再开声音，检查重音、关键接触和恢复连续运动的第一帧。逐帧看轮廓是否漂移，手机尺寸看字有没有被亮部吞掉。若用遮罩收尾，先读完字，保持人物比例，只收窄可见区域。需要减少刺激时，保留关键动作和结果之间的一次直切，去掉跳动、残影和闪光。
