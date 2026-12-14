# Art captions and kinetic lyrics · 艺术字幕与动态歌词

## Art captions

**新片默认有艺术字幕和代码合成。** 先选一个能听见或看见的变化，让它同时决定字何时出现、画面哪里发生变化。对白跟语气，获准使用的歌词跟乐句。没有人声时，用片名或一句原创短题字接住转折，给其余画面留白。别补假歌词、常驻角标或解说词。用户要求无字、无特效或锁定原画时分别遵守。

**让镜头带动字。** 例如印刷机吐出纸张，沿纸边写一道移动遮罩，先露出纸上的墨色，再用同一条边让题字的笔画短暂吃到反光。字的位置保持稳定。让前景挡住纸面上的光，别让它挡住读字的时间。低动态版用静止字形和局部明暗。参照[合成与遮挡](vfx-compositing/production.md)。

**用同一时钟合成。** 用下方 [captionCue](#plan-a-phrase) 测量排版，记录到 `plan.text`。下面是一行题字的 Canvas 示例。`frame` 是画面，`layer` 是同尺寸独立透明画布的 2D 上下文，二者都使用输出像素坐标。`edgeX` 来自纸边跟踪，丢失时传 `null`。用排版实测的字体和边界。每帧先画场景，再画字幕。

```js
import { compositeCaption } from './scripts/caption-cue.mjs';

function printTitle(frame, layer, cue, time, font, edgeX) {
  compositeCaption(frame, layer, cue, time, (ctx, { bounds, text }) => {
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eee6d6';
    ctx.fillText(text, bounds.x, bounds.y + bounds.height / 2);
  }, (ctx, { bounds }) => {
    if (!Number.isFinite(edgeX)) return;
    const r = bounds.height / 2;
    const light = ctx.createLinearGradient(edgeX - r, 0, edgeX + r, 0);
    light.addColorStop(0, 'rgba(255,255,255,0)');
    light.addColorStop(0.5, '#fff');
    light.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = light;
    ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  });
}
```

`compositeCaption` fades the layer only outside the reading hold. Omit the light callback for still ink. For multiline captions, draw the measured rows separately inside the type callback. At phone size, check the densest word, the brightest background and the whole reading hold. Hide the type and check the effect for slipping or spill.

## Kinetic lyrics

**选景**　先找出人物在副歌前后做了什么。开放命题避开[科技蓝与城市夜景的组合](feedback/blue-city.json)。重做时遮住字幕、褪去颜色，检查开场、副歌和结尾是否仍在重复旧场面。

Keep a readable line through the sung phrase. Give one stressed word a physical job. For example, let a train pass through the gap between two letters. On the next refrain the gap closes behind the last carriage. Try a different material and camera for the next brief.

**中文断句**　先按听到的语义和呼吸分组。把量词跟前面的数词放在一起，动态助词跟着动词走。唱到重音再让关键词动。用手机大小回看，检查字形最密、人物经过和字幕离场的瞬间。

[One positive review](feedback/lyric-motion.json) supports trying this approach for a lyric-led MV. The viewer approved the whole film. Treat the specific design ideas above as hypotheses.

**画面停格时**　[抽帧蒙太奇](../resources/techniques/adaptive-video-art/references/stepped-montage.md)可以在一句歌词中途换镜。让字幕跟着歌声走，在停格和转场之后再叠字。画面切黑时，仍按原来的位置和时间读完这一句。

## Hybrid vocal MV

**真实风与代码合成**　画风开放的人声 MV，先拿一句副歌试剪。找一段可用的[实拍镜头](../resources/techniques/adaptive-video-art/references/live-action-mv.md)或做一个写实镜头。挑一个看得见的动作，让代码生成的变化跟着它走。比如车窗起雾，手指擦过玻璃时，程序沿指尖轨迹露出窗外的灯。手经过灯光前面时要挡住光。跟踪丢失时收掉效果。

**歌词字幕特效**　按最终剪辑的人声核对获准使用的歌词。按乐句排好整行，重音只动一个词，换气时退场。上例可让擦出的光扫过重音词，其他字保持稳定。日语按实唱分组，长音延续亮色，别按字数平分时长。间奏留白，明确无字或纯器乐时跳过歌词。缺少可靠歌词时先保留时间点。

**试映**　在手机大小带声看同一句，比较静态字幕和动效版。读不完就缩短入场，别挤掉停读时间。关掉字幕再看，检查遮挡、运动方向、景深和光色。若合成层打滑，先修跟踪。参见[这次低分反馈](feedback/hybrid-lyric-mv.json)和[乐句计时](#plan-a-phrase)。

## Lyric posters

**歌词海报**　文字本身承担画面主体时，优先试这一版。先试黑墨、暖白纸色和一抹朱红。用大块明暗分开主体和背景，把最醒目的颜色留给重音。换题材时可以换色，保留明暗层次。

**让字接住镜头**　让一个粗体动词占满画面，沿着笔画或字腔把动作传下去。画面往深处冲时，留一个稳定的消失点，别让整行歌词也跟着打转。间奏可以撤字，让画面自己走。

**副歌再来时**　留住第一次的轮廓，换掉结果。比如唱到「合」时，让两扇船闸合拢。再唱到它时，闸门的竖缝变成水里摇晃的灯影，带出闸后的整排船灯。把最快的运动放在两次读字之间，给灯亮的瞬间留一拍。译文单独排在稳定的阅读区。

Use the `lyric-poster` goal for this direction. See the [lettering and camera example](../resources/techniques/soft-type-reveals/references/lyric-poster.md) and [compare the refrain](taste-curation.md#compare-lyric-posters). Keep quiet, text-free and performance-led treatments when requested.

## Plan a phrase

Use [captionCue](../scripts/caption-cue.mjs) to wrap **between** groups and add the resulting reading interval to [the production plan](production-plan.md). The renderer and the measurement callback must agree on font, size, letter spacing and line width. The example uses a Canvas 2D context with no added spacing. Load the actual fonts before measuring.

```js
import { captionCue } from './scripts/caption-cue.mjs';

const { rows, cue } = captionCue({
  id: 'platform', bounds: { x: 72, y: 96, width: 560, height: 210 },
  phrases: [
    { text: '末班车', at: 1, settle: 0.25 },
    { text: '穿过了', at: 1.3, settle: 0.16 },
    { text: '长夜', at: 1.8, settle: 0.3, accent: true },
  ],
  lineHeight: 102, exit: 4, fade: 0.2, min_hold: 1.5,
}, row => row.reduce((width, part) => {
  ctx.font = part.accent ? 'bold 90px serif' : '64px serif';
  return width + ctx.measureText(part.text).width;
}, 0));

plan.text.push(cue);
```

Draw the returned `rows` unchanged. Each group carries an absolute entrance time, `at`, and a duration, `settle`, until it stops obscuring the text. All times are seconds. Reading starts when the last group settles and ends when the fade begins. If the interval is short, simplify the entrance or extend the shot. If a group overflows, rephrase or redesign the layout before splitting a word.

Run the plan check, then watch the encoded section at normal speed with sound. The check can catch declared timing and bounds conflicts. Look for strokes lost against moving backgrounds and listen for the accent against the voice.
