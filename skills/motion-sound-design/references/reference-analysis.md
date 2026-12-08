# Learn from an audio reference

Extract relationships that can guide a new film. Keep the reference media, filenames, distinctive subjects, spoken content and private measurements in the analysis project. Publish only the transferable method and newly authored studies.

## Establish what can be observed

Record the available evidence before analysis: decoded audio, frame access, full-speed playback and actual listening. Continue with local measurements and frame inspection when listening is unavailable. Mark speech, instrument identity, intelligibility and subjective mix judgments as not reviewed; a spectrum cannot supply those observations.

Separate the evidence labels in the working notes:

| Label | What the note can establish |
| --- | --- |
| Viewed | A person or capable visual tool inspected the stated frame or passage |
| Measured | A named method produced a timestamp, level or signal feature |
| Heard | A listener auditioned the stated passage in a recorded context |
| Inferred | A possible production explanation consistent with the observations |
| Designed | A choice proposed for the new film |

For example, a rising high-frequency energy measure is a measured change. A filter opening, additional percussion or a brighter source are possible explanations to test. Preserve those alternatives until the evidence distinguishes them.

## Keep one presentation clock

Probe the container and selected streams, then record duration, stream start times, rational video frame rate, audio sample rate and channel layout. If decoding or trimming changes an origin, record that change. Retain the original timing relationship when extracting frames and PCM; do not independently shift both streams to zero and forget their offset.

Audio-only analysis may use a decoded-sample clock beginning at zero. Map that clock back through its recorded origin before comparing a result with the original video's presentation timestamps. Use the original frame timestamps for variable-rate synchronization; a uniformly sampled preview has its own clock and cannot replace them.

For a constant-frame-rate stream whose first frame is at `video_origin`, use:

```text
frame_time = video_origin + frame_index / fps
sample_index = round((frame_time - decoded_audio_origin) * sample_rate)
```

Preserve rational frame rates or compute from absolute frame indices. Audio samples per video frame can be fractional; repeatedly adding a rounded samples-per-frame value accumulates drift. For variable-rate material, use the actual presentation timestamp of each frame instead of an average-rate formula.

FFprobe can expose stream, frame and packet metadata; use the selected stream and retain the returned timestamps. A requested seek location may differ from the returned interval start, so read the actual timestamp when analyzing an extracted segment. See the [official FFprobe options](https://ffmpeg.org/ffprobe.html#Main-options).

## Compare the whole passage before its accents

Inspect the complete visual timeline, then examine consecutive frames around selected changes. Record camera changes, cuts, readable-state changes and small actions separately. A scene detector can suggest candidates; its failure to find a cut does not establish that the picture is motionless.

Measure the audio progression over comparable windows: level, candidate attacks, low-level intervals, spectral balance and stereo relationships. Use the [offline reference-audio report](reference-audio.md) for reproducible section measurements, following its stated clock and limits. Record the window, hop, channel treatment and thresholds. Use the same analysis settings when comparing the beginning, middle and end of a passage.

Compare gain, spectral development and stereo development separately. For audible comparisons, match playback level so a louder passage does not dominate the judgment; preserve the original measurements alongside that comparison. A louder section may also change in texture or space, and a level change alone does not describe those relationships.

Check whether the sound develops within a continuous shot. Held framing and subtle motion can coexist with a rhythmic, increasingly layered or changing soundtrack. Evaluate the audio progression independently before looking for specific action correspondences. Do not force sparse or slow audio because the camera holds still.

Keep source separation claims modest. A change in one frequency band does not identify a new instrument or isolate a stem. Use it to locate a passage for closer inspection and, when possible, listening.

Turn a measured change into alternative recipes to test in a new study. Increased high-band energy might be recreated with filtering, a brighter source or an added layer. A changed stereo relationship might invite panning, a spatial effect or independently varying layers. Record the chosen recreation as a design decision, then audition whether it communicates the intended progression. Do not describe it as the reference's original processing chain.

## Build a small correspondence sheet

Choose representative events across the passage, including ordinary moments and conspicuous accents. Keep the following columns in the analysis project:

| Field | Required evidence |
| --- | --- |
| Visual event | What changed, frame index, presentation time and viewed frame neighborhood |
| Audio candidate | Its measured time and the detector or audible landmark used |
| Timing difference | Audio time minus visual time; positive values mean audio follows picture |
| Resolution | Video frame interval, audio detector hop and any segment-origin uncertainty |
| Context | Nearby quiet, continuous bed, preceding action and release behavior |
| Correspondence | Matched, intentionally offset hypothesis, unmatched or unresolved |
| Transfer | A relationship worth trying in a different subject, with its limits |

Do not report sample-accurate onset timing from a coarse-window detector. Displayed decimal places do not improve the measurement resolution. Inspect a candidate's immediate neighborhood before treating its timestamp as the attack or semantic anchor used in production.

Retain audio attacks without a clear visual change and visual changes without an audio accent. These observations reveal selective emphasis, continuous music or independent rhythms. Several convenient matches do not justify putting a sound on every cut or every movement.

## Treat pulse as a hypothesis

A series of onset intervals can suggest a recurring pulse. Compare several passages, estimate its period and phase, and inspect which events fit or fall between its grid points. State the comparison tolerance and retain missing or extra events. Keep half-time, double-time and nonperiodic explanations open when they fit the same evidence.

Use labels such as candidate pulse or repeated onset spacing until musical meter has been reviewed by listening or another suitable source. A transient, echo or spectral change is not automatically a drumbeat. An apparent pulse should not force visual events onto a grid when the reference or the new film uses independent motion.

## Check detection choices before transferring a rhythm

A detector can remove nearby events through its minimum peak separation or merge them through a long window. When a regular grid informs the new edit, vary the minimum separation while retaining the same source, window, hop and threshold policy. Report the candidate count and residuals for each setting; preserve additional events between grid points. A regular subset does not describe every audible event.

Match selected visual boundaries against actual detected candidates, not synthetic times generated from a fitted grid. Report timing differences and the detector window as well as its hop. Include stable unmatched cuts and parameter-sensitive matches. A window centered near a video frame can contain an attack anywhere inside that window; a small printed timing difference is not a completed synchronization review.

Keep the grid's period separate from its interpretation as beat or subdivision. Half-time and double-time interpretations can share the same signal evidence. Confirm meter and musical emphasis by listening before calling the estimate a measured BPM or using it to prescribe the whole edit.

## Transfer the useful relationship

When a reference repeats one action, compare its cycles before assigning a music grid. Record each viewed release event, preparation interval, measured attack candidate, decay and subsequent low-energy interval. Use an explicit local threshold and analysis window; retain cycles that differ. Compare the concentration of energy around the release and the variation of the tails at matched settings. A whole-film average can conceal this structure.

Use [repeated material actions](repeated-material-actions.md) to translate that evidence into a new sound design. Preserve the causal relationship while changing sources, materials, duration and progression for the new subject. Keep the measured waveform landmark distinct from the audible landmark selected through listening.

Summarize the mechanism as a decision with an applicability limit: an action accent after a withdrawal, a continuous bed carrying microactions, a change of texture during a held shot, or a deliberate independence between image and pulse. These are options to test, not a mandatory sequence.

Design a neutral study with new subjects and sound sources. Verify its shared timing and listen when possible. Keep the observed relationship, inferred recipe and new implementation separate in the review record. When playback cannot be auditioned, deliver the measured method and clearly identify the remaining listening review.
