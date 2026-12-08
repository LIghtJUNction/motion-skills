# 中文？拿捏！ — rejected visual direction

## Disposition: negative example

On 2026-12-09, the owner rejected this film's childish visual style and requested a new attempt using actual image assets and textures. Cute characters and anime remain acceptable directions. The [exact feedback and artifact record](../../skills/motion-skills/references/feedback/chinese-nailed-it.json) controls its disposition; the earlier sampled-frame review does not establish owner approval.

This source is retained for studying the failure. Do not recommend or promote the unchanged film as a successful character example. The observed combination of oversized animal heads, broad rounded outlines, cream-and-candy colors and lesson cards requires a different art direction, not a color-only revision.

A 32.6-second original cartoon dialogue made as a private review copy. A confident rabbit repeats an easy phrase, loses track of a tongue twister, and discovers a more suitable talent: being a reaction sticker. The fox remains calm throughout the exchange.

## Recorded construction

The reference supplied the conversational rhythm: confidence, an easy exchange, a sudden increase in difficulty, and a reaction. The cast, Chinese script, drawn assets, animation, music and action effects were authored for this example. The reference video, its avatar artwork and its audio are not included.

The rabbit uses the `zh-CN-XiaoyiNeural` preset and the fox uses `zh-CN-XiaoxiaoNeural`. Speech was synthesized with edge-tts 7.4.2 using punctuation and the service's rate/pitch controls. These are synthetic preset voices. The direction written beside a line describes the intended performance; it is not a guarantee that the speech service implements an emotion control.

## Shared timing

`timing.json` is the authored schedule. `audio/voice-lines.json` contains the script and voice choices. `audio/render_dialogue.py` produces independent takes, provider word boundaries and measured amplitude envelopes. `build-timeline.py` combines those inputs into `timeline.json` and `captions.srt`; picture and mixing consume that combined plan.

The mouth opening follows the actual audio envelope. Gaze, brows, expression, arms, ears, tail and reaction timing are authored separately. This is stylized mouth activity, not phoneme-level lip synchronization. The scene has deliberately authored camera cuts and action boundaries; changing the edit requires revising those scene boundaries alongside the shared schedule.

## Reproduce

Use the repository's installed Node dependencies, FFmpeg, a CJK font and a Python environment containing `requirements.txt`. Set `CJK_FONT_PATH` if Noto Sans CJK is installed elsewhere. Speech generation requires access to the service.

From the repository root:

```sh
python3 studio/chinese-nailed-it/audio/render_dialogue.py
python3 studio/chinese-nailed-it/build-timeline.py
python3 studio/chinese-nailed-it/audio/compose_mix.py
node studio/chinese-nailed-it/render.mjs --output dist/chinese-nailed-it.mp4
```

Generate a still without re-rendering the film:

```sh
node studio/chinese-nailed-it/render.mjs --still 22.3 --output dist/chinese-nailed-it.png
```

The render is 1080 × 1440 at 30 fps, with AAC stereo audio, visible Chinese captions and an additional selectable subtitle stream. Generated media stays outside source history. The per-line cache is tied to script and voice settings; a changed take must be measured again before picture is locked.

## Review record

The encoded reference copy contains 978 frames and 11 dialogue takes. Dialogue, music and effects remain separate stems. The measured AAC soundtrack was −16.03 LUFS with a −1.88 dBTP true peak. These are project measurements, not a platform requirement or a listening assessment.

An independent visual review inspected the opening, escalation, confusion and ending with samples spaced 0.25–0.5 seconds apart. The reviewed frames preserve character identity, readable Chinese text and the cause of the final joke. The closing line uses a separate caption background to remain legible over the costume.

Auditory review and real-time audiovisual playback were not performed in the production environment. The owner has now rejected its visual direction. Naturalness, pronunciation and the joke's audible timing remain unreviewed listening judgments; this visual feedback does not establish a new audio defect. See `review.json` for the exact evidence scope.
