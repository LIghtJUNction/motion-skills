# Between Ratios / 比例之间

A 48-second original film about the golden ratio, made with Motion Skills. A line divides, becomes recursive space, passes through twenty authored visual constructions and returns to a single relationship. Fifty-seven shots use integer frame boundaries at 30 fps.

The opening establishes `whole / larger = larger / smaller = φ`. The centerline of the logarithmic spiral grows by `φ` for each quarter-turn. Golden-angle points use stable indices. Material offsets and camera crops are artistic interpretations; the film makes no claim that this ratio is a universal rule of beauty or nature.

## Render

Use the repository's Node dependencies and install Python's `numpy` and `scipy`, plus FFmpeg. Run from the repository root:

```bash
node tools/render-golden-ratio.mjs
```

The command writes the full MP4, a silent 12-second GIF preview, editable audio stems and signal measurements into `dist/golden-ratio/`. Generated media stays outside Git.

For selected-frame work:

```bash
node studio/golden-ratio/render.mjs --proof --width 960 --height 540 --output dist/golden-ratio/proof/contact-sheet.png
node --test skills/fable-promo/scripts/ratio-geometry.test.mjs
node skills/motion-skills/scripts/inspect-delivery.mjs --video dist/golden-ratio/between-ratios.mp4 --plan studio/golden-ratio/plan.json --out dist/golden-ratio/inspection
```

Use a fresh inspection directory for a revised encode. The first command creates source-render frames; the last extracts actual encoded frames. Neither command represents a full playback or listening review.

## Construction

| File | Responsibility |
| --- | --- |
| `plan.mjs` / `plan.json` | Authoritative shot timing, shared sound landmarks and readable text intervals |
| `film.mjs` | Ratio division, recursive geometry, material transformations and camera crops |
| `extra-worlds.mjs` | Proportional bars, modular glyphs, lattice openings and quarter-ring architecture |
| `glyphs.mjs` | Original geometric lettering drawn as paths |
| `score.py` | Original stereo synthesis, editable stems, loudness normalization and measurements |
| `render.mjs` | Deterministic Canvas frames and H.264/AAC export |

The soundtrack follows the plan's semantic landmarks and uses a separately authored 150 BPM meter. A repeated five-note idea expands through a conventional tonal arrangement; no reference recording or external musical sample is used. The score checks its fixed arrangement against the supplied plan before rendering, so a changed film timing requires an explicit arrangement update.

The dense passage uses closer crops and new constructions. It removes supporting labels, groups related brightness levels and reserves the final interval for a stable title and repository address. The GIF is an editorial preview; it has no audio and does not replace the complete film.

All film code and original vector constructions follow the [repository license](../../LICENSE), without changing [prior MIT grants](../../LICENSE-MIT). The small destination address uses the system DejaVu Sans Mono at render time; no font binary is included.
