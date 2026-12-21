# Motion Skills

[English](README.md) · [资源索引](docs/resources.md) · [作品集](docs/gallery-index.zh-CN.md) · [使用指南](docs/guide.zh-CN.md) · [本地视频模型](skills/motion-skills/references/local-video-models.md) · [Astra 视频技能](docs/astra-video-skills.md) · [Cinematic City Blender](skills/motion-skills/references/astra-city.md)

给编程助手用的动效工具。44 张参考卡，61 份可编辑 SVG，画面和声音都能用代码重做。

<!-- github-gif-gallery:start -->
<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/ada-promo-2026-12-22/Motion-Skills-Ada.mp4">
  <img src="https://github.com/LIghtJUNction/motion-skills/releases/download/ada-promo-2026-12-22/Motion-Skills-Ada.gif" alt="金球沿玻璃琴键跳出一串音符。光标拉长最后一道弧线，落水的一拍也随之推迟。点击观看 Motion Skills 有声宣传片。" width="100%" />
</a>
<!-- github-gif-gallery:end -->

[**一条线的声音** · 52 秒有声宣传片](https://github.com/LIghtJUNction/motion-skills/releases/download/ada-promo-2026-12-22/Motion-Skills-Ada.mp4)　[下载工程](https://github.com/LIghtJUNction/motion-skills/releases/download/ada-promo-2026-12-22/Motion-Skills-Ada-Source.zip)　[Ada 风格制作指南](skills/motion-skills/references/ada-promo.md)

## 安装

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

> 用 $motion-skills 把「motion skills」的字母依次拉长。第一个 i 上的点跳出来，变成纸山和像素城上空的太阳。太阳眨了一下眼，虹膜散成光点，重新排出片头的字。

用[观众审片](skills/motion-skills/references/audience-review.md)找出最想划走和最值得回看的时刻。用浏览器在本地打开[两版盲看页](skills/motion-skills/references/blind-screen.html)，分别收集点赞、收藏和重播意愿。

## 从仓库运行

用 [Astra 6.3 视频技能库](skills/motion-skills/references/astra-video.md)按镜头需求查技法、读原文，或创建可编辑的 Blender 街区、港口和山村工程。

```bash
npm run motion -- astra route "Blender city aerial"
npm run motion -- astra find --scope doc63
npm run motion -- astra city /tmp/ms-harbour harbour
```

搜索、离线看图和配乐示例只需 Node.js 20+。渲染《蝶蚀》还需 Python 3、NumPy、SciPy、支持 OpenMP 的 g++ 和 FFmpeg。

```bash
npm run motion -- find 倒影
npm run motion -- board motion.html
npm run motion -- demo score stems
npm run motion -- demo umbra film --draft
```

[工具与依赖](skills/motion-skills/references/installation.md) · [微距水面](skills/scientific-macro-cinema/SKILL.md) · [配音与拟音](skills/motion-sound-design/SKILL.md)

想把搭建、装配和布光拍进成片，可用 [Process to Film](skills/process-to-film/SKILL.md) 跟随镜头从骨架走到成品。[两个可运行示例](studio/process-study/README.md) · [中文说明](docs/process-to-film.zh-CN.md)

## 许可证与上游回馈

此版本由权利人授权的 Motion Skills 原创内容采用 [Motion Skills Upstream and Notice License 1.0-draft.1](LICENSE)。这是基于 AUL 的定制许可草案，不是原版 AUL，未经 OSI 批准。此前授予的 [MIT 许可](LICENSE-MIT) 以及第三方依赖、媒体、字体等各自的授权不变。

- **Fork 后有改进：**如果依赖此许可，即便是独立 fork 或间接 fork，也必须通过[可审查的 PR](https://github.com/LIghtJUNction/motion-skills/pulls)或上游接受的等效补丁，把保留下来的修复、功能、性能改进、测试和文档回馈给 Motion Skills，一般应在 30 天内提交，不要求合并。保留许可证、署名和来源。涉及保密或缺少授权时按许可证正文的例外处理。
- **原样搬运或再分发：**如果把全部或实质部分搬入另一个维护中的项目，或打成下游包再分发，必须在 30 天内[开一个 Issue](https://github.com/LIghtJUNction/motion-skills/issues/new)或[发邮件](mailto:lightjunction.me@gmail.com)告知维护者。写清下游链接或非敏感标识、来源版本和搬运范围即可。每个下游项目告知一次，未修改也要告知，且不能替代改进回馈。普通安装和使用不用通知。

Agent 在做下游工作前请读 [AGENTS.md](AGENTS.md)。说明与许可证正文不一致时，以正文为准。

<!-- readmeter:views -->
![README](https://github.com/LIghtJUNction/gh-readmeter/releases/download/portfolio-readmeters/repo-1487723265.gif)![README views (estimated)](https://img.shields.io/github/downloads/LIghtJUNction/gh-readmeter/portfolio-readmeters/repo-1487723265.gif.svg?label=README+%E6%9F%A5%E7%9C%8B%E6%AC%A1%E6%95%B0%EF%BC%88%E4%BC%B0%E7%AE%97%EF%BC%89&style=flat-square&labelColor=24292f&color=087f70&displayAssetName=false)
<!-- /readmeter:views -->
