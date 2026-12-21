# Motion Skills

[中文](README.zh-CN.md) · [Resources](docs/resources.md) · [Films](docs/gallery-index.md) · [Guide](docs/guide.md) · [Local video models](skills/motion-skills/references/local-video-models.md) · [Astra video skills](docs/astra-video-skills.md) · [Cinematic City Blender](skills/motion-skills/references/astra-city.md)

Motion tools for coding agents. Browse 44 reference cards, edit 61 SVGs, or render a film and its score from source.

<!-- github-gif-gallery:start -->
<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/ada-promo-2026-12-22/Motion-Skills-Ada.mp4">
  <img src="https://github.com/LIghtJUNction/motion-skills/releases/download/ada-promo-2026-12-22/Motion-Skills-Ada.gif" alt="A gold ball plays a melody on glass bars. A cursor stretches the last arc before the splash. Watch Motion Skills with sound." width="100%" />
</a>
<!-- github-gif-gallery:end -->

[**What Does a Line Sound Like?** · 52 s with sound](https://github.com/LIghtJUNction/motion-skills/releases/download/ada-promo-2026-12-22/Motion-Skills-Ada.mp4)　[Download project](https://github.com/LIghtJUNction/motion-skills/releases/download/ada-promo-2026-12-22/Motion-Skills-Ada-Source.zip)　[Ada style guide](skills/motion-skills/references/ada-promo.md)

## Install

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

> Use $motion-skills to stretch the letters in “motion skills”. Send the dot over the first i across paper mountains and a pixel city as the sun. Turn it into an eye, then scatter the iris into points that spell the name again.

For a rough cut, use [Audience review](skills/motion-skills/references/audience-review.md) to compare two edits and check what viewers would revisit. Open the [blind screening page](skills/motion-skills/references/blind-screen.html) locally.

## Run from the repository

Search the [Astra 6.3 video index](skills/motion-skills/references/astra-video.md), open a pinned source or start an editable Blender street, harbour or village shot.

```bash
npm run motion -- astra route "Blender city aerial"
npm run motion -- astra find --scope doc63
npm run motion -- astra city /tmp/ms-harbour harbour
```

Search, the offline gallery and the score example need Node.js 20+. Umbra also uses Python 3, NumPy, SciPy, g++ with OpenMP and FFmpeg.

```bash
npm run motion -- find reflection
npm run motion -- board motion.html
npm run motion -- demo score stems
npm run motion -- demo umbra film --draft
```

[Tools and dependencies](skills/motion-skills/references/installation.md) · [Water study](skills/scientific-macro-cinema/SKILL.md) · [Voice and Foley](skills/motion-sound-design/SKILL.md)

For a making-of sequence, use [Process to Film](skills/process-to-film/SKILL.md) to follow a structure through assembly and lighting into the final shot. [Two runnable examples](studio/process-study/README.md) · [中文说明](docs/process-to-film.zh-CN.md)

## License and upstream feedback

Rights-holder-owned Motion Skills materials in this version are made available under the [Motion Skills Upstream and Notice License 1.0-draft.1](LICENSE), a custom license based on AUL, not the original AUL and not OSI-approved. Prior [MIT grants](LICENSE-MIT) and separately licensed dependencies, media, fonts, and other third-party material are unaffected.

- **Fork and improve:** If you rely on this license, you must offer retained fixes, features, performance changes, tests and documentation to Motion Skills, even if your fork is independent or indirect, as a [reviewable PR](https://github.com/LIghtJUNction/motion-skills/pulls) or an accepted equivalent patch, generally within 30 days. Merge is not required. Keep license, attribution and source notices. The license defines protected-disclosure and authorization exceptions.
- **Copy or redistribute without changes:** If you incorporate all or a substantial part into a separate maintained project or redistribute it as a downstream package, you must notify the maintainer once per project, within 30 days, via [an issue](https://github.com/LIghtJUNction/motion-skills/issues/new) or [email](mailto:lightjunction.me@gmail.com). A link or non-sensitive project identifier, source version and what you copied are enough. This is required even without changes and does not replace an improvement submission. Ordinary installation and use need no notice.

Agents should read [AGENTS.md](AGENTS.md) before downstream work. The license text controls if a summary differs.

<!-- readmeter:views -->
![README](https://github.com/LIghtJUNction/gh-readmeter/releases/download/portfolio-readmeters/repo-1487723265.gif)![README views (estimated)](https://img.shields.io/github/downloads/LIghtJUNction/gh-readmeter/portfolio-readmeters/repo-1487723265.gif.svg?label=README+%E6%9F%A5%E7%9C%8B%E6%AC%A1%E6%95%B0%EF%BC%88%E4%BC%B0%E7%AE%97%EF%BC%89&style=flat-square&labelColor=24292f&color=087f70&displayAssetName=false)
<!-- /readmeter:views -->
