# Rejected study: A Curve Becomes a World

> **Negative example.** The project owner rejected this complete film. It has been removed from the promotional gallery; the fixed files and source remain for analysis. See the [recorded critique (中文)](three-film-critique.zh-CN.md) and [artifact-bound record](../studio/three-film/critique.json).

**Inspect the archived [48-second film with original sound](https://github.com/LIghtJUNction/motion-skills/releases/download/three-film-2026-12-08/motion-skills-three.mp4).**

<a href="https://github.com/LIghtJUNction/motion-skills/releases/download/three-film-2026-12-08/motion-skills-three.mp4"><img src="https://github.com/LIghtJUNction/motion-skills/releases/download/three-film-2026-12-08/motion-skills-three-preview.gif" alt="A Curve Becomes a World: one curve becomes a reflective ribbon, separated layers, a luminous fiber shell and a coordinated array. Click for the full Three.js film with sound." width="100%" /></a>

One sampled stroke becomes a surface, reveals its construction, gains light and joins a larger composition. The film uses real Three.js geometry, perspective cameras, surface shading and depth occlusion. Its soundtrack is original procedural stereo synthesis.

The technical opening uses control points and registered layers to make construction visible. The material sequence changes observation scale: fine fibers, thicker curved strands and an illuminated interior remain parts of the same spatial object. The final array gives each module its own light event before it resolves into the original stroke.

| Delivery | Specification |
| --- | --- |
| Full film | 48 seconds · 1920 × 1080 · 30 fps · H.264 / AAC |
| README preview | 10-second silent loop · 900 × 506 · 12 fps |
| Renderer | Three.js 0.187.0 |
| Audio | Original 48 kHz stereo score; no copied reference audio |
| Editable production | [Scene, timing and score](../studio/three-film/README.md) |
| Publication | [Versioned Release and manifest](https://github.com/LIghtJUNction/motion-skills/releases/tag/three-film-2026-12-08) |

## Technical mechanisms retained for study

- [Parametric Curve Anatomy](../skills/parametric-curve-anatomy/SKILL.md): stable curve frames, ribbon construction and registered separation. Its helper returns deterministic geometry buffers without a rendering dependency.
- [Luminous Fiber Volumes](../skills/luminous-fiber-volumes/SKILL.md): stable surface fibers, layered illumination, readable edge detail and finite light handoffs. Its helper keeps strand identity through spatial transformations.

Both techniques are bundled with the manual director. Install or update the single entry point:

```bash
npx skills add LIghtJUNction/motion-skills --skill motion-skills --global
```

The reusable packages describe mechanisms and neutral studies. The film's subjects, scene order, captions and score remain a separate authored example. The material treatment is illustrative; it does not claim a measured scattering simulation.

[中文](three-film.zh-CN.md) · [Collection guide](guide.md)
