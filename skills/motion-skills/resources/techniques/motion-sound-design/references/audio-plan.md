# Render local audio from the shared event clock

Use `scripts/audio-plan.py` to place existing recordings and sound assets against the film's production events. It resolves the selected attack or stressed word inside each retained clip, applies declared gains and fades, and produces a stereo float PCM WAV. It uses Python 3 standard libraries, FFmpeg and FFprobe; it downloads no assets and generates no speech.

## Files and commands

Keep the production plan, mix decisions, source recordings and generated media in the film project. Run from this skill's package root, using the actual paths returned by the director's resolver:

```bash
python3 scripts/audio-plan.py compile \
  --plan /absolute/project/plan.json --mix /absolute/project/mix.json

python3 scripts/audio-plan.py render \
  --plan /absolute/project/plan.json --mix /absolute/project/mix.json \
  --out /absolute/project/mix.wav

python3 scripts/audio-plan.py inspect --media /absolute/project/final.mp4
```

`compile` prints a JSON schedule without opening media or requiring FFmpeg. `render` probes source audio, rejects missing or short material, and creates a new `.wav` file. An existing output is preserved; choose another filename after revising a mix. `inspect` measures the first audio stream of the actual encoded deliverable. Missing audio or a failed measurement exits nonzero.

The helper checks the sound portion of the shared production-plan schema. Use the director's production-plan compiler separately when the complete shot, text and video contract must also be validated. Sound assets remain local; relative paths resolve from the mix file's directory, independent of the command's working directory.

## Shared plan

Times are seconds. `events[].at` is the visible or semantic action; `sound_cues[].asset_anchor` is the selected attack or stressed syllable measured from the **retained clip's start**, after `trim_start`. `offset` expresses an intentional lead or lag. Resolve placement with:

```text
clip_start = event.at + offset - asset_anchor
audible_anchor = clip_start + asset_anchor
clip_end = clip_start + duration
```

The retained clip must fit inside the film. Its anchor must fall inside its duration. A zero-duration cue with a zero anchor remains a scheduling marker and receives no source; a renderer needs at least one positive-duration cue. A forbidden audio policy rejects sound cues. Intentional silence between clips remains empty.

This small neutral plan is a timing study. Author the real film's events and scene structure from its content.

```json
{
  "schema_version": 1,
  "video": {
    "width": 1280,
    "height": 720,
    "fps": 30,
    "duration": 3,
    "audio": "required"
  },
  "shots": [
    {
      "id": "study",
      "start": 0,
      "end": 3,
      "purpose": "Show the transition from movement to a settled state",
      "focal_subject": "An authored abstract form",
      "camera_reason": "A fixed view keeps the contact point readable"
    }
  ],
  "events": [{"id": "settle", "at": 1.5, "kind": "contact"}],
  "sound_cues": [
    {
      "id": "contact-sound",
      "event": "settle",
      "offset": 0,
      "asset_anchor": 0.12,
      "duration": 0.7
    }
  ],
  "text": []
}
```

The clip starts at 1.38 seconds, its selected attack arrives at 1.5 seconds, and its retained tail ends at 2.08 seconds. This relationship also supports a voice recording: choose the semantic stress as the asset anchor and retain its natural lead-in and release.

## Mix manifest

Map each positive-duration cue to exactly one local source. Repeat a source path under different cue IDs when using distinct excerpts; never repeat a cue ID. `duration` comes from the shared plan, so the mix contains no independent timeline.

```json
{
  "schema_version": 1,
  "sample_rate": 48000,
  "master_gain_db": -3,
  "sources": [
    {
      "cue": "contact-sound",
      "path": "recordings/contact.wav",
      "trim_start": 0.4,
      "gain_db": -6,
      "fade_in": 0.005,
      "fade_out": 0.08
    }
  ]
}
```

Replace the example path with a recording or licensed asset that belongs to the current project. The example levels are study choices, with no claim that they suit another mix.

| Field | Meaning |
| --- | --- |
| `sample_rate` | Output samples per second; defaults to 48000; accepts integer values from 8000 through 192000 |
| `master_gain_db` | Explicit gain after summing all cues; defaults to 0 |
| `sources[].cue` | Exact ID from the plan's positive-duration sound cues |
| `path` | Local audio file; use an absolute path or resolve relative to the mix file |
| `trim_start` | Seconds removed before the retained clip; defaults to 0 |
| `gain_db` | Gain applied to this retained clip; defaults to 0 |
| `fade_in`, `fade_out` | Linear amplitude fade durations in seconds; default to 0 and may not overlap |

For this example the original asset's selected attack occurs at 0.52 seconds: a 0.4-second trim plus the 0.12-second asset anchor. Measure that point from the actual recording. File starts, silence and breath are not interchangeable with the audible event.

All numeric fields reject booleans and nonfinite numbers. IDs must be unique. The compiler rejects missing and unused sources, out-of-film intervals, invalid anchors and overlapping fades. It accepts numeric frame rates or ratios such as `"30000/1001"` without snapping speech to whole video frames.

## Rendering behavior

The renderer resets decoded timestamps, resamples audio, converts it to stereo, trims by sample count and applies the declared gain and linear fades. It delays all channels together in samples, sums cues with normalization disabled, then pads or trims the mix to the film's rounded sample count. FFmpeg's channel conversion handles mono sources; an already mixed surround file should be prepared as an intentional stereo mix before use.

The schedule reports `start_sample`, `sample_count`, `source_start_sample` and `anchor_error_ms`. Sample boundaries round to the nearest output sample; small rounding differences can remain between an event's real-valued timestamp and the sampled anchor. Inspect the resulting attack in the export whenever frame-accurate synchronization matters.

Source coverage is checked against the first audio stream's probed duration with a one-output-sample tolerance. Sources without usable audio duration metadata must first be decoded to PCM WAV. For compressed sources, audition the retained tail and verify the encoded delivery because encoder delay and padding can differ from a file's presentation duration.

The float WAV preserves over-range sums for inspection. It is an intermediate mix, and can exceed full scale: the helper does not normalize, compress, limit, choose a platform loudness target, or certify delivery readiness. Revise gains and dynamics deliberately, then measure the actual delivery encode. Use the project's audio editor for selective ducking, equalization, performance edits, time stretching or spatial processing; this helper implements the declared cue placement and simple level envelope.

## Measurement and listening

`inspect` reports input integrated loudness, true peak, loudness range, metadata and an over-zero true-peak flag. It uses FFmpeg `loudnorm` input statistics while discarding the processed output. It does not replace or alter the input file. A silent or below-gate measurement uses JSON `null` for unavailable values; `digital_silence` is based on the peak measurement, not on integrated loudness alone.

For two-channel media, check `mono_fold_down.windows` before playing the mix on a phone. Each one-second window compares the mean power of the two channels with the power of their average `(L+R)/2`. Times start at decoded sample zero. The last window includes only the remaining samples. Other channel counts return `mono_fold_down: null`.

A positive `loss_db` measures the drop in RMS level when summed to mono. Identical channels lose 0 dB. A signal in just one channel loses about 3 dB. If a nonzero pair sums to silence, `cancelled` is true and both mono level and loss are null. For silent input, `cancelled` is false and loss is null. Listen across large drops with the voice, music and effects isolated in turn. Check polarity, widening and delayed copies on the affected stem before changing gain. Brief losses can hide inside a window, and a steady music bed can hide a missing voice.

The report leaves intelligibility, pronunciation, sound alignment, mix balance and mono/mobile review as `not-reviewed`. Complete those judgments by listening to the encoded result. Short clips may have unavailable or unrepresentative integrated loudness and range; choose acceptance targets from the destination and brief instead of copying the example numbers.

## Executable verification

```bash
python3 -B -m unittest discover -s scripts -p 'test_audio_plan.py' -v
```

The tests generate temporary source audio and an encoded AAC film. They check attack alignment after a source trim, quiet gaps and release tails, exact output duration, preserved float headroom, invalid contracts, missing tracks, protected existing files and JSON-safe silence reports. Media tests require FFmpeg and FFprobe; a skipped media test is not an encoded-output pass.

## Official filter references

- [Sample trimming and timestamp reset](https://ffmpeg.org/ffmpeg-filters.html#atrim).
- [Sample-based channel delay](https://ffmpeg.org/ffmpeg-filters.html#adelay).
- [Explicit audio mixing](https://ffmpeg.org/ffmpeg-filters.html#amix).
- [Fade sample positions](https://ffmpeg.org/ffmpeg-filters.html#afade).
- [Loudness measurement fields](https://ffmpeg.org/ffmpeg-filters.html#loudnorm).
