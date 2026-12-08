# Action sound, music and silence

## Give each sound a cause

Identify the physical or semantic event before choosing an asset. Contact, friction, acceleration, release, selection and completion have different jobs. Select a sound vocabulary from the current subject's behavior and desired interpretation; do not map one fashionable effect to every camera move.

Shape a cue through preparation, action and release. Preparation can be a subtle rise, a texture, a narrowing rhythm or a withdrawal of sound. The main action needs a readable attack or change. The release establishes weight, material and space through its decay. Use only the phases the passage needs.

Use relationships rather than fixed recipes. A light elastic object may invite a brief soft attack and a changing tone; a heavy mechanism may need a slower body and a more defined contact. These are choices to audition, not claims about how every material sounds. Stylized cues should retain a clear relationship to the event.

## Align the audible anchor

Mark the sound's real attack, useful inflection or other chosen landmark in the source. A library asset may begin with silence, a sweep or low-level texture. A spoken anchor may be the stress inside a word. Align the chosen landmark to the visual event, not the file header.

When a source is trimmed, measure both the trim point and the audible landmark against the same source clock, then subtract the trim start to obtain `asset_anchor` relative to the retained clip. Subtract this retained lead-in from the desired event time to obtain placement. Re-measure after time stretching or a new performance. Keep the project's event ID so a later visual timing change propagates deliberately.

Decide whether the sound leads, coincides with or follows the picture. A buildup can arrive early while its main attack meets contact. A sound bridge can continue across a cut without implying a new event. Declare these relationships rather than treating all nonzero offsets as errors.

For crisp impacts, inspect neighboring frames and listen at full speed. Slow playback helps locate a mismatch but changes the perceived rhythm. Check the encoded export after the editor has applied its timing and codec behavior.

## Compose music as a passage

Choose music for its phrase structure, energy contour, instrumentation and available space for speech. BPM describes pulse; it does not prescribe the film's argument. Action may follow the music, oppose it or remain independent where that communicates better.

Preserve continuity over ordinary picture cuts. When restructuring music, cut at a musically meaningful point or build a transition from suitable material. Audition the join for harmony, pulse, ambience and phrase direction. A crossfade can smooth an amplitude boundary while still producing an awkward musical join.

Use repeated motifs to connect repeated meaning. Change the arrangement when the idea develops, and leave minor actions unaccented. If every event has the same emphasis, reduce the number of cues before increasing the loudness of the important ones.

## Develop sound within a held shot

A continuous shot can contain its own audio progression. Keep a stable bed across small actions when continuity supports the scene, then develop selected aspects of its sound: texture, register, rhythmic density, spectral balance or spatial extent. Tie the progression to the idea or material behavior being presented. A fixed camera does not prescribe slow or sparse audio.

Choose which small actions deserve an accent and which should remain inside the continuous passage. Let an independent pulse provide structure when that serves the concept, without assigning a hit to every visible motion. Conversely, preserve a subtle soundtrack when increased density would distract from the subject. The decision follows the film's communication job.

Record each continuous change as an editable decision: the affected layer, interval, parameter, start and end state, curve and communication purpose. Reuse a semantic event ID where the change has a visual anchor; a continuous passage does not need a fabricated contact event for every control point. Keep gain, spectral changes and spatial changes separate so their contribution can be compared.

Choose a production approach from the source material:

| Intended change | Possible implementation | What to check |
| --- | --- | --- |
| Reveal detail gradually | Open a suitable filter on one layer, or introduce a brighter source or part | Compare at similar playback level; check whether the subject becomes clearer or the sound becomes harsh |
| Increase scale or breadth | Add independently varying material, or automate a spatial effect return | Keep essential information stable; inspect mono balance and hear the intended device |
| Make a passage more active | Vary articulation, note density or supporting layer entries | Preserve phrase direction and avoid assigning an effect to each visual microaction |
| Let a held image finish | Reduce selected layers and let the intended release complete | Check the final encoded tail and decide whether the end is a fade, a phrase ending or a designed cut |

Choose only changes that serve this film. Preserve the editable audio session or automation notes, render processed stems in the selected audio tool, and place those stems with the audio-plan helper. Its current renderer applies explicit clip gain and entrance/exit fades; it does not execute filter, arrangement or stereo automation from a manifest.

When studying a reference, separate observed sound development from a proposed way to recreate it. Compare level, spectral balance and stereo relationships independently, and level-match audible alternatives before selecting one. Changes in band energy or onset density can locate useful moments; they do not identify the original instruments, stems or processing chain. Use [reference analysis](reference-analysis.md) to compare the full passage, its event correspondences and the evidence behind a proposed method.

## Design the quiet intervals

Treat silence as an authored event. Specify its start, end, affected layers and whether a previous decay continues. A brief withdrawal before a major action can clarify its onset; a longer reduction can allow comprehension or reset attention. Select its length by the passage and listening, not a collection-wide rule.

Distinguish full silence from a quieter texture or a music-only pause. Preserve purposeful quiet when using silence detectors or speech cleanup. Prevent accidental clicks at edits with appropriate fades, and audition the boundary; do not erase a useful attack with an automatic fade applied everywhere.

Let the closing cue finish. Keep the last readable image long enough for its meaning and the intended release, or deliberately design a hard cut. Check that a short export, an audio file boundary or a convenience duration option has not cut the tail unexpectedly.

## Build an editable mix

Keep speech, music, action effects and ambience on separate stems or buses. Name them by their role and keep source selections, trims, automation and processing editable. Do not bake every layer into one file before deciding the balance.

Establish foreground and headroom before master processing. Gain, arrangement and selective spectral space should serve clarity. Use compression or limiting for a specific control problem, then audition the consequences. A louder mix is not automatically a stronger mix.

Keep essential information stable in mono and the intended speaker context. A moving object may justify panning, but it need not traverse the full stereo field. Compare stereo and a mono fold-down for disappearing cues, changed balance or an unstable voice; retain spatial effects only when they survive the actual delivery needs.

Measure loudness and true peak against the project's chosen delivery targets. The [FFmpeg filter documentation](https://ffmpeg.org/ffmpeg-filters.html#loudnorm) describes loudness normalization, while [ebur128](https://ffmpeg.org/ffmpeg-filters.html#ebur128) provides loudness analysis and optional true-peak measurement. Select parameters explicitly and inspect the actual output. Neither the software's defaults nor another film's measurements define this film's target.

## Action-led exercise

For a wordless soft-material transformation, let deformation, release and settling carry the sound. Begin with a restrained texture, allow a brief withdrawal as the shape reaches maximum tension, and place a small resonant release on the actual change of state. Let the decay taper while the final form settles. Omit narration and a continuous beat if they weaken the material's rhythm.

This exercise tests an action-led structure. Recompose the source vocabulary, cue density and tail around the material. Reusing the speech-led exercise's music and merely removing its narrator would not demonstrate a distinct sound concept.
