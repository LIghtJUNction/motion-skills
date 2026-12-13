# Motion tools

Keep the full `motion-skills` directory together. Run the commands below from that directory with Node.js 20 or newer. In a repository checkout, replace `node scripts/motion.mjs` with `npm run motion --`. Browsing uses Node's standard library.

## Find a reference

```bash
node scripts/motion.mjs board motion.html
node scripts/motion.mjs find 倒影
node scripts/motion.mjs find music_lanes.py --json
node scripts/motion.mjs show paper-fold-engineering
node scripts/motion.mjs get paper-fold-engineering fold.svg
node scripts/motion.mjs get motion-soundtrack assets/score.example.json score.json
```

Open the HTML locally. Its previews use sample copy. The links point to local originals, so regenerate the page after moving the installation and keep it private. `get` copies one file. For code with relative imports, run it in place or keep the directory structure intact.

`find` matches all terms across names, aliases, tags, goals, examples and filenames. Omit the query to list everything. Add `--json` to `find` or `show` for absolute paths. Use a new destination for each file or demo.

## Render an example

| Command after `node scripts/motion.mjs` | Result |
| --- | --- |
| `demo score score-out` | Editable cue sheet, stereo music, effects, mix and levels |
| `demo foley foley-out` | Three timed sounds, stems and a mix plan |
| `demo vfx frames-out` | Six PPM frames showing occlusion and a match cut |
| `demo umbra film-out --draft` | 28 seconds at 960 × 480, 24 fps |
| `demo umbra master-out` | 28 seconds at 1920 × 960, 48 fps, two exposure samples per frame |

The first three need only Node. [Umbra](../assets/umbra/render.mjs) also uses Python 3 with NumPy and SciPy, a C++17 compiler with OpenMP (`g++` or `CXX`), FFmpeg with libx264 and AAC, and ffprobe. No source media or GPU is required. Change the [music](../assets/umbra/score.py), [camera timing](../assets/umbra/clock.mjs) or [wing material](../assets/umbra/scales.py) separately.

```bash
node scripts/inspect-delivery.mjs --video film-out/Umbra.mp4 --plan film-out/plan.json --out review
```

## Resolve packages

[Topic index](index.md) · [Structured briefs](routing.md) · [JSON listing](../scripts/list-skills.mjs)

The original `node scripts/list-skills.mjs --find moving-support` lookup returns compact paths and status. Omit the flag for routing metadata. One explicit sibling wins over a bundled copy. Duplicate installations report `ambiguous`. A missing or modified bundle reports `missing` or `invalid-bundle`. Restore the complete package if a manifest check fails.

Edit the source under `skills/<id>` and the root catalog in the repository. Run `npm run catalog:sync` and `npm run bundle:check` to refresh and verify the offline copy. Keep private footage and derived material outside the repository.
