# Two sources, two authored methods

These short studies exercise `adaptive-video-art` with two deliberately plain, **original procedural input videos**. They are not camera recordings. The film labels this clearly.

The fabric study measures curved brightness changes and turns them into engraved lines. The façade study detects strong vertical divisions, retains differently delayed source frames, and arranges three architectural panels. Each recipe reads the encoded input video's actual pixels. Neither recipe calls the fixture generator or imports its geometry.

## Reproduce

Requires Python 3, NumPy, Pillow, FFmpeg and FFprobe. DejaVu fonts are used when installed; Pillow's built-in font is a fallback. No external media, model download or network connection is required.

Run from the repository root, using a fresh output directory outside the repository:

```bash
python3 studio/video-art-studies/produce.py --output-dir /tmp/video-art-studies
```

This creates two six-second input MP4s, two six-second artistic outputs, source measurements, runtime receipts, a fourteen-second comparison film and a twelve-second art-only preview. To rebuild the explanatory comparison and art-only preview after reviewing or replacing an output:

```bash
python3 studio/video-art-studies/produce.py --output-dir /tmp/video-art-studies --compose-only
```

The comparison layout belongs to this demonstration. The skill does not require a before/after layout in a user's final artwork.

## Decisions

| Source evidence | Chosen operation | Visible result |
| --- | --- | --- |
| Slow, curved folds; narrow tonal range; vertical structure | Crop out the hem, normalize measured luminance, smooth in floating point, displace engraved scanlines | A moving line field whose curves follow the cloth |
| Repeating hard window edges; broad moving shadow | Snap divisions to measured column edges; retain 0-, 1- and 2-second source histories; recompose three panels | One scene presented as three different moments |

`decisions.json` records observations, design alternatives, parameters and review limits. `source-specs.json` records construction and licensing. These are specimen recipes for these two sources, not the skill's default effects.

The fabric recipe smooths source brightness in floating point before displacing lines, preserving continuous folds without amplifying fine tonal quantization. The façade recipe preserves rigid geometry and expresses change through selected source times. Their different representations follow the different input structures.

## Review scope

Both outputs and the comparison film were decoded successfully. Representative encoded frames, the entry phases, the final hold and the comparison contact sheet were visually inspected. The outputs are intentionally silent. Full-speed playback was not independently reviewed, and these two controlled fixtures do not establish performance on arbitrary real-world camera footage.

Rendered binaries remain outside Git. Keep the code and decision records here; publish selected media as release assets when needed.
