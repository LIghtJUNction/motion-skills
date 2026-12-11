# 场景驱动的画面特效与合成

用于已有导演流程选定构图之后。先问“这一变化让观众看清什么”，再选一个主机制。它不是新风格包，也不自动注册路由。与既有 art-direction、layered-mask-reveal、palette-led-montage、material-event-cinema 与 luminous-fiber-volumes 配合使用。

## 公开证据与可迁移关系

研究日期：2026-12-11。集成复核中 Blender Studio 与中文手册返回 403；这些条目保留为待复核参考，不能当作本环境已核验的页面或许可。以下为公开资料的独立概括，不含图片、台词、商标资产或镜头时间图。来源仅支持列明事实；操作参数均为本页原创起点，不是原片生产参数。没有下载样片，未声称完整观看或访问付费内容。

| 高信号案例 | 一手证据与可迁移关系 | 边界与本地应用 |
| --- | --- | --- |
| Sony Pictures Imageworks《Into the Spider-Verse》FX | [官方制作拆解](https://www.imageworks.com/our-craft/feature-animation/movies/spider-man-spider-verse)说明手绘二维元素与三维模拟结合，部分元素采用隔帧动画；关系是效果的时间和形状应属于同一美术语言 | 商业作品仅链接，不复制角色、元素库或镜头组合。自行画六个碎屑，先统一轮廓和节奏，再考虑模拟 |
| Blender Studio《Sprite Fright》生产管线 | [公开管线索引](https://studio.blender.org/projects/sprite-fright/pipeline/)按灯光、材质、效果和场景进度组织生产研究；它证明分层调试有明确职责，未证明任何具体镜头节点或参数 | 页面若标订阅，不据标题推测内容。[项目说明](https://studio.blender.org/projects/sprite-fright/pages/about/)与管线页在集成环境返回 403；本次不据此确认具体素材许可，也不获取资产。导演关系另见[案例指南](../director-cases/field-guide.md) |
| Blender 中文 Alpha 上叠技术例 | [官方中文手册](https://docs.blender.org/manual/zh-hans/5.4/compositing/types/color/alpha_over.html)展示图层遮挡和 Alpha 表示的区别；是工程案例而非商业样片 | 学习覆盖关系，不搬图。制作自己的深浅底边缘诊断；手册版本与实际软件应核对，节点端口可能变化 |

这些不是全网排名。中文覆盖采用官方中文工程资料，避免未经核验的教程转载。对商业制作，不从成片反推其软件或私有算法。

## 五种方法：一次只保留必要的关系

以下像素参数以 320×180 草稿为例；正式输出按比例换算，再在最小观看尺寸复核。

| 方法 | 适用 / 不适用 | 具体操作起点与原创小例 | 验收 |
| --- | --- | --- | --- |
| 主体坐标遮罩 | 打开结构、遮挡揭示 / 无变化内容上的装饰扫光 | 自己画挡板 x=92..125，y=43..137；圆片半径22，沿x=54→160运动1.6s。先画远景、圆片，最后画前景。柔边从0.5–1输出像素试；矢量内部先裁切再投影 | 停在0.8s时挡板必须遮住圆片；换亮/暗底检查边缘。摄像机变化时遮罩与主体同一变换；参见 [既有覆盖契约](../../resources/techniques/layered-mask-reveal/references/helper-api.md) |
| 深度分层 | 少层明确遮挡、微小视差 / 真实绕拍、头发、反射互穿 | 原创圆片后放一根水平结构条，前放挡板；2.5D可用远/中/近层视差系数0.2/0.6/1，横移总量先限制为画宽2%。每层做2–4px越界补边 | 遮挡顺序不跳；露出的区域有真实可用内容。视差不是几何深度证据；不能修复单张图未见的背面 |
| 有因粒子 | 接触碎屑、气流方向 / 无事件的常驻漂浮、用噪点掩饰错误 | 六粒，单次发射1.6s，寿命0.36s，半径约1.3px；速度32px/s，竖向项45t²；索引固定方向，按绝对时间求位置。发射点必须来自接触位置而非屏幕角落 | 1.96s完全消失；随机访问1.7s两次逐字节相同；前景同样遮住粒子。增加数量前比较无粒子版 |
| 光学与材质响应 | 表面朝向、局部反光 / 每种材质统一glow，拿曝光遮住形体 | 原创金属圆片用 x方向宽18px的有限反光带，RGB各通道最多增加43/35/20；先关闭所有halo。真实半透明合成在线性工作空间运算；预乘RGB与alpha用同一遮罩因子；颜色管理在出口执行一次 | 最亮帧仍有轮廓、暗部和材质差异；黑白底无黑边。此CPU例仅为不透明显示色插值，不作物理或线性光合成示范。需要发光时另测光源、受光面和后期halo，三者不能互代 |
| 形状接剪与镜头语法 | 让注意力跨镜头追踪同一形状 / 暗示并不存在的物体身份或因果 | 2s从圆片切到带刻线的圆盘，中心(160,90)、半径22不变；前镜头1.6s到达后留0.4s静止，后镜头留1s。原创语义为“圆形关联”，不是同一物体的物理连续 | 查看cut前后各2帧，焦点偏移起点≤画宽2%；不要用溶解掩盖坏匹配。方位变化先建立关系再给细节；画面清楚时不补机械旁白 |

粒子和反光可独立删掉，圆片依然可读才通过最低门槛。没有固定角落标题、说明字幕或模板版式。减弱动态版本保留前后两个静态状态及直接切换，去掉粒子、视差和移动扫带。

## 可选工具：三个足够

不新增 package 依赖，不下载插件，不运行一键安装。已有 Node 内建模块能输出诊断帧；视频走仓库已有 Canvas + FFmpeg 入口。工具不存在就保留静帧/方法报告，明确视频未完成，不把静帧当成播放验收。

| 工具、核验与许可 | 何时值得启用 | 失败回退与供应链边界 |
| --- | --- | --- |
| [FFmpeg 过滤器文档](https://ffmpeg.org/ffmpeg-filters.html)、[许可](https://www.ffmpeg.org/legal.html)：默认 LGPL 2.1+，启用部分组件转 GPL | 已有本地编码、抽帧；maskedmerge第三输入0选第一路、最大值选第二路，先用三块纯色自检极性。匹配剪辑用硬切，不默认xfade | 先读本地 `ffmpeg -version`、`-buildconf` 和 `-filters`；构建选项决定许可，软件许可不覆盖素材。缺失则输出PPM，不自动安装 |
| [Blender 官方说明](https://www.blender.org/about/)、[中文合成文档](https://docs.blender.org/manual/zh-hans/5.4/compositing/types/color/alpha_over.html)：GPL | 真正相机绕拍、几何遮挡、折射或阴影随结构改变时；先CPU低采样短段。二维分层解释不了镜头时才付出三维成本 | 使用已核验官方版本；记录版本、渲染器、色彩变换；无工具则明确降低为示意，不能假称模拟结果 |
| [Natron 源码与许可](https://github.com/NatronGitHub/Natron)：源码 GPL 2+，官方二进制整体 GPL 3 | 多通道遮罩、跟踪和节点逐项旁路排查；适合需要人工修边的二维镜头，不默认接入流水线 | 独立可选桌面工具；插件另审许可与来源；缺失时回到现有渲染器的少层合成。不要把未核验OFX包写成安装脚本 |

流体、破碎、体积云的模拟仅在运动拓扑、相互作用或镜头覆盖必须时启用重工具。先做无模拟灰盒，给出画面上必须解决的差异、内存/时长预算和可接受降级，再决定；本补丁没有安装或运行这些工具。

## 原创短复现与检查

代码在 [scene.mjs](../../scripts/vfx-compositing/scene.mjs)，独立烟测在 [smoke.mjs](../../scripts/vfx-compositing/smoke.mjs)。这是诊断小例，非产品模板；像素阶梯是低分辨率CPU草稿局限，非最终材质。默认无声音、无用户素材、无网络、无GPU。

从仓库根目录：

```sh
node skills/motion-skills/scripts/vfx-compositing/smoke.mjs /tmp/motion-vfx-smoke
node tools/render.mjs --scene skills/motion-skills/scripts/vfx-compositing/scene.mjs --duration 3 --fps 24 --width 320 --height 180 --output /tmp/motion-vfx-study.mp4
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,nb_frames,duration -of json /tmp/motion-vfx-study.mp4
```

第二条使用用户已有的 `render --scene` 合约，需要仓库既有 Canvas 依赖和本地FFmpeg；不新增安装入口。第一条只需Node，生成六张PPM，不编码视频。smoke检验实际重叠像素、重复定位一致性、cut锚点、粒子完整释放和非法时间拒绝；不能证明艺术质量。检查视频需另做：解码接剪前后帧、最亮帧、最小观看尺寸以及全段静音播放。记录哪些做过，不能用数值测试冒充完整播放。

## 安装与复现边界

本页由[制作手册](../production-playbook.md)按需加载，不新增注册技能。复现是原创几何，不含公开案例资产；许可证仅记录工具与项目页声明，不授权用户素材的再分发。提交前按根AGENTS检查完整diff，只暂存这三个文件，不暂存/tmp产物。
