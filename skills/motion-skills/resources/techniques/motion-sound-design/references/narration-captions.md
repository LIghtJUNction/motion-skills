# Narration captions and display copy

Use `scripts/narration-captions.py` after aligning the selected voice take. It compiles one ordered narration track into UTF-8 SRT, WebVTT and a review report using Python's standard library. It does not transcribe, synthesize speech, divide text into guessed timings or approve the recording.

```bash
python3 scripts/narration-captions.py compile /absolute/narration.json --out-dir /absolute/output/captions-v1
```

Choose a fresh output directory. The command validates the full manifest before writing and refuses an existing directory. Successful output contains `captions.srt`, `captions.vtt` and `narration-review.json`. A validation error returns a nonzero exit code without creating the output directory. Keep these production files outside the reusable package.

## Manifest

Use `schema_version: 1`, a positive film `duration` in seconds and a nonempty `units` array. All timestamps use the same absolute production clock. Units must arrive in chronological order without overlap; adjacent intervals may meet. This helper handles a single speaker track. Prepare separate tracks or a richer caption format for simultaneous dialogue.

| Unit field | Contract |
| --- | --- |
| `id` | Unique, nonempty, single-line identity for the phrase |
| `start`, `end` | Aligned phrase interval, with `0 <= start < end <= duration` |
| `spoken_text` | Actual complete spoken text; preserve deliberate manual line breaks |
| `captions` | Optional nonempty array of `{start,end,text}` with inspected timing inside this unit; preserves gaps and line breaks |
| `display_text` | Optional condensed copy for an artistic card; never substituted for spoken subtitles |
| `fully_readable_at` | Time the entire display card becomes readable; defaults to `start`, declaring an immediately readable card |
| `display_end` | End of the display reading interval; defaults to `end` and may extend beyond speech, up to film `duration` |
| `stress` | Optional array of `{text,time}` with audible emphasis anchors inside `[start,end)`; verify against the selected take |

When `captions` is omitted, the entire `spoken_text` becomes one cue for the unit interval. To split it, supply inspected caption timings. Empty lines inside caption text are rejected because they delimit subtitle blocks. WebVTT escapes `&`, `<` and `>` as literal text; SRT preserves the supplied text and has no styling abstraction. Check its rendering in the destination player when literal angle brackets are needed.

The compiler rounds cue endpoints to the nearest millisecond, with ties rounded upward. It rejects reversed or out-of-bounds intervals, overlapping cues, empty text, duplicate IDs, invalid stress anchors and cues that collapse after rounding. Numeric booleans and nonfinite values are invalid. It does not stretch captions, move a phrase or invent words to repair the input.

## Review without a universal reading-speed preset

The optional top-level `review` object accepts `caption_cps_limit`, `display_cps_limit` and `max_caption_lines`. Set the reading-rate limits for the actual language, age, delivery size and subject. Without those limits the report measures rates but does not judge them. `max_caption_lines` defaults to 2; exceeding it is a review warning, not a rejected export.

Rates count non-whitespace Unicode code points per second. Caption rates use the rounded output duration; display rates use only the interval from `fully_readable_at` to `display_end`. This simple metric does not measure pixel width, word difficulty or comprehension. Inspect the real font, line breaks and intended phone-size image. Reading warnings never silently change timing.

The report retains phrase IDs, both texts, stress anchors and readable intervals for the scene author. `alignment_review`, `listening_review` and `visual_review` remain `not-reviewed`: compiling user-supplied timing does not establish that it matches audio or an encoded frame. Keep essential non-speech sound information in authored captions when needed for understanding, following [W3C caption guidance](https://www.w3.org/WAI/media/av/captions/).

## Edit and re-align

After replacing a take, trimming a breath or changing playback speed, measure the affected phrase and caption times again. Update stress anchors and the scene's semantic events from the revised audio, then compile into a new output directory. Preview the final encoded film with captions enabled and inspect the voice, card, subject and caption safe areas together.

The [neutral manifest](../assets/narration-captions.example.json) demonstrates a numerical operation with Chinese and English copy. Its times are authored timing-study values; no recorded voice is supplied or claimed. Replace the content and measured timings for the project.
