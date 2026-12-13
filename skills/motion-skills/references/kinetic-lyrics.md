# Kinetic lyrics · 动态歌词

Keep a readable line through the sung phrase. Give one stressed word a physical job. For example, let a train pass through the gap between two letters. On the next refrain the gap closes behind the last carriage. Try a different material and camera for the next brief.

**中文断句**　先按听到的语义和呼吸分组。把量词跟前面的数词放在一起，动态助词跟着动词走。唱到重音再让关键词动。用手机大小回看，检查字形最密、人物经过和字幕离场的瞬间。

[One positive review](feedback/lyric-motion.json) supports trying this approach for a lyric-led MV. The viewer approved the whole film. Treat the specific design ideas above as hypotheses.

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
