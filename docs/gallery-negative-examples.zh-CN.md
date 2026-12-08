# 反面教材：旧版 README 的 13 个短 GIF

这组作品已被项目负责人明确否定，退出 README 宣传展示。保留原始 Release 作为反面教材，供比较构图、视觉层次和动效的实际结果。

> 红线以下的都太丑了，要重新做，加入反面教材（太丑）

截图中的箭头落在两行大字 **MOTION / SKILLS** 的封面上。该封面及其后的 12 项是本次范围；前面的数学、语言和青色带状短片不在此次范围内。13 项与当时 README 的短图清单逐项对应。

用户给出的是这组画面的总体否定；下列具体原因是助手检查已发布 GIF 后的分析。检查使用实际下载并校验 SHA-256 的编码文件，比较了 0、1.5、3、4.5 秒及 360 像素显示宽度；不将帧检查写成完整播放评审。

## 逐项复盘

| 旧版画面 | 观察到的问题 |
| --- | --- |
| [motion-skills](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/motion-skills.gif) | 标题占据主体，背景轮廓仅作装饰，四个采样时刻的主要信息基本相同。 |
| [install](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/install.gif) | 安装命令和说明组成静态说明页，运动主要是底部小标记，画面没有独立的视觉事件。 |
| [point-cloud](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/point-cloud.gif) | 点云位于标题与页脚之间，手机尺寸下偏小、偏暗，轮廓和体积不够鲜明。 |
| [spatial-layers](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/spatial-layers.gif) | 蓝色界面板与标题、页脚争夺画幅；展开动作可读，但构图仍接近功能介绍卡片。 |
| [kinetic-type](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/kinetic-type.gif) | 主要变化是大写词语替换和装饰条摆动，字形本身没有形成值得观看的构造过程。 |
| [flow-field](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/flow-field.gif) | 细线集中在上半部，标题与说明固定占用下方；小尺寸下线条方向和层次辨识偏弱。 |
| [semantic-atlas](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/semantic-atlas.gif) | 节点、连线和标签组成说明图，中心主体较小，层次与空间变化不足以支撑展示位。 |
| [color-montage](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/color-montage.gif) | 条纹、圆形与多种颜色同时争夺注意，多个窗口的共同形态关系不够明确。 |
| [mask-reveal](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/mask-reveal.gif) | 标题和页脚包围简单的交叉圆头条，图底反转机制存在，但主体缺少更明确的轮廓设计。 |
| [interaction](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/interaction.gif) | 功能卡片、按钮、文字和节点构成小型界面示意，动作反馈被解释性元素分散。 |
| [causal-trace](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/causal-trace.gif) | 坐标网格、公式和标题主导画面，视觉表现停留在函数示意图。 |
| [director](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/director.gif) | 流程框、标签和旋转花形重复说明页结构，组合过程缺少可见的形态结果。 |
| [open-studio](https://github.com/LIghtJUNction/motion-skills/releases/download/gallery-2026-12-08/open-studio.gif) | 大段宣传文字占据画幅，小花形旋转没有发展出足以支撑贡献入口的视觉事件。 |

## 这次必须改掉的做法

1. **让画面本身承担展示。** 解释文字、命令和导航说明放在真实链接的文档及替代文本中；需要文字作为主体时，字形构造本身必须值得观看。
2. **重新分配整个画幅。** 去掉标题后，仍然要调整主体大小、留白、层次和动作范围，不能保留原来的小示意图和空白条带。
3. **在手机尺寸检查细节。** 低对比点、极细的线和微小标签在缩小后会消失；判断最终像素，而不是源代码中的采样数或几何精度。
4. **让每一项有不同的视觉理由。** 比较整组构图、材质、镜头和运动机制，避免反复使用同一斜板、卡片或流程图，仅替换颜色与名称。
5. **检查完整的运动事件。** 明确开端、变化和结果，观看完整循环与接缝；一组漂亮静帧不足以确认节奏和运动质量。

这些规则服务于此次作品展示。解释性图表、文字、黑底、浅色背景和简洁几何都不是普遍禁用项。被否定的是这组具体成片，相关技术仍需按适用情境独立判断。

## 记录与替换

[旧版 Release：反面教材](https://github.com/LIghtJUNction/motion-skills/releases/tag/gallery-2026-12-08) · [13 个文件的固定哈希与反馈范围](../studio/gallery/rejections.json) · [品味评审方法](taste-review.zh-CN.md)

新的展示必须使用新的版本化 Release；原始文件和标签保持不变。生成 README、检查图库和执行发布时，均应拒绝把这些已被否定的文件重新加入宣传展示。
