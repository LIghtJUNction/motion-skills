# Motion Skills v0.1.0

The first release packages three composable motion skills and a complete film promoting the collection.

## Included

| Component | Delivery |
| --- | --- |
| Skills | `cinematic-point-cloud`, `spatial-interface-motion`, and `soft-type-reveals` |
| Templates | Six editable SVG references using neutral geometry and content slots |
| Reusable modules | One self-contained JavaScript/Canvas2D module in each skill |
| Project film | 36 seconds, 1920 × 1080, 60 fps |
| Soundtrack | Original synthesized stereo score, generated as 48 kHz WAV |
| Editing materials | Film implementation, JSON storyboard, renderer, and local preview |
| Documentation | English and Chinese README, production notes, and contribution guide |
| License | MIT for the repository's code, instructions, and authored templates |

The point-cloud module preserves point identity through a travelling morph and accepts custom geometry callbacks. The spatial module includes perspective card fields, affine 2.5D planes, and connector pulses. The typography module resolves blur, opacity, and position at separate points in a controlled entrance.

## Reproduce the film

Install Node.js 20 or newer, FFmpeg, and DejaVu Sans. Debian/Ubuntu provides the font through `fonts-dejavu-core`; Arch Linux uses `ttf-dejavu`.

```bash
npm ci
npm run validate
npm run check:motion
node tools/soundtrack.mjs dist/soundtrack.wav
npm run render -- --audio dist/soundtrack.wav --output dist/motion-skills-promo.mp4
```

Supply `--font path/to/font.ttf` or set `FONT_PATH` to use a different TTF/OTF font. Omit `--audio` for silent output. Use `--force` only when intentionally replacing an existing export.

Rendered videos and audio are distributed as release assets. The Git repository stores the editable modules, templates, instructions, storyboard, and rendering tools.

## Extend the collection

Add a self-contained directory under `skills/`, register it in `catalog.json`, and follow [CONTRIBUTING.md](../CONTRIBUTING.md). Each style keeps its own instructions, templates, and helpers so it can be selected independently.
