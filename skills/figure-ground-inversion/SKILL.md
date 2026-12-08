---
name: figure-ground-inversion
description: Preserve a product-specific silhouette across changing two-tone fields by making the subject's polarity complement the local background. Use for justified identity transitions, boundary stories and abstract contrast studies. Keep subject topology and field motion separate; avoid full-frame flashing, copied blob loops and decorative glitch templates.
---

# Figure-ground Inversion

Make one boundary remain readable while the surrounding field changes polarity. Treat the subject mask and the field as separate inputs to the same compositor.

## Choose a reason for inversion

1. Define the subject and the boundary the viewer should follow. Use the actual product's geometry, state or relationship.
2. State what the field change means. A crossing permission boundary, a change of editing context or a declared abstract contrast study may justify it. If polarity adds no meaning, use a stable background.
3. Compare different subject-field relationships before designing motion. Change the geometry, region order and pacing for the product; do not copy a central blob, rectangular glitch field or fixed alternation.
4. Keep labels and measured diagrams outside the inversion group when inversion would change semantic colors or hide evidence.

## Compose complementary masks

Define subject coverage `S(x,y,t)` and field polarity `B(x,y,t)` in one coordinate system. Use 0 and 1 for the two field states. Evaluate at matching spatial samples before antialias filtering; fractional inputs describe a normalized soft mix, not automatically the exact overlap of two geometric edges. Compute a normalized result:

`C = S + B - 2*S*B`

Outside the subject, the result follows the field. Inside the subject, it takes the complementary polarity. Map the result to two chosen palette endpoints with distinct luminance in a declared color space. Keep the subject and field transform consistent at every compositing step.

This rule describes a compositing construction, not a physical model or a recovered source technique. An editor's difference blend may be used when its color-space behavior matches the intended two-tone result; test the actual renderer instead of assuming blend-mode names guarantee equivalent pixels.

Keep field interiors close to the two endpoints. A whole-field fade through middle gray makes subject and field converge and can erase the silhouette. Prefer a spatially travelling boundary, a deliberate held cut, or an additional outline when the transition requires intermediate values.

## Control identity and rhythm

- Preserve a recognizable subject contour while a field boundary crosses it. If the contour also changes, define the correspondence or acknowledge a deliberate cut.
- Give contour deformation and field progression separate clocks or parameters. Make one dominant; avoid changing both unpredictably during a reading interval.
- Choose region sizes from the subject's critical detail and delivery resolution. A dense block field can obscure identity even when the binary formula is correct.
- Use a deterministic field or an authored region order. Randomize once only when the design actually needs irregularity.
- Keep the region boundary continuous across the subject and the surrounding field. An offset or mismatched camera transform breaks the effect.
- End at a known contour and field state; hand both to the following shot.

Do not reproduce rapid full-frame brightness alternation. Reduce motion by holding a few meaningful states, using local field changes and retaining a stable outline or background. Sound is optional; make beat-lock claims only after inspecting the actual exported audio.

## Composition contract

| Field | Agreement |
| --- | --- |
| Meaning | Subject identity, field meaning, actual/model/illustrative status |
| Coordinates | Subject and field spaces, transform owner, clipping bounds |
| Masks | Coverage ranges, field polarity, antialiasing and color-space convention |
| Time | Contour state, field progression, held cuts and reading intervals |
| Handoff | Subject contour/transform, field state, palette endpoints and focal anchor |

Read [compositing and sampling](references/compositing.md) for the helper contract, coincident-edge sampling and the middle-gray failure mode.

## Resources and acceptance

- [Mask helper](scripts/polarity.mjs) computes normalized complement mixing only; it does not draw a scene or prescribe a field.
- [Neutral diagram](assets/templates/reference.svg) shows one boundary crossing an abstract subject. Rebuild the subject and region progression for the brief.
- Inspect both field polarities, a crossing edge, small subject details and the final hold.
- Hold the subject fixed and move the field; the contour must remain attached and readable.
- Hold the field fixed and change the subject; verify intended topology and any cut.
- Check the actual renderer for edge halos, unexpected gray regions, clipping and lost semantic colors.
- Review the full exported sequence at delivery speed, separately from still-frame geometry checks.
