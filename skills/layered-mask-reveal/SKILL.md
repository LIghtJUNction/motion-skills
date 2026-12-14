---
name: layered-mask-reveal
description: Expose hidden layers through apertures, moving covers or a shared light sweep.
---

# Layered Mask Reveal · 遮罩与扫光

**License / 许可:** [Current terms](MOTION-SKILLS-LICENSE) · [Prior MIT grants](MOTION-SKILLS-LICENSE-MIT). Read the current terms before downstream modification or redistribution.

Sweep a light across a folded poster. Map the beam to poster space with unprojectPoint, then measure the unobscured interval with longestClearHold.

For [控件与实景联动 · scene control](references/scene-control.md), use one drag to change the light and move an insert behind separate cutouts. Hold at the stop while the surrounding footage keeps moving.

**Assets**　[Vector](assets/templates/reference.svg)

**Code**　[coverage.mjs](scripts/coverage.mjs) · [scene-control.mjs](scripts/scene-control.mjs)

**Notes**　[Aperture](references/aperture.md) · [Helper API](references/helper-api.md) · [Light sweep](references/light-sweep.md) · [Material peel](references/material-peel.md) · [Structured coverage](references/structured-coverage.md)
