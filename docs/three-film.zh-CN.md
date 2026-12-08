# 反面教材：曲线成境

> **整片已被项目负责人否定。** 本片已退出宣传展示，固定版本与源码保留用于复盘。[查看具体分析](three-film-critique.zh-CN.md)与[绑定原文件的记录](../studio/three-film/critique.json)。

**查看归档[完整 48 秒影片，含原创配乐](https://github.com/LIghtJUNction/motion-skills/releases/download/three-film-2026-12-08/motion-skills-three.mp4)。**

<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/three-film-2026-12-08/motion-skills-three.mp4"><img src="https://github.com/LIghtJUNction/motion-skills/releases/download/three-film-2026-12-08/motion-skills-three-preview.gif" alt="曲线成境：一条曲线成为金属带、分层构造、发光纤维体与协同阵列。点击观看带声的完整 Three.js 3D 宣传片。" width="100%" /></a>

一条连续的曲线获得宽度，展开为有层次的构造，再聚合为从内部发光的纤维体，最后加入更大的协作结构。整片用 Three.js 建立真实几何、透视相机、表面材质与前后遮挡，配乐由程序原创合成。

前段通过控制点和相互对应的构造层解释形体怎样形成。中段改变观察尺度，让细纤维、有厚度的主纤维和内部亮部保持同一空间关系。末段给每个模块独立的亮度事件，再让它们共同拼出最初的曲线。

| 内容 | 规格 |
| --- | --- |
| 完整影片 | 48 秒 · 1920 × 1080 · 30 fps · H.264 / AAC |
| README 预览 | 10 秒无声循环 · 900 × 506 · 12 fps |
| 渲染器 | Three.js 0.187.0 |
| 声音 | 原创 48 kHz 立体声，未复制参考片音频 |
| 可编辑制作源 | [场景、时间线和配乐](../studio/three-film/README.md) |
| 发布 | [固定版本 Release 与清单](https://github.com/LIghtJUNction/motion-skills/releases/tag/three-film-2026-12-08) |

## 保留用于研究的技术机制

- [参数曲线解剖](../skills/parametric-curve-anatomy/SKILL.md)：稳定的曲线局部方向、带状表面与相互对应的分层构造。工具函数直接输出几何数据，不依赖渲染器。
- [发光纤维体](../skills/luminous-fiber-volumes/SKILL.md)：表面纤维、内外光层次、清晰边缘及有限时长的亮度接力。工具函数在变换中保持每根纤维的身份。

两项技能都已随主入口打包。安装或更新时仍然只需一个主技能：

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

技能保留通用机制与中性几何示意，影片的主体、镜头顺序、字幕和配乐留在独立示例中。发光效果是为表达而设计的材质处理，没有宣称经过实测的物理散射模拟。

[English](three-film.md) · [使用指南](guide.zh-CN.md)
