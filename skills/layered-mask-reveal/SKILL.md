---
name: layered-mask-reveal
description: Reveal detail through apertures, moving covers, light sweeps or masks timed to musical accents (蒙版卡点).
---

# Layered Mask Reveal · 遮罩与扫光

**License / 许可:** [Current terms](MOTION-SKILLS-LICENSE) · [Prior MIT grants](MOTION-SKILLS-LICENSE-MIT). Read the current terms before downstream modification or redistribution.

Sweep a light across a folded poster. Map the beam to poster space with unprojectPoint, then measure the unobscured interval with longestClearHold.

For [蒙版卡点 · Beat-synced masks](references/mask-beats.md), trace real boundaries on two registered treatments of the same shot. Choose which regions trade places, stay lit or fill a gap on each audible attack. Save a clear view for the phrase ending.

For [控件与实景联动 · scene control](references/scene-control.md), use one drag to change the light and move an insert behind separate cutouts. Hold at the stop while the surrounding footage keeps moving.

**Assets**　[Vector](assets/templates/reference.svg)

**Code**　[coverage.mjs](scripts/coverage.mjs) · [scene-control.mjs](scripts/scene-control.mjs) · [mask-beats.mjs](scripts/mask-beats.mjs)

**Notes**　[Aperture](references/aperture.md) · [Helper API](references/helper-api.md) · [Light sweep](references/light-sweep.md) · [Material peel](references/material-peel.md) · [Structured coverage](references/structured-coverage.md)
