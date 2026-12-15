# Score contract

`render-score.mjs` reads authored cue data and writes `<prefix>.music.wav`, `<prefix>.sfx.wav`, `<prefix>.mix.wav` and `<prefix>.report.json`. PCM is 16-bit stereo. The helper has no package dependencies and does not fetch media.

## Top level

| Field | Meaning |
| --- | --- |
| `duration` | Positive output seconds, at most 600; must match a supplied production plan |
| `sampleRate` | Integer samples per second, 8000–96000; default 48000 |
| `tempoBpm` | Positive quarter-note tempo, required when any cue uses `beat` |
| `beatOffset` | Optional nonnegative seconds before beat zero |
| `seed` | Optional integer for deterministic noise; changing it does not create a new composition |
| `peakDb` | Maximum sample peak between −24 and −1 dBFS, default −3; gain is attenuation-only |
| `fadeIn`, `fadeOut` | Edge fades in seconds, default 0.02 and 0.12; fit inside duration |
| `events` | Standalone `{id, at}` event list; omit when supplying `--plan` |
| `voiceWindows` | `{start, end, duckDb, attack, release}` intervals, attenuation of music only; defaults −10 dB, 0.08 s, 0.20 s |
| `cues` | Nonempty list of authored musical notes and sound effects |

The shared plan needs `video.duration`, `video.audio` and an `events` array with unique `{id, at}` entries. The director's full plan compiler validates its other fields. This helper checks only the audio-relevant contract and rejects `video.audio: "forbidden"`.

## Cue

Each cue requires a unique `id`, `stem` (`music` or `sfx`), `voice`, positive `duration`, explicit `gainDb` (−96 through 0), and exactly one onset:

- `at`: absolute seconds;
- `beat`: zero-based quarter-note position, resolved using `tempoBpm` and `beatOffset`;
- `event`: a known semantic event ID, plus optional `offset` in seconds.

`offset` is valid only with an event. A cue starts at or after zero and its complete envelope must fit inside the output. Use an explicit cue before an event for a longer musical preparation. The report records resolved cue times, so picture and sound schedules can be compared without guessing from note indices.

| Voice | Authoring use |
| --- | --- |
| `sine` | Pure sustained tone; restrained bass or harmonic bed |
| `triangle` | Soft harmonic tone with a finite band-limited partial sum |
| `pluck` | Decaying pitched articulation |
| `bowed` | Sustained harmonic guide with gentle vibrato and a soft onset |
| `noise` | Filtered noise texture or short material accent |
| `brush` | Sustained filtered friction with slowly changing pressure. Shape its envelope to follow the gesture. Default cutoff 1400 Hz. |
| `thud` | A brief surface contact over a low, damped noise band. Default cutoff 320 Hz and decay up to 55 ms. |
| `kick` | Descending sinusoidal contact; supply its initial pitch |

All pitched voices require an explicit nonempty `notes` array of MIDI values (0–127, fractional values permitted). Omit `notes` for `noise`, `brush` and `thud`. The two material voices reject pitched notes. Their noise is repeatable for a given score seed and cue ID. Pitches must remain below Nyquist; high bowed and triangle harmonics above Nyquist are omitted. This is basic additive synthesis, not a claim to reproduce an acoustic instrument.

Optional fields are `pan` (−1 left to +1 right), `attack` and `release` (seconds, sum no longer than duration), `decay` (positive seconds for decaying voices), and `cutoffHz` (noise low-pass cutoff below Nyquist). Equal-power panning changes gain across channels; it does not change event time or the evidence represented on screen.

Voice windows attenuate the music before narration starts and restore it after narration ends. Overlapping windows use the strongest attenuation, not additive ducking. The helper does not load or mix narration itself; measure the complete mix after adding the actual speech file.

## Reject repeated dings

The renderer rejects the former `bell` voice. Rewrite ringing cues with `bowed`, a low bass line, friction or silence. The songbook uses `bowed` for its guide and preserves lyric timing.

Compilation stops before writing audio when three or more bright attacks form a run across music and effects. The error lists resolved times and cue IDs. This check includes `pluck` from MIDI 60 and short `sine` or `triangle` notes from MIDI 69 with attacks up to 40 ms and durations up to 0.5 s. Onsets less than 40 ms from the first layer count once. A gap over one second starts a new run. Successful reports retain an empty `repeatedAccents` list.

Listen for the same pattern in external recordings, layered effects, delay repeats and the encoded mix. A clean score check cannot certify those sources.

## Output interpretation

Music and effects receive the same final attenuation factor, calculated from the unducked mix and both stems. This also bounds every attenuated music level, so adding a voice window does not change effects gain. Their floating-point sum equals the mix before independent 16-bit rounding. Empty stems are intentionally silent and identified in the report. `samplePeakDb`, RMS and non-silent boundaries describe the actual quantized PCM16 signal; neither peak nor RMS is LUFS or a true-peak estimate. The report always leaves `listeningReview` pending for a separate playback review.
