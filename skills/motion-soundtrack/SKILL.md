---
name: motion-soundtrack
description: Compose music and effects from notes and timed events. Render editable stereo stems.
---

# Motion Soundtrack · 配乐与分轨

**License / 许可:** [Current terms](MOTION-SKILLS-LICENSE) · [Prior MIT grants](MOTION-SKILLS-LICENSE-MIT). Read the current terms before downstream modification or redistribution.

Let a bowed note continue through a cut, then leave room for a latch falling shut. Edit score.example.json and run `node scripts/render-score.mjs assets/score.example.json score` to write stereo stems. Check the mix by ear.

禁止用“叮叮叮”做旋律、卡点或转场。渲染器会拒绝铃音和连续的高音短击。按报错中的时间与音符 ID 改写乐句，可改用连弓音色、低音或留白。导出后还要复听外部音源和混音。

**Assets**　[score.example.json](assets/score.example.json) · [Vector](assets/templates/reference.svg)

**Code**　[render-score.mjs](scripts/render-score.mjs)

**Notes**　[Mixing](references/mixing.md) · [Score contract](references/score-contract.md)
