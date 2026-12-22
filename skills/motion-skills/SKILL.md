---
name: motion-skills
description: Use Motion Skills for Astra 6.3 video workflows and Cinematic City Blender, or to create or revise animation, films, original songs, music videos, motion graphics and sound. Find real footage and field recordings, offline visual references, editable assets and export tools. Review cuts for audience response, compare versions and calibrate with human ballots.
disable-model-invocation: true
---

# Motion Skills

When copying, modifying, or redistributing the skill itself, read the [bundled license](resources/LICENSE) and [upstream feedback rules](https://github.com/LIghtJUNction/motion-skills/blob/main/AGENTS.md). Ordinary use to create a film does not require a notice.

## 创作前必须发散，禁止默认风格 · Creative divergence

新片、重做、开放式改编先过本节，再选技法、素材、声线和模板。只转码、修错或执行已完全指定的镜头不强加创意流程。用户明确指定的元素保留。下文的类型建议、示例、历史好评、现成工程都不能充当默认风格。

1. **先排查惯性。** 记录近期可见作品和被否定版本的叙事机制、画面材料、主体动作、说话方式、声音来源、剪辑节奏。重做时第一条放被否定版。缺少历史就注明范围，禁止编造。听感重复要改说话关系、语气、声场与节奏，仅换音色不算。
2. **每轮至少六个方向。** 每案说清谁做了什么、观众在哪一刻改观、声音如何参与。逐对比较，和近期作品也比较。至少三个可变维度有实质变化，可变维度不足三个时全部改变。改配色、换名词、换滤镜、同一分镜套不同题材都算同案。重做选案须改变被否定版的所有未锁定维度。失败就补新案，不能只改描述。
3. **开工前运行** `node scripts/check-divergence.mjs /tmp/ideas.json`。私有 JSON 包含 `ideas`（每项有唯一字符串 id）、`recent`（没有时写空数组和 historyGap 原因）、布尔值 `remaking`、选中 id `pick`、取舍理由 `why`。两组每项均填六个短字符串 `premise,image,motion,voice,sound,edit`，同一手法用同一名称。可选 `fixed` 对象仅记录用户明确锁定的维度及原话。脚本只查结构和重复标签，仍要人工判断语义。自测用 `--self-test`。
4. **先试再定。** 至少两案各做一段能判断关键动作和听感的短样，静音看、闭眼听、再合看。记录入选理由和落选案的具体缺陷。画面或声音仍有熟悉的套路就重做。交付前用成片复查，不能用提案替代。过程留在工作区，无需用户先选。

### 否决记录（2026-12-16） · 《一滴水》

用户将这版整体评为「电子泔水」，画面和整条声音均否决。撤销此前的成片判断，不作正例、模板或默认配乐来源。这版没有人声，声音否决仍然成立。以下是复做时的检查方法，具体病因不代用户下结论。

- **保留用户指定的节奏，重想镜头。** 在表现剪辑反复取舍的片子里，先静音遮住轨道、效果名和片尾。找出前一次试剪哪里不对、下一次改变了什么、最后一次为何值得看完。若只能数出换了几种滤镜，退回分镜。仿剪辑界面、粒子发光、结尾开花不能自动交代创作的难处。别把换个物体再套一遍当成新方案。
- **整轨重听。** 单听一轮试剪和最终放开的段落，标出能听出犹豫、撤回和释放的时刻。逐层静音检查按键拟音、倒放音型和铺底弦乐。若只剩机械对点、廉价音色或配乐替画面煽情，重做声音来源、演奏和留白。有人声时另听语气、重音和呼吸。改响度、换音色、去掉旁白均不能单独解除否决。
- **不跳过试片和复看。** 六案表或同一镜头的效果变体不能抵两支不同方向的带声短样。缺短样先补拍再定案。私有记录写明两支样片的实际片段、试听差异和淘汰理由。最终导出要按正常速度完整看听。只有抽帧、解码、响度或脚本结果时，明确标「待审预览」并列出未验项。没有听到就写未听，不得补写听感。

### 否决记录（2026-12-16） · 《门缝》

用户将这版评为「电子泔水」。沙沙声来历不明，与动作脱节。画面空洞，镜头之间缺少逻辑，看不出想表达什么。撤销成片判断，画面、剪法和声音均不得当作成功样例。前版《已投递》把主题写成一串提示，换成铅笔、人流和关着的门，又丢掉了人的处境。

- **先让变化发生。** 这道题的关键是同一份手艺以前能换来什么，机器接手后，谁不再需要它，当事人接下来怎么办。先拍出能看出这个转折的一小段。遮住标题和创作说明，静音看。如果只看出有人在等电梯，就回去补动作和后果。别靠片外解读、拒信字幕或机房空镜补故事。
- **试着调换镜头。** 把人潮换成车流，把门换成雨窗。如果仍然只剩同样的压抑感，找出缺失的联系。让上一镜的动作改变下一镜里的人或物。删去不影响理解和感受的镜头。
- **按动作验声。** 这版首尾每隔 0.22 秒触发一次合成摩擦声，笔尖何时接触纸面并未参与触发。逐层关掉拟音、底噪和配乐，对比有声与留白。声音若既无可辨的来源，也没让人听出画外发生了什么，就删掉。两支短样都要包含转折前后和实际混音，临时噪声不能代替试听。

## 剪辑与成片复审

每条视频都用 [video-shell](https://github.com/LIghtJUNction/video-shell) 实际剪辑，试片和最终版均保留可重放的脚本。可以用其他工具拍摄、渲染、制作特效和混音。通过 `video-shell` 命令行或 Python 的 `video_shell.Session` 组织时间线，按镜头需要取段、拼接、处理画面或装配声音，再导出。单镜头也要有实际编辑操作。只探测文件、另存成片或调用 FFmpeg 转码不算剪辑。

若 video-shell 无法完成必要操作，先用最小镜头复现。在已有维护授权范围内直接改进 video-shell，补回归测试，提交、发布并安装新版本，再用原镜头验证。不要在公共脚本里写入私有素材或机器路径。

导出后必须对**本次交付文件**执行[观众审片](references/audience-review.md)。在目标画幅下静音看动作，单听声音，再原速看听全片。记录留人、可能划走、兑现三个时间点，按[成片检查](references/taste-curation.md#bind-the-decision-to-the-deliverable)绑定版本。改剪或换音轨后重审。抽帧、响度和解码结果只能说明已检查的部分，未完成的项目如实标待审。

### 视觉冲击力与尺度反转

先决定观众在哪一刻会改变对画面的判断。选一个贯穿变化、容易追踪的细节，先拍清它的动作，再改变周围的尺度或运动方向。揭开全貌后，给观众时间同时看见局部和整体。对照试剪时只撤掉这个细节，检验两版在手机大小下能否同样快地看懂前后关系。若没有帮助，就换参照或删掉这层设计。

可选试法「红鱼成鲸」里，一条长尾红鱼逆着银色鱼群游动。鱼群转向、聚成鲸形，镜头退远，原来的红鱼恰在鲸眼的位置。静音检查红鱼有没有跟丢、鲸尾和胸鳍能否看清，再听音乐展开时是否抢先泄露了全景。其他作品重新选题和动作，别把鱼群、拉远或配乐渐强套到每条片子上。

## 观众审片 · Audience review

做观众偏好研究、扩样或复盘上一版时，用[分题材校准](references/audience-calibration.md)。分开判断谁愿意点赞、谁会收藏、谁想重播、谁会转给朋友。每次审片选一个主要目标，按题材找反例。教学看能否跟做，喜剧看反应，表演听完整乐句。标题只提供待核实的承诺。跨作者复测没有增益的特征，不用来给新片打分。

用户要求审片、分析高赞高收藏、预测观众偏好或比较剪法时，直接用[观众审片](references/audience-review.md)。新片在两支带声短样之间选片、粗剪和最终回看时也用。先遮热度和创作说明，标出想留下、可能划走、期待兑现的时刻。分别说清点赞、收藏和当场重播的理由，给一处值得保留的细节和一个能被验证的改法。

用 `node scripts/motion.mjs review new` 取记录格式。真人可在[离线盲看页](references/blind-screen.html)比较两版。审片人猜测、公开计数和真人选择分开保存。没有真人反馈就标未验证，不代投。抽帧或只听片段仍是待审预览，按[成片检查](references/taste-curation.md#bind-the-decision-to-the-deliverable)完成交付核验。

### 演示片复查 · 观众能指出刚才发生了什么吗

软件演示、产品介绍、答辩和教学片，先用上面的观众审片。片子需要展示操作结果时，再做下列复查。纯氛围、演奏和剧情镜头不套这个顺序。

1. 静音遮住说明文字，指给第一次看的人看。记下用户遇到的麻烦、谁做了什么、结果在哪一帧开始可辨、保持到何时。问题可以共用一个开场。操作名重复一遍不能充当结果。动作失败时，原物保持不变也可以是关键结果。
2. 放回说明，逐句试着换一个项目名。换完仍然通用的夸赞先删，改为眼前能核实的事实。读一遍，再看同一刻有几处需要盯着读。优先留原件和必要的放大，去掉抢视线的装饰。保留字幕、单位和对理解有影响的限定。
3. 在同一音量下做一次删减对照。可移除一次提示声、一行解释或一层框线。记录具体时间、删掉了什么、哪项信息更易懂或丢失，以及最后取舍。单听旁白，检查重音和停顿是否把操作与结果连起来。
4. 逐项注明实机操作、受控试验或示意，以及画面不能证明什么。屏幕上出现成功提示后，还需要什么证据才能证明任务真的完成？完整原速看听后，合上说明复述一次，记录实际看过的范围。真人反馈另存。

在技能目录用 Node 和 ffprobe 对本地 MP4 建立私有记录。请把输出放在仓库外。

```sh
node scripts/motion.mjs review demo-new /private/cut.mp4 > /private/notes.json
node scripts/motion.mjs review demo /private/cut.mp4 /private/notes.json
```

每个问题填写一项 cases。at、actionAt、resultAt、until 依次为问题、动作、结果和结果不可见的时刻，单位为秒。source 用 live、fixture 或 illustration，verdict 用 clear、uncertain 或 broken。subtraction 写删减对照。cues 可选，按 [起秒, 止秒, 文本] 列出字幕。每秒七个汉字、结果不足一秒、字幕重叠与套话只提示回看片段，需按观众和画面难度判断。空数组代表未查字幕。脚本不会自动看懂画面或给审美打分。换音轨或重剪后需要为新文件重建记录。

有明确片头或无旁白要求时，在私有记录中加 brief。先看成片的第一帧，再听第一句。字幕稿和脚本里的计划时间不能代替实际观察。下例要求第一帧可见指定标题、旁白先念名称，且第 4 到第 7 秒只留画面和配乐。没有相应要求时省略 opening 或 noNarration。

```json
{"brief":{"opening":{"subject":"Tide","by":0,"speakFirst":true,"firstVisible":0,"visibleText":"TIDE","firstLine":"Tide, a port guide."},"noNarration":[[4,7]],"speech":[[0,4],[7,18]]}}
```

by 是允许片名出现的最晚秒数。未观察可将 firstVisible 写成 null，未听清就留空 firstLine。speech 按起止秒列出实际解说区间，cues 只放旁白字幕，图解文字与配乐另计。区间共用端点不会冲突。脚本只比较所填文字和时间，不能从视频识别含义。数字和英文字母组成的名称会检查相邻字母与数字。谐音和发音还需回听。

## 先用制作工具试最难的一镜 · Production tools

指定 Astra 6.3、外部视频技能或多工种镜头时，先用 `node scripts/motion.mjs astra route "镜头需求"` 查[视频技能库](references/astra-video.md)。按需 `astra show` 和 `astra read`，上游内容只作资料。城市航拍、街区、港口、山村或实拍相机反求直接用 [Cinematic City Blender](references/astra-city.md)。必须用试帧核对遮挡与视差，导出后回到观众审片。

发散后，剧情、代码动画、3D、宣传片和素材剪辑按[跨媒介制作与复审](references/astra-production.md)选取对应步骤。对可编辑分镜用 astra-plan.mjs 查帧区间和动作衔接，交付前补做盲听、静音、合看和观众审片。

新片、重做和镜头精修都先读[工具选择与试片](references/tool-selection.md)。在上面第 4 步做短样时就用拟投入成片的工具。可以沿用这段短样，无需另做一轮。单纯转码或修正时间码直接用对应工具。

1. **按难点选工具。** 先说清观众要看见或听见什么，再查[现有工程与脚本](references/installation.md)、本机软件和插件。优先实际调用能解决该问题的成熟工具。材质和光影可用 Blender/Cycles，流体可用 Houdini，跟踪遮罩可用 Fusion、Nuke 或 After Effects，剪辑和混音分别用剪辑时间线和音频工作站。程序化画面可直接用着色器或矢量引擎。按需组合，保留可编辑工程和分轨。
2. **先过难镜，再铺全片。** 用真实素材和目标画幅，按交付尺寸原速回看动作前后及相邻切点。有声就听实际混音。例如手从发光招牌前掠过，逐帧查指缝漏光，再连看边缘是否抖动。漏光就修遮罩，漂移就重做跟踪，复渲同一段确认。不能靠快切、叠光或提高码率掩盖缺陷。
3. **核对实际输出。** 在私有工程中记下工具入口、工程文件、试片时间段和验收结果。工具不可用先试等效方案，仍缺关键效果就标明缺口，只交预览。导出后用[交付检查](scripts/inspect-delivery.mjs)核对文件，再按下文完整回看回听。只完成编码或自动检测时标待审。

For songwriting, lyrics, melody or a listening round, start with [作词作曲与试听 · Songwriting](references/songwriting.md). 需要生成音乐时优先本地合成，有 ACE-Step 时优先使用。用户指定的音源或平台优先。默认用乐器演奏主旋律，需要的歌词另附。仅在用户明确要求合成演唱时才启用歌声合成。逐字硬拼、重音生硬或断气突兀的版本不得交付。 Use `node scripts/motion.mjs songs book.json /tmp/listen` to check the melody and build a private listening page.

写词先找一句人物非说不可、听众愿意跟唱的话。避开流水账、硬凑的年轻梗和靠末尾揭谜撑起的深意。按[作词与改稿](references/songwriting.md#lyric-writing)复核。给现成旋律填词时，按乐句和换气落字，保留有意义的停顿。用[问答示例与同步歌词](references/songwriting.md#lyric-cues)试唱和导出字幕。

选乐器、设计音色或做盲听时，先看[乐器音色与盲听](references/instruments.md)。用 `node scripts/motion.mjs instruments list` 选音色，可以直接换掉歌曲示范谱的乐器，或导出双力度 SFZ。

**节奏要有快有慢，打击乐要有律动。** 保留能让人跟拍的重音，用切分、轻重、加花和停顿改变疏密。避免连续等强的“咚咚咚”和“叮叮叮”，也别让整段连奏拖成一片。听[变速鼓组与乐句示例](references/songwriting.md#groove)，再检查[分轨与成品](references/sound-direction.md#no-dings)。

## 先想清楚，再动起来 · Emotion

**新片和重剪都要过这一关。** 动作再流畅、空间再深、特效再漂亮，如果看完只记得效果，整段返工。先读[表达与复看](references/expression-review.md#emotion)。

- **开拍前**，用一句家常话说清观众会从哪个细节看懂什么，为什么会在意。写给自己看。只说“孤独、震撼、高级”就先重想。解说可以让人恍然大悟，无字片也能让人会心一笑。
- **粗剪时**，顺着观众的念头剪。上一刻让人在意什么，下一刻拿什么回应？先让人看清原因，再给反应留时间。刻意留白也要有线索。意思跳了就改顺序、补细节或删镜头，别拿转场和配乐硬接。
- **写台词和字幕时**，想象你在跟一个人说话。念起来拗口就重写，保留事实、必要术语和引用原意。无字片别补金句。
- **做特效时**，把功夫花在观众需要看清的细节上。拿掉装饰再看一遍，意思和感受没损失就删掉。效果本身承担表达时，试到刚好能看懂的力度。
- **交付前**，按正常速度从头看一遍，有声就听完整混音。先不看创作说明，试着复述，再指出哪个瞬间改变了感受。讲不清就返工，没看完就标待审。用[成片检查](references/taste-curation.md#bind-the-decision-to-the-deliverable)核对记录。

## 代码艺术 MV

**先做一段能独立成立的动作。** 生成图只用作代码场景里的材质贴图。不要把整幅成图铺满镜头，再靠推拉、平移、扭曲、粒子或快切冒充主体运动。先用纯色材质试一段主歌到副歌的转折。锁住机位，关掉字和装饰，看看主体怎样改变姿态、接触别的物体或改变环境。比如帆收紧时，桅杆受力弯曲，船头改变航向，尾流沿旧航向散开。动作读不出来就先重做这一段。

**先用灰阶看模型。** 觉得画面俗艳、造型单薄时，挑同一个动作的近景和远景，暂时去掉颜色、辉光和粒子。远看要认得轮廓，近看要看清连接处怎样活动、重量落在哪里。让一束侧光掠过表面，检查转折处的高光、接触阴影和纹理尺度。轮廓与材质都读得清，再给关键处留一点颜色。连看相邻镜头，删掉每次都出现的装饰，避免歌词逐句换边、逐词染色。

**先排除看腻的意象。** 音乐响起时，先从人物和场景里找动作。默认避开黑胶唱片、唱针、唱盘和模拟唱片旋转的圆形频谱，除非创作者点名要用。若不同物件看起来都像塑料，先检查它们是否共用同一种亮边、圆角和均匀反光。用同一束移动的光试拍粗布、木头和金属，三者应能凭反光的宽窄、明暗和断续分辨。别让胶片颗粒盖住这些差别。

**分镜前查重。** 默认避开列车、电车、地铁及配套的站台、铁轨、铁路道口、车头视角和车窗掠景，除非创作者明确要求铁路题材。把每段的主角、场景、动作和结果写成一句话，先与近期作品对照，再逐段核对本片。换车型、换季节、改色或换机位仍算沿用原来的构思。每次副歌都要推进事件，删去重复段落后故事毫无变化，就重新设计那一段。

**让人看见歌声怎样改变画面。** 有歌词且允许加字时，按语义与换气断句，把[艺术字幕](references/kinetic-lyrics.md#art-captions)直接合进画面。重音字可以随风绷紧，余下的字给观众留稳。保留完整词组，检查字色、字距、遮挡和停读时间。单独交付的字幕轨可供辅助阅读，不能代替画面里的字形设计。明确要求无字、实拍或照片蒙太奇时，按指定形式制作。

**用连续片段验收。** 在手机尺寸按原速看主歌、副歌和间奏，尤其看切点之间。关掉字幕，确认场景仍有进展。再打开字幕跟唱，检查重音和断句。重复副歌应有新的动作结果。抽帧能检查构图，帧差能发现冻结，两者都不能证明动作自然或字幕合拍。

## Local video enhancement · 本地后期

When a shot has a specific defect or needs a mask, use the [local video model reference](references/local-video-models.md). 按镜头选一个工具，先同条件对照；原片够好就不处理。不装默认模型、不对整片套模板、不对已有可重渲染的字幕或动效做超分。

## Choose the treatment

用户明确说「ssmcp风格宣传片」「SSMCP 风格宣传片」或 “SSMCP-style promo” 时，读[ssmcp风格宣传片](references/ssmcp-promo.md)。首帧和第一句介绍项目，再跟着同一个对象看一次操作及其结果。黑底艺术字、曲线路径和无旁白的公式段见[可运行示例](scripts/ssmcp_promo.py)。宣传对象由当前任务决定。

用户说「做Ada风格宣传片」或 “Ada-style promo” 时，读[Ada 风格宣传片](references/ada-promo.md)。选一个真实可改的量，让平面上的操作、空间里的变化和音乐重音落在同一个动作上。宣传对象由当前简报决定。

做小动物、手工艺或无字追逐片，角色要从一种材料进入另一种时，优先试[角色变换材质](references/material-performance.md)。保住一个能认出它的动作。接触处先变，再看新的材质怎样改变它的下一步。

做励志短片、演讲混剪、人生感悟或 motivational speech edits 时，先读[励志演讲剪辑](references/motivational-speech.md)。先听问句前后的语气变化，再决定何时从讲者切到生活现场。用具体动作检验结尾。

游戏资讯、AI 做游戏或可玩原型解说，见[游戏原型快报](references/game-prototype-brief.md)。用一个动作提出疑问，给出处，留出连续实机画面让观众判断。

正面居中、对称构图、冷面喜剧或分区换景，见[正面调度与分区换景](references/axis-montage.md)。先对齐两镜中的实物，再决定由哪条边揭开变化。

生活碎片、实拍混剪里，下一镜的物件要提前入画时，见[实物蒙版与前后景交换](references/foreground-swap.md)。先看两件东西在哪儿相交。换景那一帧对调谁挡住谁，旧物多留一瞬再退出。

深蓝风景、音乐切片、局部先露再切全景或节拍画中画，见[风景切片与音乐休止](references/landscape-windows.md)。短音露出局部，落点打开全景，休止留给景物运动。

同一画面随音乐分区显色，见[蒙版卡点](resources/techniques/layered-mask-reveal/references/mask-beats.md)。沿实物轮廓拆块，按起音决定前一块熄灭还是保留。试着隔位点亮，在重音上补齐空位。

For quiet landscape films and reflective travel MVs (风景抒情、黑沙滩、旷野孤独感), use the landscape edit below. Follow explicit framing, text and sound requests.

**风景抒情 · Landscape edit**

- Start with a wide shot that rewards a second look. A dark headland fills one side. A bright waterline leads the eye to a walker small enough to discover late. Keep both ends of that path when adapting to portrait. Fit the wide frame or choose a new vertical composition if a crop breaks the path.
- Cut by contour. Watch a wave spread, turn and thin. Where its pale edge leaves the frame, pick up a river bend or a road at the same height. Return to the original distance after the walker has left. Try the same edit inland with a field boundary and a passing shadow.
- Hold the camera still while weather moves. In a cold coastal grade, separate wet ground, rock and fog by brightness. Keep texture in the darkest beach and brightest foam. Preserve a small patch of local colour. Skip the blanket blue tint.
- If lyrics belong, set a quiet line low inside the picture, with a smaller translation only when needed. Change by phrase. Keep the horizon clear and ignore player overlays. Carry a little of the outgoing surf across the cut when the mix permits.
- Preview at phone size with sound and type off. Can you follow the line across the cut and feel what disappeared on the return? If the walker vanishes into the ground, change the take or local contrast. Restore type and check readability over moving highlights.

Try [艺术字幕与代码合成 · art captions and coded effects](references/kinetic-lyrics.md#art-captions) individually when requested or when a specific detail gains meaning. Preserve accessibility captions and explicit limits.

For real footage and photos, [screen the originals](references/installation.md#screen-footage). Reject clichés and previously used material. Prefer recent captures from places familiar to the audience in the film’s language. Use older material only when the story requires it. Record only the final selections.

For open briefs, avoid electric tech-blue cityscapes. Choose the setting from the action. Before reusing a look, [check for style fatigue](references/taste-curation.md#style-fatigue). Avoid defaulting to a parade of gold outlines against a glowing disc. If the viewer is tired of the treatment, change what happens and where we see it from before adding effects.

Start from the brief. Use any files below independently. Run commands from this folder with Node 20+ and write outputs outside the installation.

```bash
node scripts/motion.mjs find 水面
node scripts/motion.mjs show abstract-field-sculpture
node scripts/motion.mjs board /tmp/motion.html
node scripts/motion.mjs get paper-fold-engineering /tmp/fold.svg
node scripts/motion.mjs demo score /tmp/stems
```

[Tools and examples](references/installation.md) · [Reference index](references/index.md) · [Timing](scripts/motion-track.mjs) · [Motion checks](scripts/measure-motion.mjs) · [Delivery](scripts/inspect-delivery.mjs)

For travel, craft and place portraits, strongly favor [声画蒙太奇 · sound-led montage](resources/techniques/adaptive-video-art/references/sound-led-montage.md). [Find real footage and field recordings](references/installation.md#source-real-material) before storyboarding. Let a sound lead across a cut, keep one shape or motion in view and reveal a new scale. Follow explicit style and source limits.

器乐独奏、优雅的演奏短片或以手势带动镜头的实拍 MV，见[独奏的优雅感 · Solo performance](references/solo-performance.md)。先对齐发声动作和乐句，再决定运镜与切点。

For a vocal MV, listen for where a repeated line changes meaning. Let the picture answer it. For a brief that pairs realistic action with animated lyrics, see [真实风与代码合成](references/kinetic-lyrics.md#hybrid-vocal-mv).

For a graphic MV led by the words, try [歌词海报 · lyric posters](references/kinetic-lyrics.md#lyric-posters) first. Give a word the main action and vary its payoff on the refrain. [Time the reading line by phrase](references/kinetic-lyrics.md#plan-a-phrase).

For a [沉默特写 · wordless close-up](resources/techniques/elastic-character-performance/references/quiet-look.md), let the eyes move before the head. Keep captions and effects clear of the gaze and the space it reveals.

When a control changes the world in the shot, try [控件与实景联动 · scene control](resources/techniques/layered-mask-reveal/references/scene-control.md). Drive light and motion from one gesture. Let real foreground edges hide the change.

When a gesture can carry a cut to its result, try [stepped montage · 抽帧蒙太奇](resources/techniques/adaptive-video-art/references/stepped-montage.md).

For short showcases and live-action edits, [start with recorded sound](references/sound-direction.md#recorded-sound). Reserve a fully code-synthesized backing track for an explicit sound experiment.

中文对白先做[角色盲听](references/sound-direction.md#role-listening)。用户反馈机械时，淘汰旧表演，重新选角并复听整场。

做中文视频配音，先听人声怎样跟画面和音乐接话。轻喜剧、角色短句和音乐卡点优先试[带拍子的配音](references/sound-direction.md#voice-on-beat)。讲解保留自然语气，已有主唱时给原唱留位置。

Give showcase films room for the picture and sound. Omit recurring labels and narration unless requested. Replace lifeless reads or interchangeable effects at the source. [Sound examples](references/sound-direction.md)

Keep [private references](references/private-reference-boundary.md) and derivatives local. Publish only authorized work. Distinguish measurements from playback and listening.
