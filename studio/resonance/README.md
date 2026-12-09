# RESONANCE / 共振

A 32-second music film with an original score. A guitar soundhole, record groove,
speaker cone, drumhead, cymbal and written note share one circular landmark. The
keyboard then opens into a playable helix; its sounding notes drive individual
keys. The final ensemble contracts to the first note and its remaining sound.

## Direction

The edit uses the collection's `fable-promo` grammar: a recognizable subject,
hard matched cuts between materially different worlds, shorter revisits in the
middle, and a spacious ending. The shared circle belongs to actual musical
objects. Their playing actions and surrounding surfaces change with the object.
The film has no explanatory narration or recurring editorial labels.

The departure from an ordinary music visualizer is the exchange between playing,
recording, amplification and notation. The visual climax unfolds individual
piano keys into a spiral while the arpeggio plays them. At 15.5 seconds the score
and the keys withdraw together; the downbeat at 16 seconds releases the tension.
This is an artistic premise. Audience surprise and taste acceptance have not
been measured.

## Reproduce

Use Python 3, FFmpeg, and the packages in `requirements.txt`. The title uses
installed Noto Serif CJK and DejaVu Sans fonts on Linux; no font binaries or
rendered media are included in this directory.

```sh
python -m pip install -r studio/resonance/requirements.txt
python studio/resonance/produce.py --output dist/resonance --workers 4
```

The default export is 1080 × 1920 at 60 fps with H.264 video and 48 kHz stereo
AAC. `produce.py` renders independent frame ranges concurrently, then joins the
picture and encodes the continuous original mix once. It creates
`dist/resonance/resonance-music.mp4` when invoked as above.

For an individual composition or transition:

```sh
python studio/resonance/render.py --still 21.5 --out dist/resonance/helix.png
python studio/resonance/render.py --start 13.3 --end 16.3 --width 540 --fps 30 \
  --audio dist/resonance/mix.wav --out dist/resonance/transition.mp4
```

## Editable sources

| File | Responsibility |
| --- | --- |
| `plan.json` | Shot timing, matching landmark, semantic events and final title hold |
| `score.py` | Original synthesis, melody, harmony, percussion and mix |
| `score-events.json` | Rendered note and percussion events consumed by picture |
| `scene.py` | Guitar, record player, speaker, drum, cymbal, notation and ending |
| `piano.py` | Depth-buffered projected keyboard, helix and string ensemble |
| `render.py` | Deterministic still and frame-range export |
| `produce.py` | Complete audio and picture production |

The picture is original 2.5D artwork: analytic relief textures, projected meshes,
Skia paths and a software depth buffer. The score is procedural synthesis with
no external samples or borrowed melody. It uses a D-minor / Dm9 motif and a
120 BPM arrangement, with distinct music and effect stems. Shared event times
drive the visible attacks. The ring identities and material contrasts are
compositional devices rather than a claim of a physically simulated instrument.

## Review scope

`review.json` records observations of the actual rendered frames and the
encoded delivery. Signal measurements are recorded separately from listening.
The production environment supplied frame inspection and audio measurement;
full normal-speed audiovisual playback and actual listening remain unreviewed.
No public media publication or owner approval is implied by the source commit.

Generated MP4, PNG, WAV files and intermediate frame ranges belong in `dist/`
or the ignored local `output/`, outside Git history.
