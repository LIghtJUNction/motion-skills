# Measure a reference in sections

Use `scripts/reference-audio.py` when a reference develops over a held image or a long passage and whole-file loudness hides the progression. It reports level, spectral and stereo measurements separately. Listen afterward to interpret their narrative role.

```bash
python3 scripts/reference-audio.py \
  --media /absolute/project/reference.mp4 \
  --section-seconds 1 > /absolute/project/reference-audio.json
```

Run from the skill's package root. The helper requires Python 3, FFmpeg with `aspectralstats`, and FFprobe. It reads the first audio stream from a local file, supports mono and stereo, and makes no upload or source modification. Prepare an intentional downmix before analyzing multichannel material. Keep reference files and measurement reports in the project, outside the reusable skill package and Git history.

## Read the results

`sections` contains one record per requested interval, including a shorter final section. The requested interval rounds to an integral number of samples; `actual_section_seconds` and `section_samples` state the resulting resolution.

| Result | Meaning |
| --- | --- |
| `start_sample`, `end_sample`, `sample_count` | Exact decoded sample-frame interval, with an exclusive end; a stereo frame contains one sample from each channel |
| `start_seconds`, `end_seconds` | Sample counts divided by the reported sample rate |
| `rms`, `rms_dbfs` | Root-mean-square amplitude across every sample and channel in the section, with its dBFS equivalent |
| `sample_peak`, `sample_peak_dbfs` | Largest absolute decoded sample amplitude; this is a sample peak measurement |
| `digital_silence` | Every decoded sample in that section is exactly zero |
| `stereo.correlation` | Pearson correlation of the two channels after removing their means; `null` when either channel has no variance |
| `stereo.side_energy_fraction` | `Σ(L − R)² / [Σ(L − R)² + Σ(L + R)²]` over the section; equivalent to side energy divided by mid-plus-side energy; `null` for zero energy |
| `spectrum.centroid_hz_mean`, `spectrum.rolloff_hz_mean` | Equal averages of eligible, nonzero channel-window values emitted by FFmpeg |
| `spectrum.nonzero_channel_windows` | Number of channel-window values used; zero produces `null` frequency summaries |

`stereo` is `null` for mono. Zero-amplitude dB measurements are also `null`, accompanied by their linear zero values and silence flag. All output is finite JSON; missing measurements remain visibly missing.

Compare different measurements before proposing a production change. Rising RMS with stable frequency statistics indicates measured level growth. Rising frequency statistics at similar RMS indicates a change in spectral distribution. Correlation and side-energy changes describe the relationship between channels. These dimensions can vary together or independently. None identifies speech, instruments, beats, musical sections or a particular equalizer, reverb, filter or widening effect.

Stereo measurements describe a signal relationship, not perceived width. They also depend on channel balance and phase. An increased side-energy fraction can accompany decorrelation, a different arrangement, panning or phase opposition; use mono playback and listening to judge the actual result. Preserve the raw report when preparing a separately level-matched audition, so the comparison's processing does not replace the reference measurements.

## Respect the analysis clock

The analysis clock starts at **decoded sample zero**. `audio_stream.start_time` and `container.start_time` preserve the probe's original presentation metadata as separate fields. The helper resets analysis timestamps from sample counts; it does not add the stream offset to each section or claim that section zero equals video frame zero.

Codec delay, padding, edit lists and timestamp discontinuities can make decoded duration differ from presentation duration. `decoded_sample_count` and `decoded_duration_seconds` report what was actually decoded; probe durations remain separate. For precise sound-to-picture work, establish the mapping to the original media's presentation timestamps. Use each frame's presentation timestamp for variable-frame-rate video, then inspect adjacent frames and the audible event. Section summaries are too coarse to establish an exact attack or edit point.

## Understand frequency-window precision

The spectral pass uses a 2048-sample Hann window and a 1024-sample hop. The report states those settings explicitly. FFmpeg metadata timestamps are reset to the decoded-sample clock and assigned to the corresponding section.

A conservative full-window guard excludes metadata frames within 2048 samples of either section boundary. This avoids the analysis filter's warm-up and flush windows and reduces contamination from neighboring sections; it does not identify or trim codec delay and padding. At 48 kHz, the analysis window is about 42.7 ms and the hop about 21.3 ms. Short sections, silent sections and very short clips can therefore have no eligible spectral windows. Choose a longer section when investigating broad changes; retain a smaller interval only when its missing spectral measurements are acceptable.

The helper averages eligible nonzero channel windows equally, without loudness weighting. The spectral mean is a trend summary of each section's interior, while RMS and peak cover the complete section. A brief event close to a boundary can affect the level summary and be excluded from the spectrum summary. Compare neighboring sections, shift the section duration deliberately if useful, and inspect the actual sound before interpreting such a difference.

Frequency statistics depend on windowing, spectral content, numerical precision and FFmpeg's implementation. They describe the signal and supply no unique processing recipe. Use the encoded-delivery inspector in [audio-plan.md](audio-plan.md) for LUFS and true peak; record hearing and sound alignment in a separate review. `listening_review` remains `not-reviewed` in this tool's output.

## Verification and resource use

```bash
python3 -B -m unittest discover -s scripts -p 'test_reference_audio.py' -v
```

The controlled-signal tests distinguish a level increase, a frequency increase at constant level and a stereo phase change at constant level. They also check digital silence, mono, a partial last section, absent audio, and a file whose presentation start differs from decoded sample zero. These checks validate the reported measurements, without judging a reference's taste or identifying its sound sources.

Audio decoding is streamed in fixed-size chunks. Spectral metadata is consumed line by line; memory holds the section summaries, rather than the source's complete PCM or frame metadata. Temporary error streams are closed automatically. Neither pass saves the reference audio or generated media into the skill package.

Official references: [aspectralstats](https://ffmpeg.org/ffmpeg-filters.html#aspectralstats), [ametadata](https://ffmpeg.org/ffmpeg-filters.html#metadata_002c-ametadata), and [timestamp expressions](https://ffmpeg.org/ffmpeg-filters.html#setpts_002c-asetpts).
