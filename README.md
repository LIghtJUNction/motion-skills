# Motion Skills

Reusable visual styles and motion recipes for AI-assisted filmmaking. Each skill defines a visual language, timing rules, and neutral reference templates that can be applied to new content.

[中文](README.zh-CN.md) · [Watch / download the film](https://github.com/LIghtJUNction/motion-skills/releases/latest) · [Add a skill](CONTRIBUTING.md)

https://github.com/user-attachments/assets/49b422c0-364d-483e-9b22-e76a08ba23ab

[Download the full-resolution MP4](https://github.com/LIghtJUNction/motion-skills/releases/download/v0.1.0/motion-skills-promo.mp4)

**36 seconds · 1080p · 60 fps.** The film uses the same modules included below. Edit its [storyboard](promo/storyboard.json), inspect the scene code, or render it locally.

## Skills

| Skill | What it controls |
| --- | --- |
| [Motion Skills](skills/motion-skills/SKILL.md) | Manual entry point: discover, compose and verify the selected skills |
| [Cinematic Point Cloud](skills/cinematic-point-cloud/SKILL.md) | Coherent point morphs, sparse mesh, restrained lighting, and a charcoal stage |
| [Spatial Interface Motion](skills/spatial-interface-motion/SKILL.md) | Curved card fields, layered panels, perspective, and camera continuity |
| [Soft Type Reveals](skills/soft-type-reveals/SKILL.md) | Blur-to-sharp text, small position changes, line staggering, and reading time |
| [GitHub Video Embed](skills/github-video-embed/SKILL.md) | Native README video playback using GitHub attachments, with verified delivery and no Git LFS |

Use a skill on its own or combine several. The skill instructions are renderer-independent; the included film renderer is one concrete implementation.

| Point geometry template | Spatial layout template | Typography timing template |
| --- | --- | --- |
| ![Neutral point geometry](skills/cinematic-point-cloud/assets/templates/reference.svg) | ![Neutral panel layers](skills/spatial-interface-motion/assets/templates/layers.svg) | ![Neutral reveal timing](skills/soft-type-reveals/assets/templates/timing.svg) |

## Use a skill

Clone the repository, then copy the desired directory from `skills/` into your agent's skill directory. Keep its `SKILL.md`, `references/`, `scripts/`, `agents/`, and `assets/` together. Visual packages include reusable Canvas2D modules; the entry point and delivery package provide their own workflows and helpers.

```bash
git clone https://github.com/LIghtJUNction/motion-skills.git
```

**Start with the manual entry point `$motion-skills` (Claude Code: `/motion-skills`).** It reads the catalog and loads only the necessary child instructions. Install the entry point and desired children together in the same skills root. Installing only the entry point allows catalog inspection, not execution of missing children.

```bash
# Codex: install the collection, retaining the sibling directory layout.
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
cp -R motion-skills/skills/. "${CODEX_HOME:-$HOME/.codex}/skills/"
# For Claude Code, use $HOME/.claude/skills as the destination.
```

Supply content, duration, aspect ratio, and delivery format. You can also invoke `$cinematic-point-cloud`, `$spatial-interface-motion`, or `$soft-type-reveals` directly. For a finished video, explicitly invoke `$github-video-embed` to publish it in an authorized repository's README without rerendering. Neither invocation implies permission to publish or force-push.

The instructions contain recommended production ranges, rather than a fixed script. Change the copy and geometry while retaining the selected hierarchy, motion relationships, and contrast.

## Render the project film

Requirements: Node.js 20 or newer, FFmpeg on `PATH`, and DejaVu Sans or a supplied TTF/OTF font. The renderer uses one pinned Node package, `@napi-rs/canvas`.

On Debian or Ubuntu, install `ffmpeg` and `fonts-dejavu-core`; on Arch Linux, install `ffmpeg` and `ttf-dejavu`. Font files remain outside the repository.

```bash
cd motion-skills
npm ci
npm run validate
npm run check:motion
node tools/soundtrack.mjs dist/soundtrack.wav
npm run render -- --audio dist/soundtrack.wav --output dist/motion-skills-promo.mp4
```

The default export is 1920 × 1080 at 60 fps, with a 36-second timeline. The release film uses the original synthesized score produced by `tools/soundtrack.mjs`; the renderer exports silent video when `--audio` is omitted. Animation state is calculated from time, so a still frame and the matching video frame share the same composition.

```bash
# Render a lighter preview.
npm run render -- --width 960 --height 540 --fps 30 --output dist/preview.mp4

# Export one frame at 12 seconds.
npm run render -- --poster 12 --output dist/poster.png

# Supply an optional audio track.
npm run render -- --audio path/to/audio.wav --output dist/film-with-audio.mp4

# Supply a TTF or OTF font, registered under the renderer's font alias.
npm run render -- --font path/to/font.ttf --output dist/custom-font.mp4

# Open the local preview.
npm run preview

# Regenerate the editable SVG reference templates.
npm run templates
```

The local preview is available at `http://127.0.0.1:4173`. `FONT_PATH` also selects a custom font for native rendering and motion checks. The film's own name and copy live in its presentation implementation, with shot timing in [promo/storyboard.json](promo/storyboard.json).

## Repository layout

```text
skills/             Independent skill packages
catalog.json        Machine-readable skill list
studio/             Project film implementation
promo/              Film storyboard and shot timing
tools/              Rendering, preview, and validation commands
docs/               Production and extension notes
```

Each skill contains a concise `SKILL.md`, focused references, agent metadata, and neutral SVG templates; visual skills provide drawing modules. Add a new skill as a sibling directory and register it in `catalog.json`. Run `npm run catalog:sync` and `npm run validate` to refresh the manual entry point index. Existing skills remain independently usable.

## Design principles

- Keep the composition readable before adding motion.
- Express timing in seconds and geometry in scalable coordinates.
- Preserve identity and direction across continuous transformations.
- Give each visual event a clear arrival and a readable hold.
- Store editable templates and code in Git; distribute rendered media through releases.

See [production notes](docs/production.md) for implementation details, [release notes](docs/release-v0.1.0.md) for the first release, and [CONTRIBUTING.md](CONTRIBUTING.md) for the skill contract.

## License

Code, skill instructions, and authored vector templates are available under the [MIT License](LICENSE). External fonts and audio supplied during rendering retain their own licenses.
