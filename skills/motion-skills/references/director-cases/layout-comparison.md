# Check the layout after hiding the copy

Use this comparison when a sequence has new captions in every shot but still feels like the same slide. It extends the [expression review](../expression-review.md) with an original, reproducible counterexample. It does not judge arbitrary footage automatically.

The six-second silent scene has two simultaneous treatments of the same two squares: PAIR, SEPARATE, RETURN. A keeps the subject centered and the words in the lower left in every shot. B moves the subject's framing and keeps the words near the event. Both retain exactly the same square separation, copy, palette, action timing and reading holds. All geometry and wording were written for this diagnostic; no external media is used.

Run the existing repository entry after its normal dependency installation. The exporter also requires FFmpeg and DejaVu Sans. On Debian/Ubuntu, the system font package is `fonts-dejavu-core` (install with `sudo apt-get install fonts-dejavu-core` if needed). If you already have the TTF elsewhere, append `--font /absolute/path/DejaVuSans.ttf` to the render command to register it explicitly; `FONT_PATH` accepts the same path. The renderer reports an error for a missing or unreadable font.

```sh
npm run render -- --scene skills/motion-skills/references/director-cases/layout-comparison.mjs --duration 6 --width 1280 --height 400 --fps 30 --output /tmp/layout-comparison.mp4 --force
node --test skills/motion-skills/references/director-cases/layout-comparison.test.mjs
```

`--force` replaces only the named diagnostic output, allowing the same command to be rerun. Choose a different output path if you need to retain an earlier render.

Do not stretch a treatment to match another duration. In this fixture both clocks already match. Watch the complete clip at 1×, then seek to 0.2, 2.2 and 4.2 seconds. At those times A changes its word while subject center and label anchor repeat. B changes those anchors. At 2.4–3.2 seconds both pairs separate by the same amount; at 4.4–5.2 both return. The tests establish those controlled relationships, not that B is better.

For the actual project, duplicate a short passage, hide only redundant copy in both versions and compare the whole frame at delivery size and speed. Preserve necessary labels and accessibility information. Record:

| Evidence | Observation to record |
| --- | --- |
| Before, action, settled timestamps | What changes besides the caption? What does that change reveal? |
| Same passage with redundant text hidden | Does the event still communicate its intended relationship? |
| One framing or text-role change | What becomes clearer, and what continuity or reading time is lost? |
| Decision and remaining review | Keep A, keep B or revise; name an observed reason and any untested viewer response. |

A repeated layout may help compare quantities or preserve spatial continuity. A fixed corner label may be required evidence. Keep either when the comparison supports it. B deliberately introduces vertical reframing at the hard cuts; that can distract or weaken continuity. Neither number of layouts nor text movement is an acceptance score. If both versions work equally well, keep the simpler one. A contact sheet can reveal repetition but cannot establish rhythm or comprehension; normal-speed viewing and, when relevant, first-viewer review remain separate checks.
