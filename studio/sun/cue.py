from pathlib import Path
# Editing marks, in seconds. One optional Chinese viewing guide.
entries=[
(0,'字标动效 · 图形蒙太奇','palette-led-montage'),
(1.5,'图底反转 · 圆形遮罩','figure-ground-inversion layered-mask-reveal'),
(2.78,'半调网点','halftone-focus-stage'),
(3.55,'折纸结构 · 径向开合','paper-fold-engineering'),
(5.8,'手绘抽帧 · 交互演示','cursor-led-ui-demo'),
(7.55,'滚动选择 · 图形接力','selection-reel-handoff'),
(9.1,'因果轨迹 · 圆周运动写出波形','causal-scan-trace'),
(11.1,'同步对照 · 双倍频率','synchronized-comparison'),
(13.1,'数据变形 · 采样点重新排布','representation-flow'),
(14.85,'三维点云 · 双轨缠绕','cinematic-point-cloud'),
(16.82,'轮廓对位 · 跨材质剪接','fable-promo'),
(18.08,'档案图解 · 追踪滚珠位置','archival-schematic subject-registered-overlays'),
(20.15,'制作过程 · 从线稿到金属','process-to-film'),
(21.65,'机械拆解 · 同轴分层','mechanical-assembly-choreography'),
(23.8,'零件归位 · 金属撞击声','motion-sound-design'),
(25.5,'微距摄影 · 焦点转移','scientific-macro-cinema'),
(27.5,'微距特写 · 金属刻度','context-detail-handoff'),
(29.5,'从滚珠细节回到整组轴承','context-detail-handoff'),
(31.5,'材质变化 · 外壳打开','material-event-cinema'),
(34,'连续飞行 · 远近视差','continuous-terrain-flight'),
(36.84,'绘画场景 · 色块与笔触','painterly-scene-motion'),
(39.72,'微缩景观 · 海岛升起','miniature-diorama'),
(42.43,'空间衔接 · 穿过石拱','continuous-terrain-flight'),
(44.55,'像素世界 · 多层卷轴','pixel-world-cinema'),
(47.56,'配乐变奏 · 合成器短音','motion-soundtrack'),
(50,'黏土定格 · 逐帧塑形','clay-stop-motion'),
(52.3,'角色表演 · 蓄力、挤压与回弹','elastic-character-performance'),
(55.5,'粉笔手绘 · 逐帧振翅','chalk-drawn-motion'),
(58.52,'复古电视 · 分色拖影','retro-broadcast-design'),
(60.43,'动作音效 · 放飞与回落','motion-sound-design'),
(62,'发光纤维 · 内部透光','luminous-fiber-volumes'),
(64.27,'纤维微距 · 表面与线束','fiber-macro-worlds'),
(65.65,'织物塑形 · 褶皱透光','fabric-light-sculpture'),
(67.8,'流场叠加 · 光沿经线传递','field-flow-overlay'),
(70,'参数曲线 · 从线到带','parametric-curve-anatomy'),
(72.18,'抽象曲面 · 缠绕与解结','abstract-field-sculpture'),
(74.7,'图标响应 · 从中心向外传播','reactive-icon-field'),
(76.48,'空间界面 · 焦点选择','spatial-interface-motion'),
(78.15,'图像地图 · 定位与推近','semantic-atlas-camera'),
(80,'视频再创作 · 径向折射','adaptive-video-art'),
(82.45,'图形蒙太奇 · 重组色彩','palette-led-montage'),
(84,'油墨字形 · 边缘洇开再收拢','ink-fluid-type'),
(85.52,'文字显现 · 字标定格','soft-type-reveals'),
(87.58,'','')]
def stamp(t):
 ms=round(t*1000)
 return f'00:{ms//60000:02}:{ms//1000%60:02},{ms%1000:03}'
captions='';idx=['# Motion Skills · 逐日','','88 秒，1920 × 1080，30 fps。音乐以每分钟 120 拍为基准。点开播放器的中文字幕可查看每段所用的技法。','','时间 | 画面与声音 | 对应技能','---|---|---']
for i,(t,cn,ids) in enumerate(entries[:-1]):
 end=entries[i+1][0]
 captions+=f'{i+1}\n{stamp(t)} --> {stamp(end)}\n{cn}\n\n'
 idx.append(f'{stamp(t)[3:11].replace(",",".")} | {cn} | '+', '.join(f'[{x}](https://github.com/LIghtJUNction/motion-skills/tree/baa61d6/skills/{x})' for x in ids.split()))
idx+=['','主技能 motion-skills 负责编排。其余 39 种视觉方法和 2 种声音方法可在上表中定位。视频展示的是用代码创作的画面。交互段是动画演示，机械、布料和流场采用示意模型。','','video-gif-preview 用于选取和编码无声预览。github-video-embed 和 create-motion-skill 分别用于仓库发布和创建新技能，本次没有执行这些操作。']
Path('Motion-Skills-Sun.zh-CN.srt').write_text(captions)
Path('Guide.md').write_text('\n'.join(idx)+'\n')
names=[(0,'字标与折纸'),(5800,'选择与波形'),(14250,'粒子双轨'),(18000,'机械日轮'),(34000,'海岬灯塔'),(44500,'像素日落'),(50000,'衔日之鸟'),(55500,'粉笔与彩色拖影'),(62000,'光纤与织物'),(70000,'曲线成结'),(74667,'回到灯塔'),(80000,'万花镜'),(83500,'Motion Skills'),(88000,'')]
with open('chapters.txt','w') as f:
 print(';FFMETADATA1\ntitle=Motion Skills · 逐日\nartist=LIghtJUNction',file=f)
 for i,(t,n) in enumerate(names[:-1]):
  print(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={t}\nEND={names[i+1][0]}\ntitle={n}',file=f)
print('distinct methods:',len({x for _,_,s in entries for x in s.split()}))
