# 本补充的验证记录

基线：`8f9d4341b85084beac4893d7311b8042baf1b29a`（2026-12-11 克隆时的 main，交接前再核对 origin/main 一致）。独立目录，无覆盖既有文件，无修改核心 SKILL、README、catalog、package.json 或锁文件。

已执行：

- `node --test skills/motion-skills/references/director-cases/smoke.test.mjs`：4/4 通过。检查结果不提前、避障、固定支点、预测停顿、减少动态最终状态、无外部素材的 SVG CLI、Canvas 入口契约。
- `node skills/motion-skills/references/director-cases/study.mjs --svg /tmp/director-cases.svg`：成功；12 个静态时间切片，文件留云端 `/tmp`，不提交媒体。
- `npm run render -- --scene skills/motion-skills/references/director-cases/study.mjs --duration 8 --width 640 --height 360 --fps 24 --output /tmp/director-cases.mp4`：通过用户实际渲染入口成功；FFprobe 核验 H.264、640×360、24/1 fps、192 帧、8 秒；无声音轨。未安装依赖。
- 从实际编码片每秒抽 4 帧，共 32 帧检查：因果例保留输入及上下支路；预测例先停后走下路；圆与软垫接触；归档例三张卡片在格口闭合前到位。一次检查发现初版因果例斜穿轨道，已改成沿轨道的分段路径，重新执行 smoke、渲染、抽帧检查。
- `npm run validate`：通过（45 skills、catalog、templates、local links、Git media hygiene）。`git diff --check`：通过。

这些不是成片导演验收：静态抽帧不能证明正常速度的节奏、连贯表演或观众惊奇；完整正常速度播放、首看人类反应仍 pending。没有声音，因此没有配音与混音审听结论。四段连放仅为接口 smoke，没有要求将其做成正式影片。

公开资料范围与限制：官方 docs/代码许可证已核对 Motion Canvas MIT、Trust CC0、Ant Design MIT、Ant Motion 根仓库 MIT；Blender 源码 COPYING 确认 GPL。Blender 官方发布及制作分类目录可读，部分 Studio 项目/花絮页面无法打开，订阅项目未读取，未推断其内容或资产授权。未观看参考影片全片，也未复制或下载任何参考媒体。正文的时长、形变和构图均为原创试验参数，不是原作测量。

离线兜底：SVG CLI 不依赖渲染包；smoke 不访问网络。完整仓库 render 仍依赖仓库已有 Canvas 包、FFmpeg 与字体；本环境均可用，不保证仅安装单入口 skill 的机器具备它们。工具表只是可选评估建议，未安装、未集成或执行第三方工具。
