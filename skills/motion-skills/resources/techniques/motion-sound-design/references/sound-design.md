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
