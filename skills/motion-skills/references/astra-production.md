# Astra 制作与复审

在主技能的创意发散之后使用。下列编号指向方法来源，按任务组合。无需安装外部包。外部案例只供选材研究，遵循 [参考隐私](private-reference-boundary.md)。

- 剧情短片用 11、03、01、02，讲解加 18，口播加 08。先写一个角色的目标、阻力、选择、不可逆后果。把首镜物件交给尾镜再用一次，意义应发生变化。
- 代码艺术用 04、14、15、19，空间镜头加 05、06。先做低清带声运动测试，确认主体形变、接触和离场方向，再扩展时长。
- 发布片用 07、12、13、17。长素材加 09、16。实拍与合成共享一条以原片时间戳为准的剪辑表。
- 全片用 02、10、16。短样、粗剪和交付均回到[观众审片](audience-review.md)，记录想划走和兑现的具体时刻。工具只检查记录结构，不能代替看片或真人反馈。

## 可执行分镜

以技能目录为工作目录。用 node scripts/astra-plan.mjs plan.json 检查草案。帧区间左闭右开，before 和 after 为连续的世界状态，跳时用 bridge 写出观众能看见的连接线索。示例是动作练习，时长按故事另定。

```json
{"fps":24,"frames":96,"shots":[
{"start":0,"end":48,"before":"木轮静止","action":"雨滴打中叶片","after":"木轮转动","sound":"叶片轻响"},
{"start":48,"end":96,"before":"木轮转动","action":"轮轴收绳提起小窗","after":"窗开","sound":"风声进入"}
]}
```

交付检查加 --final，在顶层 review 对象内为 audio、silent、together、audience 各填一条 {"frame":47,"note":"具体观察与复查结果"}。帧号从零开始。缺项先实际回看补证。检索本地案例元数据用 node scripts/astra-plan.mjs --search projects.json 关键词，支持数组或 projects 数组，只返回匹配编号和标题。

## 来源与操作

01 [systoai-design/astra-animation](https://github.com/systoai-design/astra-animation) — 连续运镜先画出角色、障碍与出口。用遮挡交接视线，出画后保持速度方向，转场必须改变角色处境。

02 [saphid/no-more-bells](https://github.com/saphid/no-more-bells) — 对照最近三片列出惯用开场、音色、高潮。逐项静音或删除，理解不受损的装饰直接舍弃。用物件自身的声音替换通用提示铃。

03 [SnapSnap-LLC/awesome-gpt-6-3-astra-storytelling](https://github.com/SnapSnap-LLC/awesome-gpt-6-3-astra-storytelling) — 把材料拆成可证事实、推断、虚构。每格写观众还想知道什么，下一格用行动回答。历史重建标出不确定处。

04 [codejunkie99/astra-motion-studio](https://github.com/codejunkie99/astra-motion-studio) — Canvas 用 frame / fps 驱动，固定随机种子，分离绘制与编码。乱序渲染同帧与顺序渲染比对，消除累积漂移。

05 [0xMulight/gpt63-blender-render-rules](https://github.com/0xMulight/gpt63-blender-render-rules) — 指定 Blender 时保存可编辑场景，按主体、环境、灯组拆分。先试最复杂帧和相邻运动，按每帧耗时估算总预算，超限先降预览采样。

06 [Tes-90/Cinematic-3D-Skill](https://github.com/Tes-90/Cinematic-3D-Skill) — 灰模先锁焦距和比例，再用掠射光检查倒角、粗糙度及接触阴影。移动机位验证反射与视差，穿帮就回到几何层修。

07 [alucardiox/astra-motion-studio](https://github.com/alucardiox/astra-motion-studio) — 发布片写清用户困境、唯一操作、可核验结果。录屏保留操作前后状态，去掉标志后仍应看得出功能。

08 [viewgum/gpt-6.3-video-script-skill](https://github.com/viewgum/gpt-6.3-video-script-skill) — 竖屏口播先选具体听众和一个疑问。大声试读计时，按换气切字幕，首句承诺在结尾用证据兑现。无对白作品改用可见动作。

09 [rhinorescuejason-cpu/astra-video-guard](https://github.com/rhinorescuejason-cpu/astra-video-guard) — 长素材先记录原始时间基、起始时间和旋转信息。用低清代理定位，按原片时间戳精切重编码，核对首尾帧及同步，保留母版。

10 [akashp1712/astra-av](https://github.com/akashp1712/astra-av) — 分别盲听、静音看、正常速度合看。记录声画事件时间差、遮词和误读，修后重播相同区间。没有实际监听就标待听。

11 [flowith-ai/awesome-gpt-6.3-astra](https://github.com/flowith-ai/awesome-gpt-6.3-astra) — 跨类别找三个案例，分别取因果、空间和节奏关系。换主体和结局后独立设计，禁止把浏览量当成质量得分。

12 [SnapSnap-LLC/awesome-gpt-6-3-astra-videos](https://github.com/SnapSnap-LLC/awesome-gpt-6-3-astra-videos) — 产品演示选一个可复现任务。先录完整成功路径，再压缩等待，保留触发和完成反馈，模拟界面明确标注。

13 [Fangx-AI/fx-promo](https://github.com/Fangx-AI/fx-promo) — 跨行业比较同一卖点的视觉证据。挑一个本行业少见、仍可实拍验证的动作，删掉无证据的形容词。

14 [thaddeushackz/the-ai-video-editor](https://github.com/thaddeushackz/the-ai-video-editor) — 提取音乐起音和语句边界，拟合到帧。只让关键碰撞对齐强拍，另做一次延迟落点的对照版，听辨哪版更有张力。

15 [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) — HTML 分层保留可编辑字轨、素材轨和动画轨。等待字体与图片加载后按时间定位，测窄屏换行、遮挡和透明边缘。

16 [rhinorescuejason-cpu/ai-video-agent-skills](https://github.com/rhinorescuejason-cpu/ai-video-agent-skills) — 粗筛关键帧后补看运动前后与音频，避免漏掉一闪而过的动作。导出复查帧率、声道、响度、黑帧和字幕安全区。

17 [pritzvi/astra-video-workflow](https://github.com/pritzvi/astra-video-workflow) — 参考片只提炼节奏与任务关系。在新题材中分别安排实拍、表演与精确屏幕合成，逐项确认素材使用范围。

18 [SnapSnap-LLC/awesome-storytelling-skills](https://github.com/SnapSnap-LLC/awesome-storytelling-skills) — 讲解片把因果拆成可操作实验。先让观众预测，改变一个变量，保持同机位重演并揭示差异。

19 [motionvideohq/awesome-gpt-6-astra-motion-design](https://github.com/motionvideohq/awesome-gpt-6-astra-motion-design) — 分解动效为预备、主运动、余动。每段只保留一个视觉重心，比较线性和缓动版本，确认速度变化对应质量或意图。
