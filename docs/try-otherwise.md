# 越界 · TRY OTHERWISE

[观看完整有声影片](https://github.com/LIghtJUNction/motion-skills/releases/download/try-otherwise-2026-12-09/try-otherwise.mp4) · [下载独立 p5.js 预览](https://github.com/LIghtJUNction/motion-skills/releases/download/try-otherwise-2026-12-09/try-otherwise-live.html) · [制作源文件](../studio/try-otherwise/README.md)

[![越界：规整方框逐渐成为有机曲面](https://github.com/LIghtJUNction/motion-skills/releases/download/try-otherwise-2026-12-09/try-otherwise-poster.jpg)](https://github.com/LIghtJUNction/motion-skills/releases/download/try-otherwise-2026-12-09/try-otherwise.mp4)

一个方块离开队列，随后获得弯曲、展开和改变表现方式的自由。影片以这个连续变化表达“大胆尝试、打破常规”。正文只留下“试试。”与“越界。”，让动作承担主要表达。

## 画面怎样发展

| 段落 | 看得见的变化 |
| --- | --- |
| 0–4 秒 | 规整网格中的一个方块偏离位置，带出弯曲的轨迹。 |
| 4–9.6 秒 | 方框获得厚度和曲率；中央开口一直可以辨认。 |
| 9.6–16 秒 | 同一形体切换为轮廓线、点阵和色带，再沿相关联的水平条带拉开、重组。 |
| 16–22 秒 | 外缘长成有机轮廓；三个同步画面呈现同一形态的不同解释，随后重新合为一体。 |
| 22–26 秒 | 字形从条带中恢复清晰，白色曲线向文字之外展开。 |

## 制作方法

p5.js 调用定制 GLSL 曲面，按明确的秒数计算形态、材质和相机。最终画布负责字形、分屏与条带采样。材质、轮廓和点阵共享同一个几何状态，因此快切后仍能认出主体。

条带位移在相邻行之间保持相关。重复采样的是当前图像的不同空间位置，源代码将其记为 **spatial echoes**；需要真正的时间残影时，应明确采样过去的状态。

原创立体声配乐与画面读取同一份事件时间表，从规整的轻敲逐渐发展出不规则节奏、颗粒质感与最后的和声收束。未使用参考音轨或参考画面。

通用方法已补入现有技能：

- [连续图像场与条带变形](../skills/abstract-field-sculpture/references/correlated-image-fields.md)
- [不同表示之间的主体对应](../skills/palette-led-montage/references/graphic-relay.md#change-representation-around-a-persistent-form)
- [按目标效果选择工具](../skills/motion-skills/references/tool-selection.md)

## 文件与检查

完整影片为 **26 秒、1920 × 1080、30 fps、H.264 / AAC**。README 展示的是 **6.37 秒静音 GIF 摘录**，点击后可打开本页与完整影片。独立 HTML 包含所需图形代码，打开后按空格暂停、R 重播；它是无配乐的画面预览。

已检查最终视频流、音轨覆盖、48 张计划关键帧与两张细节帧，并验证跳转后重复渲染相同时间的结果一致。独立 HTML 已在无外部资源请求的情况下初始化并渲染。完整播放、实际听审和用户审美反馈在[审看记录](../studio/try-otherwise/review.json)中分别保留状态。

[版本制品](https://github.com/LIghtJUNction/motion-skills/releases/tag/try-otherwise-2026-12-09)包含完整影片、动图、海报和独立 HTML。源文件保留在主分支，生成媒体不写入 Git 历史。
