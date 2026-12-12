---
name: motion-sound-design
description: Design product-specific video voiceover, character dialogue, comic exchanges, short vocal phrases, rhythmic voice material, aligned captions, music, foley, tactile material releases and deliberate silence when asked to add sound, 配音, 旁白, 卡通对话, 音效模拟说话, 拟声配音, nonverbal character chatter, 喜剧配声, 科普解说, 字幕, 音效, 配乐, study reference soundtracks, direct contemplative music for subtitle collages, or improve audiovisual timing. Build sound around semantic events and the actual performance, align an audible landmark rather than the file boundary, vary material envelopes, develop continuous passages, and mix separate stems. Distinguish measured output checks from listening review and adapt every sound palette and rhythm to the subject.
---

# Motion Sound Design

Give sound a communication job before selecting a voice, music track or effect. Work from an edited film, animatic or explicit production timeline. For an early brief, establish its semantic events with the visual author before placing clips.

## Keep reference sound private

Analyze a private reference locally. Keep its recordings, excerpts, stems, transcripts, subtitles, voice characteristics tied to a person, source paths and timing reports private. Do not upload them to speech, cloning, transcription or generation services, or include them in public demos and review packs. Publish general sound roles, event relationships and fresh prompts only within the task's scope; author new sound from separately authorized inputs.

## Choose the foreground

Leave routine cuts, text reveals and confirmations unaccented by default. For a sequence of similar actions, try one changing texture across the gesture or let the music continue alone. Keep a bell or alert when its identity matters to the action or the user requests it. Check for a repeated “叮叮叮” effect across music and effects together, even when the notes or instruments differ.

Read the audience, intended viewing context, actual product behavior, delivery format and available recordings. Decide which layer carries each passage:

| Foreground | Communication job | Supporting choices |
| --- | --- | --- |
| Voice | Explain a relationship that the image alone leaves unclear | Sparse effects; music makes room for words |
| Action sound | Make contact, movement, state changes or material behavior legible | Selective accents; enough quiet to distinguish events |
| Music | Carry a larger emotional or editorial progression | Phrase-aware cuts; effects mark only useful exceptions |
| Silence or ambience | Allow anticipation, reading, scale or reflection | Preserve a deliberate space instead of filling every gap |

Foreground can change over time. A film need not use every layer. Omit this skill for an intentionally silent deliverable; omit narration when it merely repeats readable text or explains an already clear action. Preserve an existing approved soundtrack when the task only concerns packaging or publication.

## Let sound effects speak

For 音效模拟说话, 拟声配音 and comic exchanges without spoken words, use [nonverbal character dialogue](references/chatter.md) and the [offline renderer](scripts/chatter.py). For this owner's playful character scenes, audition this option first when dialogue is wanted and the voice is open. Perform entire turns with shaped bursts, contrasting answers and pauses. Drive the mouth and listener reactions from the same sample clock. Keep speech synthesis off this path. Preserve explicit spoken, silent and music-only choices.

## Generate spoken lines with Voicebox

For new narration, dubbing, character dialogue or short spoken cues, use [Voicebox](references/voicebox.md) by default. Run [the local speech helper](scripts/voicebox.py) once per take. Keep approved recordings and honor specific provider requests. Leave speech out when the brief calls only for music, effects, captions or silence.

For casting, use the [voice catalogue](assets/voice-catalog.json) and [casting helper](scripts/voice_cast.py) to shortlist contrasting voices in the target language. Carry an approved voice across scenes. Check the same line in context before choosing a new role.

For natural Chinese delivery, read [Mandarin direction and connected A/B auditions](references/natural-mandarin-direction.md). Use its offline record gate to keep unmeasured timings and unheard takes pending; the gate does not synthesize speech or validate listening claims.

### When a performance sounds artificial

Play one uninterrupted thought at the original pitch and speed. Give the listener the dry recording first, then the same passage with the scene at a comparable level. If the dry take already sounds read aloud, change the delivery or cast. Move captions and cuts to follow the new take. Keep a timing draft labeled as a draft until its delivery has been heard.

If the dry voice works, mute every voice source and listen to the remaining tracks. Check effects returns, transitions and music for reversed speech, stretched syllables and repeated tails. Keep vocal effects on a separate track so a dialogue mute can remove them too. Bring layers back one at a time. For intimate dialogue, start with a clean voice and room tone. Use the mechanical sound of the action itself for a rewind. Reserve vocal transformations for a deliberate performance choice.

## Visual showcase default: no explanatory voice

When voice performance is the product, start with a short scene that changes meaning with the delivery. For example, audition the same line as reassurance and as a warning. Keep the framing stable long enough to hear the change. For this owner, avoid inferring a children's comedy, mascot cast or dance routine from the number of voices or a lively score. Follow an explicit character brief when present.

For a spectacle promo, default to action sound, music and deliberate quiet, with no explanatory narration or subtitle layer. Use [the director's spectacle standards](../motion-skills/references/spectacle-promos.md). A request to show every audio method does not justify continuous explanation; the latest request to remove voice takes precedence. Record an exclusion honestly instead of claiming that a waveform or label demonstrated a voice performance.

If a brief still explicitly requires speech, give it a concrete dramatic or informational job. Use short, situational, conversational language with natural stress and room around it. Remove generic manifesto lines and narration that describes an already visible action. A shorter poetic slogan is still a slogan. Read the copy aloud and audition the selected take; a voice preset or speaking-rate setting cannot make stiff writing conversational.

Text used artistically, captions explicitly requested or otherwise required by the actual brief, and narration for an actual educational brief retain their separate roles. Do not invent an educational purpose to retain a rejected promo's explanation layer.

## Compose Strudel effects for a voice scene

For Strudel, strudel.cc or a request for live-coded sound, follow [the Strudel workflow](references/strudel.md). Start with one audible action. Render separate effects and music from the editable scores, then align the local cast and review the encoded mix. Keep a clean performance before arranging a multi-voice relay.

## Build the sound concept

1. State what the audience must hear or understand. Separate real captured behavior from illustrative sound. A fictional confirmation sound must not imply a real product notification.
2. Compare plausible sound directions against the subject. Change the source materials, dramatic progression, spatial behavior and relationship to speech; changing the instrument over the same cue pattern is insufficient. Transfer useful sound-action relationships separately from the new dramatic premise. Check whether accents, withdrawals and resolutions still reproduce a reference's story beat for beat after instruments and assets are renamed.
3. Choose a small sound vocabulary with meaningful variation. Assign it to actions or semantic roles, not to arbitrary scene numbers. A new cut does not automatically need a whoosh, impact or music restart.
4. Define focal priority, recurring motifs, moments of restraint and the ending. Reuse a motif only when the same idea returns. Evolve its timing or texture when the idea changes.
5. Analyze references with [the reference-analysis method](references/reference-analysis.md): preserve a common presentation clock, inspect both continuous development and discrete events, and record matched and unmatched sound/picture changes. Separate viewed, measured, heard and inferred observations. Transfer the relationship that serves the new subject.

Read [material actions and optional voice](references/material-action-voice.md) for removal, tension, closure and contact passages with distinct material envelopes and optional narration. Read [voiceover](references/voiceover.md) for spoken delivery, [short phrases and rhythmic voice](references/rhythmic-voice.md) for selecting a vocal role and editing original recordings, [sound design](references/sound-design.md) for action cues and continuous passages, [the reference-audio report](references/reference-audio.md) for local level, spectral and stereo measurements, [the audio-plan contract](references/audio-plan.md) for cue rendering, and [listening review](references/listening-review.md) for acceptance. The [neutral timing study](assets/templates/reference.svg) illustrates event and audio-anchor relationships; it prescribes no film structure.

For contact, UI transients, sparse space and intentional quiet, read the [action sound lab](references/action-sound-lab.zh-CN.md). Its original standard-library fixture feeds this existing mixer; it supplies no default cue sequence or accepted sound palette.

## Score a reflective text-led film

For 哲理配乐, subtitle collages or a contemplative essay, read [reflective scoring](references/reflective-scoring.md). Choose the emotional stance and attention changes from the actual argument. Keep musical phrasing, readable holds and thinking pauses distinct; compare muted and audible playback. A still reference supplies no original soundtrack evidence. Use `motion-soundtrack` for original composition and preserve the complete speech caption track when speech exists.

## Voice characters in a scene

Read [character dialogue](references/character-dialogue.md) for playful exchanges, fictional conversations and comic reversals. Direct each line as an intention toward another actor, select actual takes before locking picture, and share line IDs and measured speech intervals with character performance. Preserve purposeful reply gaps, readable captions and listener reactions; keep music and effects clear of the words carrying the joke. Requested dialogue is part of the performance and is distinct from explanatory showcase narration.

## Narration and captions for an explanation

Read [explainer voice direction](references/explainer-voice.md) when speech carries scientific, educational or evidence-led reasoning. Pilot the hardest terminology, direct complete thoughts, select the take and verify its phrase boundaries and semantic stresses before locking picture. Keep useful sentence pauses available for a camera handoff or a comprehension hold.

Use [narration captions](references/narration-captions.md) to export already-aligned complete speech as SRT and WebVTT, with separate display copy and readable intervals. It preserves supplied times and line breaks, checks invalid intervals and reports project-specific reading warnings. It does not generate speech, infer word times or perform listening review. Re-align after editing the voice.

## Share semantic events with the picture

For repeated opening, peeling or release actions, read [repeated material actions](references/repeated-material-actions.md). Keep preparation, the dominant release, material residue and rest separately editable. Change attack shape, texture and decay with the action; an equal-interval picture sequence does not require a generic beat or a new impact on every cut. Supply an audio-capable study when sound is the learning target.

Use the project's visual event IDs and clock as the timing source. Record the frame or timestamp of the actual contact, completed transformation, spoken key word or fully readable title. Avoid maintaining a second handwritten copy of the event times.

For each cue, identify its purpose, source, retained source interval, audible anchor, intentional lead or delay, destination layer, gain, fade and tail. Measure the anchor in the actual edited or generated audio. The file start may contain silence, breath or a buildup.

Use seconds for source and timeline times; declare the output frame rate and sample rate. Measure `asset_anchor` from the beginning of the retained, trimmed clip:

```text
placement = event_time + intentional_offset - asset_anchor
```

A positive intentional offset places the audible anchor after the event. The anchor must remain inside the retained clip duration. If measuring against the original file, subtract its trim start before recording `asset_anchor`. If placement falls before the film or a meaningful tail runs beyond its end, redesign the timing or trim explicitly; do not silently clamp or truncate it.

Plan the preparation, main action and release independently. A sound may lead the picture to create expectation, meet an action exactly, or continue after a cut. State that intention so an intentional lead is distinguishable from an alignment mistake. Use frame-level targets for crisp contacts when appropriate; do not quantize natural speech or every musical event to video frames.

## Sound an interface performance

For sound accompanying a character's interface operation, read [performable interfaces](../spatial-interface-motion/references/performable-interface.md). Consume the same contact and state-change events as picture and align audible anchors with the intended cause. When an interface schedules later execution, distinguish editing from that execution; derive any timer, playhead and scheduled sound from the declared clock. If an action pauses execution or changes audible layers, define its effect on continuing events and tails. Choose musical development, quiet and reactions from the new action and story, without inheriting a reference's cue sequence as a template.

## Produce the layers

1. For narration, write a spoken script and pronunciation notes, record or generate complete phrases, select a natural performance, and align the picture to its actual timing. Record the selected voice ID and the controls used for each take.
2. For action sound, choose or make source material that serves the object's motion, material, scale and space. Shape the attack, body and tail. Keep a single clear foreground accent when several layers describe one event.
3. For music, place meaningful sections against the film's argument. Preserve musical continuity across ordinary cuts and microactions. Develop the necessary aspects of level, timbre, arrangement or space over a passage, recording editable automation and layer entries. Author transitions or edit at suitable phrase boundaries when the structure changes.
4. For silence, declare which layers withdraw, the interval and whether existing tails remain. A quiet interval can prepare an event or grant reading time. Do not automatically fill it or remove it as dead air.
5. Keep voice, music, effects and ambience separately editable until the mix is approved. Record source and reuse permission in the product project. Use an authorized recording or available preset voice; do not derive a person's cloned voice from a reference as an implicit part of this workflow.

For original note-based music and synthesized effects, use [Motion Soundtrack](../motion-soundtrack/SKILL.md), then feed its editable WAV stems into this audio-plan workflow. Keep both stages on the shared picture event clock.

A silent thumbnail, GIF, waveform or cue plan is not an audible demonstration. Keep recordings, rendered stems and previews in the product project or an ignored output directory, outside the reusable skill package.

## Mix around attention

Establish a readable foreground at modest playback volume, then add only necessary supporting layers. Make room around important words with arrangement and deliberate gain changes before applying heavy processing. Control intrusive transients without flattening every contrast.

Choose an output loudness and true-peak ceiling from the actual destination's current requirements, or document a project target when the destination has none. A normalization preset is an implementation setting, not a universal creative standard. Preserve intentional dynamic changes and silence.

Render, inspect and listen to the actual encoded delivery. Recheck after AAC or another delivery encoding, after retiming, and after any mix change that affects the reviewed passage. Check the final frame and complete tail instead of using an export option that hides a short audio source.

Use the [audio-plan helper](references/audio-plan.md) to compile shared cue times, render the supplied local audio assets and inspect media measurements. Follow its manifest contract for source trims and mix controls. For stereo delivery, replay the windows with cancellation or a large level drop in `mono_fold_down`. Check the foreground on a single speaker even if the overall loudness looks right.

## Acceptance and delivery

- **Meaning:** Explain which action, relationship or idea each foreground cue communicates. Remove decorative events that compete with the message.
- **Originality:** Compare the source vocabulary, cue density, progression and ending with recent accessible work. Rebuild repeated decisions lacking a subject-specific reason. Preserve requested sonic identity.
- **Technical:** Verify actual audio presence, duration, channels, peak/loudness measurements, cue bounds and deliberate quiet intervals. Validate the encoded output rather than only intermediate stems.
- **Listening:** Hear the complete export and difficult passages. Check pronunciation, speech comprehension, edit joins, cue timing, masking, fatigue, mono compatibility and the intended small-speaker context.
- **Evidence:** Mark each review as performed, failed or not reviewed. Automated checks do not establish listening quality. If audition is unavailable, complete measurable work and identify the remaining listening review without inventing an approval.
- **Owner decision:** Keep exact feedback separate from assistant diagnosis. Technical measurements and alignment passes cannot reverse a creative rejection; retain the failed scope and withdraw positive recommendation until a changed candidate has new evidence and review.

Deliver the actual requested media, editable cue data and stems when requested, pronunciation notes for narration, and a concise review record. Identify plans, synthetic timing studies and final performances accurately. Report a missing audio engine, recording or playback capability only when it materially limits the requested result.
