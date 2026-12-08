# Mixing and encoded delivery

Choose a target for the actual destination. For a restrained stereo web demonstration, a project might choose −18 LUFS integrated and a −2 dBTP ceiling. These numbers are examples; retain meaningful dynamics and follow the destination's current requirements when supplied.

## Measure before changing gain

Measure the complete mix, including voice, using the official [FFmpeg loudnorm filter](https://ffmpeg.org/ffmpeg-filters.html#loudnorm):

```bash
ffmpeg -hide_banner -i mix.wav -af loudnorm=I=-18:TP=-2:LRA=9:print_format=json -f null -
```

Use the measured input integrated loudness, true peak, range and threshold plus `target_offset` in a second pass. Supply those actual values to `measured_I`, `measured_TP`, `measured_LRA`, `measured_thresh` and `offset`, request `linear=true`, then explicitly export at 48000 Hz. If the requested range or true-peak constraint prevents linear normalization, FFmpeg can use dynamic mode; inspect its `normalization_type` and the listening result. Re-measure the encoded output afterward. Do not replace the measurements with remembered values from another film.

For a silent track or intentionally tiny fragment, an integrated measurement may be nonfinite or unrepresentative. Inspect the decoded samples and actual listening segment rather than forcing normalization to a loudness target.

## Combine narration

Align speech and music to the same start time before mixing. Use the score's voice windows for authored ducking, or the official [sidechain compressor](https://ffmpeg.org/ffmpeg-filters.html#sidechaincompress) when real speech must drive gain reduction. Leave sufficient headroom for added voice and effects, trim only after complete tails and re-measure the mixed result. Keep unprocessed voice and music stems available for revisions.

## Encode and inspect

The repository renderer accepts `--audio /absolute/score.mix.wav`. For an existing video:

```bash
ffmpeg -i picture.mp4 -i score.mix.wav -map 0:v:0 -map 1:a:0 \
  -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -movflags +faststart film-with-sound.mp4
ffprobe -v error -show_streams -show_format -of json film-with-sound.mp4
ffmpeg -hide_banner -i film-with-sound.mp4 -af ebur128=peak=true -f null -
```

Match source durations deliberately before muxing. Check decoded audio length and first/last non-silent samples; AAC padding can differ slightly from the picture duration. Inspect event alignment in the final encoded film. A successful mux or present audio stream is a technical result; actual listening supplies judgments about masking, harshness, perceived timing and taste.

## Three useful arrangements

| Subject | Musical relationship | Selective effects | Useful space |
| --- | --- | --- | --- |
| Gesture-driven surface | A small authored motif follows intentional changes; continuous bed stays calm | Contact, sweep texture, release | Stop accents while a parameter value is being read |
| Representation flow | Phrases change when the encoding changes; carry one motif across representations | A grouping arrival or one completed result | Hold the music sparse while labels or axes settle |
| Continuous material event | Long harmonic or non-tonal envelope, independent of frame subdivisions | Load, rupture, scattering, tail | Let the aftermath breathe without another musical impact |

Recompose the motif, arrangement, acoustic scale and phrase lengths for a different subject. Reusing one beat loop under all three turns the sound into a template even if the timbres change.
