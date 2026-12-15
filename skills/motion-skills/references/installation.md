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

## Source real material

Start with fresh, permitted local recordings. [Screen each visual source](#screen-footage), including supplied production footage. For local-only briefs, stay offline. Otherwise, search by place and action for missing shots. The optional `source` command sends only your search terms and media filters to Wikimedia Commons. Use fresh public terms. Keep private references, filenames, quotes and links out of searches.

```bash
node scripts/motion.mjs source video "高雄 渡輪 牽車"
node scripts/motion.mjs source audio "sea waves"
node scripts/motion.mjs source image "net mending"
```

Each call returns up to five JSON candidates with source pages, original file links and available credit and license details. Visual searches skip recorded source pages and prioritize recent capture hints when provided. It downloads no media. Check the original page for capture method, author, attribution and reuse conditions. Inspect the actual picture and sound before promoting a `planned` candidate to a production asset. If the results are weak, try local-language terms, a different viewpoint or an original recording. [Cut to the recorded action](../resources/techniques/adaptive-video-art/references/sound-led-montage.md).

## Screen footage

**先定观众，再找地点。** 用户指定的故事地点优先。其余镜头按目标观众和成片主语言选拍摄地，双语片看主要发行地区。别用提问语言、上传者国籍或人物长相猜地点。同一种语言跨地区时，先查当地招牌、交通、建筑和生活动作。地区不明就选语言相通或地域特征弱的细节。日语旁白讲广州，仍拍广州。面向台湾的中文通勤片，可以从「高雄 渡輪 牽車」找动作，核对原页和现场标志。

**淘汰套图和旧镜头。** 对照过往工程、已用清单和候选片的动作前后帧。多家素材库反复推荐的同一镜头、随便换座城市仍成立的航拍、旧作用过的原片都淘汰。镜像、变速、调色、裁切或换下载站也算复用。换到具体的人、动作和观察角度再搜。把“清晨的街”换成卷帘门刚离地，第一捆报纸被推进门缝。比较同一条街的不同拍法。

**按实拍日期挑新片。** 根据题材确定时限，例如新线路开通之后。核对拍摄记录和现场变化，忽略上传、下载和转码日期。只有旧画面能交代的事件、已消失的场所或指定年代，才用未用过的旧素材。注明它提供的独有证据，别把旧景当现状。查不到日期就继续核实或换镜头。

Keep a private JSON list of production originals outside Git. Use paths relative to that list. Run the offline check before cutting. A shorter list containing **only originals used in the approved edit** goes to `record` once. Exclude auditions, alternate exports, audio and learning references.

```json
{
  "audience": "zh-TW",
  "since": "2025-01",
  "assets": [
    { "path": "plates/crossing.mov", "origin": "zh-TW", "captured": "2025-08-17", "overused": false }
  ]
}
```

```bash
node scripts/motion.mjs footage check /project/shortlist.json
node scripts/motion.mjs footage record /project/final-sources.json
```

- Set `audience` to the primary viewing locale. Set optional `setting` for a specific story location. Use a language tag for each verified `origin` and `und` for a neutral detail. Use `YYYY`, `YYYY-MM` or `YYYY-MM-DD` at the known precision. The example cutoff belongs to this project only.
- Set `overused: false` only after checking clichés and visual reuse. Add the canonical `page` URL for online footage. An older clip requires its own `archiveReason`. It still has to pass the reuse and overexposure checks.
- Results use zero-based asset indices. Recent shots come first, then fit (2 for matching region, 1 for language, 0 otherwise), then newest capture. An explicit `setting` moves fit to the front. Confirm the exact place, signs and action before choosing. The tool ranks your declarations and leaves rights review to you.
- A blocked entry stops the whole recording. The private history stores SHA-256 keys for file contents and source pages in `$XDG_STATE_HOME/motion-skills/footage.keys` (default `~/.local/state` base). Keep it outside shared outputs. A new installation on another device may have no history. Check older project records separately and compare recuts by eye.

## Optional local video enhancement

For cut detection, mattes, denoising, upscaling, interpolation or speech cleanup, see [Local video models / 本地视频模型](local-video-models.md). These are external options, not bundled weights or required dependencies.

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
