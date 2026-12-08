# print (rejected film)

**Status: owner-rejected negative example.** The owner rejected the delivered film on 2026-12-09:

> 好丑，背景不要固定，然后你这也不是fable风格，有点怪。不是很酷

The [feedback record](../../skills/motion-skills/references/feedback/print-bloom.json) binds that judgment to the full MP4 and its derived GIF by SHA-256. Keep both out of positive recommendations and promotional placements. This source is retained for diagnosis and reproduction of the rejected version.

The rejected version is a 42-second blue-and-white typographic film. One output travels through 28 high-level language forms, six assembly environments and a WebAssembly text module. Folded strokes open into curved surfaces; exact formulas produce a circle, a series-driven fan and a cubic Bézier path. The closing language swarm converges into `print`.

The earlier production drew coordinated opening, long diagonal tethers, phase offsets and blue negative space from its reference. The code, mathematical progression, geometry, edit and synthesized music are authored for this film. The supplied footage and soundtrack are not reused.

## Reproduce this rejected version

Use the repository's Node dependencies and FFmpeg. Install DejaVu fonts. Python production tools use NumPy, SciPy and Matplotlib; rendered formula paths are already included as text SVG assets.

```sh
python3 studio/print-bloom/generate-math.py
python3 studio/print-bloom/compose-score.py --out dist/print-bloom/audio
node tools/render.mjs --scene studio/print-bloom/scene.mjs \
  --duration 42 --width 1080 --height 1440 --fps 60 \
  --audio dist/print-bloom/audio/mix.wav \
  --output dist/print-bloom/print-bloom.mp4
```

`brief.json` owns the section clock. The score reads those events. The scene exports `timeline` with its finer language and architecture cuts. All drawing is seekable from seconds; no simulation state carries between frames. The shared folding helper belongs to `parametric-curve-anatomy`.

## Exact code and mathematics

`catalog.json` retains complete code, featured fragments, platform scope, expected output and primary source URLs. The common byte contract is UTF-8 `print` followed by LF, `70 72 69 6e 74 0a`, under POSIX/Linux newline conventions. Architecture labels identify Linux x86-64, i386, AArch64, ARMv7, RISC-V and the MIPS SPIM simulator. The montage is not a cross-language compilation trace.

The WAT module imports `env.print(ptr, len)`, exports memory, stores the six output bytes and calls the host with offset zero and length six. Compile `print.wat` to `print.wasm`, then run `print-host.mjs` from that directory. Its Node host writes the specified memory slice. The production verification assembled this module with `wasmtime.wat2wasm` and executed the host successfully.

`code-verification.json` records eight exact-output executions, one assembly/link-only result and the remaining documentation-reviewed examples. It does not claim that all 35 examples ran in the production environment.

The circle uses the same angle for the complex-exponential formula and the plotted point, reaching π before Euler's identity appears. The series uses real x = 0.9, with rib length `210 + 260 * x^k / k!`; the baseline keeps small terms visible. The Bézier glyphs and line share four screen-space control points and t in [0,1]. Formula SVGs contain authoritative MathText paths with transparent backgrounds.

## Review and delivery

The owner's creative rejection is recorded in `review.json` alongside the earlier production checks. Encoded-frame inspection, code execution, geometry tests and audio measurements retain only their stated scopes. The folding helper can be reused for its verified construction; those results do not make this film a positive Fable example. Full normal-speed visual playback and subjective listening remain separate, uncompleted review scopes. No public media release is recorded or authorized by this source entry.

Keep MP4, GIF, WAV, compiled WASM and audio stems under `dist/`; generated binary media is excluded from Git. The source scene, formula paths, catalog, score and reusable skill methods remain editable.
