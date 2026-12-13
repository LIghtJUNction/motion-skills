# Sound review and evidence

## Separate the kinds of evidence

Maintain a concise review record in the product project. Give every issue or result a timestamp, relevant cue or phrase, performed check and disposition. Keep these evidence labels distinct:

| Label | What it means |
| --- | --- |
| Viewed | The stated frame or passage was visually inspected; identify its time and context |
| Measured | A tool inspected a declared plan, decoded signal or encoded stream; name which |
| Heard | A listener actually auditioned the relevant passage; record the playback context |
| Inferred | A proposed explanation of how a reference may have been produced |
| Designed | An intentional choice for the current film |

A successful process exit or valid timeline establishes only its reported checks. It does not establish intelligibility, taste, source identity or emotional effect. Keep these judgments not reviewed until the corresponding listening has occurred.

## Check technical delivery

Inspect the final encoded file for an audio stream, expected duration and channels, peak/loudness measurements, unplanned silence and complete tails. Compare output timing with the visual event clock. Recheck a compressed delivery such as AAC after encoding; do not reuse an intermediate WAV's measurements as the final report.

For a direct measurement with FFmpeg, run:

```bash
ffmpeg -hide_banner -nostats -i final.mp4 -map 0:a:0 \
  -af ebur128=peak=true -f null -
```

This scans the selected audio stream and reports loudness and true-peak information. Read the [official filter contract](https://ffmpeg.org/ffmpeg-filters.html#ebur128) for supported measurements and build requirements. Missing audio or failed decoding requires repair. Compare measurements to explicit project targets; do not silently substitute a universal loudness limit.

Review low-level intervals against the authored silence plan. A detector's threshold crossing is a measurement, not a judgment that the pause is unwanted. Whole-track silence, unintended dropouts and a missing required stem need investigation.

## Listen in three passes

1. **Story:** Play the complete film at normal speed without meters or a transcript. Identify the main foreground, dramatic progression, moments of overload and whether the ending feels complete. Check that the sounds belong to this subject.
2. **Detail:** Audition the difficult phrases, cue attacks, music joins and quiet boundaries. Compare original stems when diagnosing masking, clicks, pumping, harshness or an unnatural edit. Check adjacent frames for a precise sync concern, then return to full-speed playback.
3. **Delivery context:** Listen at modest volume through the intended device or a representative small speaker, then compare mono and stereo. Confirm that essential words and events survive. A software downmix alone does not perform a physical speaker audition.

Use level-matched comparisons when judging alternate processing or arrangements. Prefer the version that communicates better, and document a specific reason rather than a taste score without observations.

## Accept or revise

| Review question | Action when it fails |
| --- | --- |
| Can the listener understand the key sentence without reading it? | Rewrite or replace the phrase; reduce competing material |
| Without captions, can a listener hear where the speaker's thought changes? | Reject a flat or forced read. Rewrite for one listener, record the passage together, and retime the captions |
| With music muted, can a listener distinguish the action, its force and its consequence? | Replace weightless stock cues. Vary the contact and decay, or let a deliberate stop carry the change |
| Is each unfamiliar term pronounced as intended? | Correct the pronunciation entry and regenerate or rerecord the complete affected phrase |
| Does a cue's main attack meet its intended action or semantic event? | Correct the measured source anchor or authored offset, then review the export |
| Do music edits preserve the intended phrase and energy? | Choose a better section or redesign the transition |
| Is the quiet interval intentional and clean? | Repair the boundary or update the design; do not automatically fill it |
| Do the important layers retain their place in mono and the delivery context? | Change spatial processing or balance |
| Do repeated effects add meaning without exhausting attention? | Remove cues or introduce subject-driven variation |
| Does the closing tail end as designed? | Extend the passage, shorten the selected sound deliberately or choose a different release |

Record technical, listening and creative review separately as passed, failed or not reviewed. Describe the evidence supporting a pass. If playback is unavailable, still provide the cue data, measured checks and render when possible, and report the exact listening work left open.

## Exercise evidence

Use the narrated exercise in [voiceover](voiceover.md) and the wordless material exercise in [sound design](sound-design.md) to check transfer. They need different foregrounds, timing logic and sound sources. Keep their actual production files and rendered media outside this package.

For each exercise, preserve the authored event plan, chosen source anchors, real output measurements and the listening result actually obtained. A synthetic timing fixture can verify alignment and silence handling; label it as a fixture rather than a recorded or generated narrator. Do not manufacture a listening pass from an unplayed artifact.
