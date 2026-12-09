# RESONANCE / 共振 — rejected example

**Status: rejected. This film is not eligible for recommendation or promotional use.**

The owner rejected the delivered 32-second film with this feedback:

> 反面教材，很僵硬，不灵动，没有看到主题，有穿模

The [feedback record](../../skills/motion-skills/references/feedback/resonance.json)
binds that verdict to the delivered MP4 and separates the owner's words from
the assistant's diagnosis. Earlier positive frame-review conclusions and Keep
decisions are withdrawn. The rendering source remains here to identify and
reproduce the failed version; it has not been corrected into an accepted film.

## What failed

The edit substituted circular musical objects without establishing a clear
musical development. Many playing gestures were small or mechanically timed.
The planned suspension and release had no sufficiently clear visible handoff.
These are assistant explanations of the owner's feedback, not additional
statements attributed to the owner.

Geometry checks also confirmed actual intersections. The first and last white
keys overlap during early helix expansion and its return. The colored rings
cross key surfaces in the ensemble passage. Depth buffering resolves front/back
drawing order; it cannot prevent these solids from occupying the same space.

## Historical direction

The original plan used `fable-promo` match cuts between a guitar soundhole,
record, speaker, drum, cymbal and notation, followed by a keyboard helix.
A shared circular landmark and musical event times were implemented.
Their presence did not establish a successful music-centered film.
The plan's purpose and payoff fields describe intentions, not accepted results.

## Reproduce the rejected version

Use Python 3, FFmpeg, and the packages in `requirements.txt`. The title uses
installed Noto Serif CJK and DejaVu Sans fonts on Linux; no font binaries or
rendered media are included in this directory.

```sh
python -m pip install -r studio/resonance/requirements.txt
python studio/resonance/produce.py --output dist/resonance --workers 4
```

The export is 1080 × 1920 at 60 fps with H.264 video and 48 kHz stereo AAC.
The command writes `dist/resonance/resonance-music.mp4`. It reproduces the
rejected construction and does not certify a corrected result.

## Editable sources

| File | Responsibility |
| --- | --- |
| `plan.json` | Historical shot timing, intentions and current rejection status |
| `score.py` | Original synthesis, melody, harmony, percussion and mix |
| `score-events.json` | Note and percussion events consumed by picture |
| `scene.py` | Guitar, record player, speaker, drum, cymbal, notation and ending |
| `piano.py` | Projected keyboard and rings, including the diagnosed intersections |
| `render.py` | Deterministic still and frame-range export |
| `produce.py` | Audio and picture production |
| `review.json` | Current rejection, open rework and withdrawn earlier assessments |

## Review limits

The actual encoded file passed stream and decoding checks. Those results
remain technical facts. Sampled frames, cut pairs and source geometry were
inspected; complete normal-speed audiovisual perception and actual listening
were not performed. No soundtrack verdict is inferred from the owner's reply.

A replacement needs a changed musical premise and new rendered evidence for
its action, handoffs and geometry. Extra polish or a renamed export does not
reverse this verdict. No public media publication is authorized by this record.

Generated MP4, PNG and WAV files belong in `dist/` or the ignored local
`output/`, outside Git history. Keep the existing delivered media private.
