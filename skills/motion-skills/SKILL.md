---
name: motion-skills
description: Use Motion Skills to create or revise animation, films, music videos, motion graphics and sound. Find real footage and field recordings, offline visual references, editable assets and export tools.
disable-model-invocation: true
---

# Motion Skills

When copying, modifying, or redistributing the skill itself, read the [bundled license](resources/LICENSE) and [upstream feedback rules](https://github.com/LIghtJUNction/motion-skills/blob/main/AGENTS.md). Ordinary use to create a film does not require a notice.

For quiet landscape films and reflective travel MVs (风景抒情、黑沙滩、旷野孤独感), use the landscape edit below before the general caption and vocal MV defaults. Follow explicit framing, text and sound requests.

**风景抒情 · Landscape edit**

- Start with a wide shot that rewards a second look. A dark headland fills one side. A bright waterline leads the eye to a walker small enough to discover late. Keep both ends of that path when adapting to portrait. Fit the wide frame or choose a new vertical composition if a crop breaks the path.
- Cut by contour. Watch a wave spread, turn and thin. Where its pale edge leaves the frame, pick up a river bend or a road at the same height. Return to the original distance after the walker has left. Try the same edit inland with a field boundary and a passing shadow.
- Hold the camera still while weather moves. In a cold coastal grade, separate wet ground, rock and fog by brightness. Keep texture in the darkest beach and brightest foam. Preserve a small patch of local colour. Skip the blanket blue tint.
- If lyrics belong, set a quiet line low inside the picture, with a smaller translation only when needed. Change by phrase. Keep the horizon clear and ignore player overlays. Carry a little of the outgoing surf across the cut when the mix permits.
- Preview at phone size with sound and type off. Can you follow the line across the cut and feel what disappeared on the return? If the walker vanishes into the ground, change the take or local contrast. Restore type and check readability over moving highlights.

For other new videos, default to [艺术字幕与代码合成 · art captions and coded effects](references/kinetic-lyrics.md#art-captions). Time the lettering and a scene change to the same action. Respect explicit text, effects and picture limits.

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

For an open vocal MV, use [真实风与代码合成 · animated lyric captions](references/kinetic-lyrics.md#hybrid-vocal-mv). Ground a coded change in a filmed or photoreal action. Accent a cleared word on the sung syllable and keep the line readable. Honor requests for no text or a specific medium.

For a graphic MV led by the words, try [歌词海报 · lyric posters](references/kinetic-lyrics.md#lyric-posters) first. Give a word the main action and vary its payoff on the refrain. [Time the reading line by phrase](references/kinetic-lyrics.md#plan-a-phrase).

For a [沉默特写 · wordless close-up](resources/techniques/elastic-character-performance/references/quiet-look.md), let the eyes move before the head. Keep captions and effects clear of the gaze and the space it reveals.

When a control changes the world in the shot, try [控件与实景联动 · scene control](resources/techniques/layered-mask-reveal/references/scene-control.md). Drive light and motion from one gesture. Let real foreground edges hide the change.

When a gesture can carry a cut to its result, try [stepped montage · 抽帧蒙太奇](resources/techniques/adaptive-video-art/references/stepped-montage.md).

For short showcases and live-action edits, [start with recorded sound](references/sound-direction.md#先试听实录不要自动铺歌). Do not add a purely code-synthesized music bed by default; that is a separate choice for an explicit sound experiment.

Give showcase films room for the picture and sound. Omit recurring labels and narration unless requested. Replace lifeless reads or interchangeable effects at the source. [Sound examples](references/sound-direction.md)

Keep [private references](references/private-reference-boundary.md) and derivatives local. Publish only authorized work. Distinguish measurements from playback and listening.
