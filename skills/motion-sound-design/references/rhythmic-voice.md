# Short phrases and rhythmic voice material

Decide what a voice contributes before recording or cutting it. The word “配音” may refer to spoken explanation, a brief vocal cue, vocal texture, action sound or the complete soundtrack. Inspect the reference's actual audio when possible; keep its voice role unresolved when only signal measurements are available.

## Select the vocal role

| Role | Keep recognizable | Editing approach |
| --- | --- | --- |
| Semantic narration | The complete argument and necessary terminology | Record coherent phrases; preserve natural stress and breathing |
| Short spoken cue | A brief thought, word or response | Keep a complete recognizable take, with room around its entrance |
| Melodic reply | One singable line and space to answer | Keep the lead intact and vary the return |
| Rhythmic vocal material | The intended identity or texture; any required words separately | Select syllables or breaths deliberately and place them as sound events |
| No voice | The action, music or deliberate quiet | Omit a voice track |

Use [voiceover](voiceover.md) for semantic narration. Choose rhythmic processing only when that role fits the film. A continuously explained technical argument usually benefits from intact speech. A short expressive passage may use a vocal fragment, but its required information must survive elsewhere.

For a visual spectacle promo, `No voice` is the default. Use the [spectacle standards](../../motion-skills/references/spectacle-promos.md) and [conversational copy guidance](voiceover.md). Keep a vocal cue or fragment only for an explicit need in the current brief. Repeated technique names, chopped slogans and decorative syllables do not bypass feedback asking for less speech. If a voice demonstration remains required, let the audible performance do the work; keep waveform diagrams and technique labels out of the promo.

<a id="melodic-reply"></a>
## 让听众接上后半句

拿一朵遇风展开的纸花试音。请演员先对朋友说“风一来，花就开”。再让他跟着低音轻轻点头，像明知道会发生什么，偏要等朋友自己看见。保留本来的声线，语气轻快，咬字认真。觉得好笑可以留一点气息，别先替观众笑。

1. **听稳了再进。** 先让低音和鼓把拍子立住。顺着一口气带过“风一”，把“来”送到重拍。唱的时候，咬清“开”的字头，韵腹撑住，快收声时再滑向尾音。跨两个音也只咬一次字。带拍念时按口语收尾，无需拖成长音。
2. **第二遍让人接。** 第一遍完整唱出前后句，在“开”字上展开第一层纸瓣。回到“风一来”，保留原来的起伏，把“花就开”稍微放晚，让听众有机会先接。等第二个“开”响起，整朵花才展开。连唱两遍，留住每次不同的吸气和收尾。若节拍在动，跟着当下的鼓点走，别把整段拉到同一速度。
3. **让伴奏接话。** 先每两拍轻拍一次，再试每拍一次。主唱保持从容，拍手或鼓给字头让位。没有现场反应就用乐器答一句或留空。最后一句收住，听完纸张抖开的声音再切。已有现场录音先保留真实的远近，别叠笑声或罐头掌声。
4. **关掉字幕听。** 单听人声能辨出“来”和“开”，合上伴奏能跟着接第二句。静音最后的答句，听听旁边的人能不能接上。若只记得音色，缩短前半句再试。若漏字，先移开撞在字头的鼓点。没人试接就注明未验证。

[《纸花》练习谱](../../motion-skills/assets/paper-flower.json)用 120 BPM 演示同一个回答晚一拍。从“来”字起音算到“开”字起音，第一遍隔 2 秒，第二遍隔 2.5 秒。给实际录音做字幕时，按[演唱时间轴](../../motion-skills/references/songwriting.md#lyric-cues)重新标字。把“花就开”单独起一行，用 ASS 在上句唱完时清屏。普通 LRC 只标行首，播放器可能持续显示到下一句。谱里的时值只供排练。在主技能目录导出试排字幕。

```sh
node scripts/lyric-cues.mjs assets/paper-flower.json paper-flower.ass
```

## Record a usable source

Write original words for the current subject, with a pronunciation dictionary for unfamiliar terms. Select an available authorized speaker or preset voice. Direct conversational distance, energy, important words and the release at the phrase end. Record complete phrases even when the final edit will select fragments; context gives usable consonants, vowels and natural endings.

Keep the original dry take, a selected intact performance and any processed derivative as separate project assets. Retain the selected voice identifier and supported generation controls when using a speech engine. Do not place unverified performance markup in text that the engine may speak aloud.

Listen to the source before selecting a fragment. Mark its trim boundaries, audible attack, vowel body and release. A waveform transient can locate a region for inspection, but does not identify a phoneme or semantic stress by itself.

## Shape attack, body and release

Use different processing decisions for different parts of a sound:

- Preserve enough of an initial consonant when the word must remain recognizable. Repeating only a vowel produces a different function from repeating an intact word.
- Use a short boundary fade to prevent an edit click where needed. Start small, then listen; a fade can erase the very attack that should align with the picture.
- Let a repeated fragment change in density, level, texture or spacing for a reason. Avoid identical stutters before every transition.
- Keep a clear phrase available when the viewer needs meaning. Place processed echoes or fragments around it, with deliberate foreground priority.
- Preserve the final release or design its cutoff explicitly. Do not rely on a short export or automatic trimming to decide the ending.

Prepare pitch, formant, time-stretch, filter or spatial processing in the available audio editor or supported engine, then render a new source stem. Treat pitch and formant as distinct controls where the tool supports them. Inspect the tool's actual options; the cue manifest supplies no such processing fields. Re-measure duration, trims and audible anchors after processing.

For an FFmpeg workflow, check the installed [rubberband filter](https://ffmpeg.org/ffmpeg-filters.html#rubberband) before using its supported tempo, pitch or formant controls; it requires a build with the corresponding library. [atrim](https://ffmpeg.org/ffmpeg-filters.html#atrim) and [afade](https://ffmpeg.org/ffmpeg-filters.html#afade) describe local trim and fade operations. These are available reconstruction choices, not evidence of how a reference was made.

## Place fragments on the shared clock

Use the existing [audio-plan helper](audio-plan.md). Give every retained excerpt its own cue ID, even when several excerpts share a source path. Set `trim_start` in the mix manifest and `asset_anchor` relative to the retained excerpt in the production plan. Resolve the audible anchor with the normal event-time equation; never align an entire file simply because its first sample is at zero.

For a repeated fragment, author distinct events or explicit offsets around one semantic event. Choose its count, spacing and duration from the performance. Check overlapping bodies and tails before summing them. The helper preserves over-range float values, so repeated overlapping copies require deliberate gain decisions and final encoded peak inspection.

Keep a candidate musical grid separate from the actual speech. A natural phrase can span subdivisions. A selected attack can meet an accent while the rest of the phrase stays unquantized. Sound can lead the image, continue through a cut or finish after a state change when the intention is recorded.

If original synthesized music is needed, use [motion soundtrack](../../motion-soundtrack/SKILL.md) and its declared `voiceWindows` to make space for intact speech. Measure those windows from the selected take. For an existing score, author a suitable gain envelope or arrangement in the audio editor; do not claim the cue-placement helper implements automatic ducking.

## Give the ending its own structure

Plan the final accent, withdrawal of rhythmic layers, remaining tail and last reading interval separately. A large closing action can be followed by a quieter held picture. Choose whether spectral balance or spatial treatment also changes, and audition that choice at matched levels. A measured decay does not identify the original processing chain.

## Review the finished mix

Listen without reading the script, then review difficult edits and the intended small-speaker/mono context. Confirm that required words are understandable, fragments serve the rhythm, and the music does not swell distractingly between syllables. Keep captions aligned to the final spoken meaning; expressive type may follow a different visual rhythm.

Record technical measurements, listening and creative acceptance independently. Without actual audition, deliver the authored cues and measurable checks with listening marked not reviewed. A synthetic tone tests scheduling; it does not stand in for a vocal performance.
