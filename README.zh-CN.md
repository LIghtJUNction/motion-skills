# Motion Skills

[English](README.md) · [资源索引](docs/resources.md) · [作品集](docs/gallery-index.zh-CN.md) · [使用指南](docs/guide.zh-CN.md)

给编程助手用的动效工具。44 张参考卡，61 份可编辑 SVG，画面和声音都能用代码重做。

<!-- github-gif-gallery:start -->
<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/umbra-2026-12-13/Umbra.mp4">
  <img src="https://github.com/LIghtJUNction/motion-skills/releases/download/umbra-2026-12-13/Umbra.gif" alt="蓝蝶飞过太阳，日冕散成鳞片，重新聚成双翼。点击观看 28 秒有声短片《蝶蚀》。" width="100%" />
</a>
<!-- github-gif-gallery:end -->

[**蝶蚀** · 28 秒有声版](https://github.com/LIghtJUNction/motion-skills/releases/download/umbra-2026-12-13/Umbra.mp4)　[下载工程](https://github.com/LIghtJUNction/motion-skills/releases/download/umbra-2026-12-13/Umbra-Source.zip)　[查看源码](skills/motion-skills/assets/umbra/)

## 安装

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

> 用 $motion-skills 拍一次日食。先让人以为眼前是太阳，等镜头拉远，才看出那是蝶翼上的一圈金斑。

## 从仓库运行

搜索、离线看图和配乐示例只需 Node.js 20+。渲染《蝶蚀》还需 Python 3、NumPy、SciPy、支持 OpenMP 的 g++ 和 FFmpeg。

```bash
npm run motion -- find 倒影
npm run motion -- board motion.html
npm run motion -- demo score stems
npm run motion -- demo umbra film --draft
```

[工具与依赖](skills/motion-skills/references/installation.md) · [微距水面](skills/scientific-macro-cinema/SKILL.md) · [配音与拟音](skills/motion-sound-design/SKILL.md)

想把搭建、装配和布光拍进成片，可用 [Process to Film](skills/process-to-film/SKILL.md) 跟随镜头从骨架走到成品。[两个可运行示例](studio/process-study/README.md) · [中文说明](docs/process-to-film.zh-CN.md)

<!-- readmeter:views -->
![README](https://github.com/LIghtJUNction/gh-readmeter/releases/download/portfolio-readmeters/repo-1487723265.gif)![README views (estimated)](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.github.com%2Frepos%2FLIghtJUNction%2Fgh-readmeter%2Freleases%2Fassets%2F872067893&query=%24.download_count&label=README%20%E6%9F%A5%E7%9C%8B%E6%AC%A1%E6%95%B0%EF%BC%88%E4%BC%B0%E7%AE%97%EF%BC%89&style=flat-square&labelColor=24292f&color=087f70)
<!-- /readmeter:views -->
