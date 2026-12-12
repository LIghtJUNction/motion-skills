# Motion Skills

<!-- readmeter:views -->
![README](https://github.com/LIghtJUNction/gh-readmeter/releases/download/portfolio-readmeters/repo-1487723265.gif)![README views (estimated)](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.github.com%2Frepos%2FLIghtJUNction%2Fgh-readmeter%2Freleases%2Fassets%2F872067893&query=%24.download_count&label=README%20%E6%9F%A5%E7%9C%8B%E6%AC%A1%E6%95%B0%EF%BC%88%E4%BC%B0%E7%AE%97%EF%BC%89&style=flat-square&labelColor=24292f&color=087f70)
<!-- /readmeter:views -->

[中文](README.zh-CN.md) · [Films](docs/gallery-index.md) · [Guide](docs/guide.md)

Motion Skills helps coding agents turn a brief into a short film. Start with an image, a feeling or even a strange noise. The agent plans the shots, animates the scene, designs the sound and renders the film.

<!-- github-gif-gallery:start -->
<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/take-flight-2026-12-12/Take-Flight.mp4">
  <img src="https://github.com/LIghtJUNction/motion-skills/releases/download/take-flight-2026-12-12/Take-Flight.gif" alt="A red paper plane skims the sea at night and flies over the mountains at dawn. Watch Take Flight with sound (40 seconds)." width="100%" />
</a>
<!-- github-gif-gallery:end -->

[**Watch Take Flight**](https://github.com/LIghtJUNction/motion-skills/releases/download/take-flight-2026-12-12/Take-Flight.mp4)　40 seconds · Original score　[Project files](https://github.com/LIghtJUNction/motion-skills/releases/download/take-flight-2026-12-12/Take-Flight-Source.zip)

## Make your first film

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

Choose your agent during installation, then try this prompt in a new conversation.

> Use $motion-skills to make a 40-second film. Turn a red cursor into a sheet of paper. Fold it into a plane, skim the night sea and fly over the mountains at dawn. Fold the plane into a play button. Let the creases set the beat.

## Tell the next story differently

In *Take Flight*, a paper plane skims the sea and soars over mountains. In *One Beat*, a dot on a record becomes the sun, a bouncing ball and a drop of water. Both scores run at 120 BPM. Both stories follow one object from scene to scene and back to where it started.

Try describing your last film in a sentence. Give the agent room to imagine the audience’s experience before choosing techniques.

> Use $motion-skills to make a 40-second short called *What’s Going On Upstairs?* My last film followed a character from scene to scene. This time, let us hear the neighbors upstairs first. Make us guess wrong a few times, then make us laugh. You choose the shots, the look and the ending.

When [comparing ideas](skills/motion-skills/references/originality.md), leave out the names and colors. What are viewers waiting for? What changes their minds? Does sound tell part of the story or just keep time with the cuts?

<details>
<summary>One promo brief, six independent pitches</summary>

We asked a coding agent to surprise viewers while showing the range of styles and capabilities in Motion Skills. We ran each version of the brief twice, independently.

| What the agent received | Moments from the two pitches |
| --- | --- |
| The brief and a short list of capabilities | A play button runs away. A clay figure climbs inside a progress bar stuck at 99%. |
| The same brief plus the repository’s directing guides | Rain falls upward. A diver waits an extra half beat. Both pitches use water droplets to dot the letter *i* in the title. |
| The previous film’s structure and a request to tell the story differently before choosing techniques | A monster takes one more step after the Foley artist stops. A sleepy neighbor conducts the whole building with a broom. |

Six written pitches tell us little about which approach makes a better film. One thing to try next is to keep notes on turning points and sound design across recent films. Revisit them when a new idea feels familiar.

</details>

[Art direction](skills/motion-skills/references/art-direction.md) · [Character performance](skills/elastic-character-performance/SKILL.md) · [Making-of shots](studio/process-study/README.md) · [Sound and compositing](docs/production-playbook.md)
