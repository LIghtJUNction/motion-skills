# Open Frame — a Motion Skills film

[中文](showreel.zh-CN.md) · [Return to the exhibition](../README.md)

**[Watch or download the full 72-second film](https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v1/motion-skills-film.mp4)**

<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v1/motion-skills-film.mp4">
  <img src="https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v1/motion-skills-film.gif" alt="Open Frame — an editable frame moves through paper, clay, ink, fiber and spatial compositions. This silent 12-second preview links to the full 72-second film with sound." width="100%" />
</a>

**One editable frame, many ways to move.** *Open Frame* follows a pair of brackets through folding, pressing, weaving, assembly and changes in space. Its 27 shots combine 20 motion techniques under a Fable-style edit, preserving a recognizable contour as the material and action change. The [production plan](../studio/showreel/plan.json) records the shots, selected techniques and reading intervals.

The full film runs for 72 seconds at 1920 × 1080 and 30 fps, with an original soundtrack. The GIF above is a silent, 12-second preview. The [Release manifest](https://github.com/LIghtJUNction/motion-skills/releases/download/showreel-2026-12-08-v1/manifest.json) identifies the rendered source commit and the media checksums.

## What the film demonstrates

| Technique group | What happens on screen |
| --- | --- |
| Material and drawing | Paper folds, clay changes pose, ink settles and fiber grows; fabric, paint, pixels and schematic linework interpret the same frame. |
| Editing and reveal | Match cuts preserve the contour; palette changes, figure–ground inversion and layered masks change how it reads. |
| Form and space | Parts assemble, layers separate, coherent points retain the shape and a continuous field changes its surface. |
| Selection and revision | Six real skill IDs explain their roles; a shared timeline aligns form, material and sound; changing `depth` alters one of two views running on the same clock. |

These are original visual illustrations, including the routing diagram and parameter controls. They are not recordings of a product interface or physical measurements. The underlying manual invocation, method selection and composition rules are documented in the [director](../skills/motion-skills/SKILL.md); the [film source](../studio/showreel/README.md) explains how this particular demonstration implements them.

## Make a film for your own project

Install the director:

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

Invoke it manually and describe the project, audience, duration and destination. The director then selects and combines relevant available techniques. You can request a style without naming every child skill. See the [installation and invocation guide](guide.md#install-the-director) for host-specific details.

```text
$motion-skills Make a 72-second promotional film for this project.
Read the repository and explain its actual mechanism through motion.
Use Fable-style match cuts, varied materials and a measured-to-fast rhythm.
Choose and combine suitable techniques, develop original imagery,
render the film, and inspect the full timeline before delivery.
```

## Edit and render the source

The film is authored in [film.mjs](../studio/showreel/film.mjs) and [materials.mjs](../studio/showreel/materials.mjs), with timing in [plan.json](../studio/showreel/plan.json) and music in [showreel-score.mjs](../tools/showreel-score.mjs). Its 19 object sounds resolve their onset times from the same named events as the visuals. The MP4 and GIF live in the versioned Release; editable code remains in the repository.

With Node.js 20 or newer, FFmpeg, DejaVu Sans and Noto Sans CJK installed, run from the repository root:

```bash
npm ci
node tools/render-showreel.mjs
```

The command fetches a pinned, checksum-verified Space Grotesk font, then produces the film, README preview, render manifest and technical inspection in `dist/showreel/`. The [production notes](../studio/showreel/README.md) document technique ownership, source provenance and the scope of completed checks. The [publication workflow](../.github/workflows/showreel-release.yml) binds each Release to its source commit and checks asset digests before reusing an upload; a changed film requires a new Release version.

[Open the Release](https://github.com/LIghtJUNction/motion-skills/releases/tag/showreel-2026-12-08-v1) · [Explore the skills](guide.md#explore-the-collection)
