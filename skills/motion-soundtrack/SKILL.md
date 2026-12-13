---
name: motion-soundtrack
description: Compose original music, material sound and interaction cues for motion films from a shared event timeline. Use when a film needs a soundtrack, rhythmic editing, sound accents, a continuous material atmosphere or music beneath narration. Design the motif, phrase structure and sound palette for the subject; preserve useful silence and readable visual holds, including contemplative scores for reflective subtitle films.
---

# Motion Soundtrack

Make the viewer hear the same cause, change and resolution that the picture explains. Author the musical idea for the current subject before choosing sounds. A complete soundtrack can combine music, material ambience, discrete effects and voice; decide which layers actually help.

Reject effects that give every action the same weak tap or sweep. Play the decisive action with the music off. Rebuild the contact and its aftermath from the subject's motion. Then vary the arrangement around the turn so the payoff survives at low volume. Preserve intentional restraint. Never disguise a rejected read, cue or loop by changing only tempo, pitch or level.

## Establish the sound brief

1. Inspect the actual media streams. A silent reference supplies visual timing only. Record separately what was heard, measured and proposed; a waveform cannot identify an instrument, spoken wording or a song.
2. Name the subject's action and emotional direction. Choose the musical density, tonal center or deliberate non-tonal treatment, phrase lengths, acoustic scale, texture and ending. Write an original motif or use a track whose license covers the intended release.
3. Audition the action without a pitched accent. Try a sustained line across several changes, a single material gesture or a rest. Avoid repeated bell tones, high plucks and short sine notes as routine punctuation for cuts, reveals and endings. Keep intentional music, requested signals and audible story clues.
4. Preserve source licenses in the product project. Keep reference music, extracted waveforms and recognizable melodies out of reusable packages. Synthesized demonstration stems are original sound-design studies, not recordings of physical materials.

## Compose around a reflective argument

For 哲理配乐 or a reflective subtitle film, read [reflective scoring](../motion-sound-design/references/reflective-scoring.md). Author the motif, development and quiet intervals for its concrete question. Let a phrase continue across ordinary subtitle changes; recompose around necessary reading time and preserve a separate thinking interval at the landing. Select instruments and emotional stance for the subject instead of treating slow piano or minor harmony as a preset.

## Share the picture's clock

Use seconds for semantic events and samples for audio. Define events such as contact, parameter arrival, representation completion and rupture in the same plan used by the scene. Sound cues reference those event IDs. Put musical notes on an authored tempo grid only where the idea benefits from meter; do not quantize evidence or shorten reading holds to meet a beat.

Mark each cue as an anticipation, contact, response or tail. Align a contact transient with the visible event; give an anticipation an explicit negative offset. A soft pad's attack can precede its perceived accent. Keep the intended onset and audible accent distinct during playback review.

When retiming captured slow motion, map source time to delivery time explicitly. Stretch ambience or replace it with authored sound; do not assume a slowed recording's pitch and transients remain appropriate. Keep musical time independent unless the brief calls for a tempo change.

## Compose and render

Read [the score contract](references/score-contract.md) for cue timing, voices, gain and narration windows. The dependency-free helper renders stereo PCM music and effects stems plus their mix:

```bash
node scripts/render-score.mjs /absolute/project/score.json /absolute/project/audio/score --plan /absolute/project/plan.json
```

The plan is optional for a standalone score. With a plan, use its duration and event list as the authority; a competing score event list is rejected. The helper accepts the director's raw or compiled plan, rejects an audio-forbidden plan and creates no voice narration. Use [Motion Sound Design](../motion-sound-design/SKILL.md) when narration or recorded clips must join the generated music; its audio-plan helper handles trims and audible anchors.

The helper supplies oscillators, envelopes and a deterministic noise source. It supplies no default melody, arrangement, genre or reference recording. Author every note, rest, accent and tail. Use a DAW, recorded material or an authorized music service when a brief needs acoustic performance beyond these synthesis primitives.

Use [the small editable score](assets/score.example.json) to learn the input shape. Replace its musical content and time structure for each film. Its `brush` describes friction and its `thud` carries weight. Neither belongs on every transition. The [neutral stem study](assets/templates/reference.svg) illustrates overlapping layers and rests, not a shot order.

## Mix for the message

- Keep voice understandable. Mark actual voice intervals and attenuate only the music bed with smooth attack/release; review consonants, breaths and pauses in the real mix. Add the voice stem afterward with adequate headroom.
- Give material effects a different role from music. Use a short contact, a changing continuous texture or a decaying aftermath where the action warrants it. Avoid adding the same whoosh to every cut.
- Start conservatively with gain. The helper preserves relative stem levels and only attenuates a mix that exceeds its declared sample-peak ceiling; it never boosts quiet material to full scale. Sample-peak headroom is distinct from loudness and reconstructed true peak.
- Leave space after a release. A film may resolve through sound continuing under a stable picture. Keep all authored tails inside the delivery duration; do not hide accidental truncation behind export trimming.

Follow [mixing and delivery](references/mixing.md) for loudness measurement, two-pass normalization and encoded-audio inspection. Choose delivery targets from the destination and brief; any illustrative target is a project decision, not a universal platform requirement.

## Validate the finished result

1. Check cue references, total duration, stem timing, sample rate, stereo channels, fades and peak statistics. Render twice only when determinism is a concrete requirement.
2. Inspect the encoded video for its actual audio stream, audible duration and measured loudness/true peak. Re-measure after encoding or normalization.
3. Review any `repeatedAccents` passages in the score report with both stems on. Remove redundant attacks or carry one sound through the action. Play the entire film with sound and inspect dense cues, reading rests, the ending and a quiet playback level. Check the mix in mono when spatial separation carries information.
4. Report signal checks and listening separately. Keep listening marked pending if playback was unavailable; never describe measurements as having heard the film.

Omit a soundtrack when the brief requires silence. Avoid musical scoring of real alerts, safety demonstrations or measurement recordings when it would mask the evidence. Preserve the original evidence track and add explanation separately where appropriate.

## Completion

Deliver the score source, editable stems and the requested encoded film. Keep generated audio/video outside Git. A README GIF remains silent; link it to a sound-enabled video or release page for listening. Confirm the published target and state which visual, signal and listening checks actually ran.
