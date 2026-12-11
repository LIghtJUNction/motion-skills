---
name: soft-type-reveals
description: Design product-specific typographic motion from the message, audience, language and viewing context. Use restrained blur-to-sharp reveals only when they support the content; rebuild hierarchy, composition and rhythm instead of applying one title template throughout. Use for titles, captions, interface labels, verified polyglot code and formula montages, and presentation text with deliberate, readable timing, expressive clear/diffuse type, or procedural text material with local refraction, temporal outline echoes and coherent strip displacement. Protect required reading layers. Use bounded pixel resolves, stable semantic slots and moving text lenses with exact readable endpoints. Direct reflective subtitle collages, 字幕拼图 and text-led essays with connected semantic units, accurate bilingual pairing and deliberate reading and thinking intervals. Keep a steady reading path through illustrated action and multi-voice interview trailers.
---

# Soft Type Reveals

Begin with the actual message and its place in the product story. When a soft reveal helps, resolve blur and movement into a crisp, readable line. A static title or a different entrance is equally valid when it communicates better.

## Decide whether text belongs

For a visually driven spectacle promo, default to removing explanatory text. Do not add recurring corner skill names, chapter labels, counters or subtitle-like commentary to demonstrate this skill. Moving a caption to the center, putting it inside a scene or fading it in again on every cut does not remove its explanatory function. Use [spectacle promo standards](../motion-skills/references/spectacle-promos.md).

Keep text only for a job supported by the brief: required product wording, necessary UI or evidence labels, requested captions, or typography whose visible form and transformation are themselves the subject. An explanatory paragraph does not qualify merely because its letters move. If the current feedback requests removal, apply that preference instead of retaining text for coverage. Recompose the whole image after deletion; do not leave a small illustration and empty caption bands.

## Product-specific design — required

Apply these rules even when this skill is invoked directly, without the collection's entry point.

1. Identify the audience, language, viewing size, actual product claim, and evidence supporting that claim. Use supplied copy or verified material; do not invent capabilities or metrics to fill a title sequence. For a typography study, state its visual and reading objective instead of making product claims.
2. Decide what the viewer should read, understand and notice in each shot. Build hierarchy and phrasing around that purpose. Do not replace a product demonstration with interchangeable slogans simply because they fit the sample title layout.
3. Consider materially different narrative, typographic and compositional treatments before choosing one. Compare how the message is organized, where it appears in relation to the subject, and how the reading rhythm works. A new font or accent color alone is not a new direction. Record the reasons for the selected treatment.
4. Choose motion per message: whether an entrance is needed, which unit should move, when information becomes readable, and how it leaves. Do not apply the same upward blur-and-fade to every title by habit. Keep a coherent system without making every shot identical.
5. Compare the plan with the bundled references and accessible recent work. Identify meaningful differences in narrative, layout and rhythm, and state when historical work is unavailable. Reject simple word, logo, font or color replacement as a finished design.

Do not directly fill the sample text slots or copy its title sequence. If soft reveals weaken clarity, distract from product behavior, or do not fit the brief, omit them and use a suitable treatment. Do not add random staggering, decorative glyph motion or extra effects merely to claim novelty. Preserve brand requirements, legibility and appropriate reading time.

## Workflow

For 播客预告 or a text-led interview, read [interview windows](references/interview-windows.md). Keep speaker identity and pauses intact. Use [turnWindow](scripts/turn-window.mjs) to move a margin independently of the text when that helps the exchange.

For 插画叙事 or words sharing a story with a drawn character, compose with `elastic-character-performance` and read [illustrated essays](../elastic-character-performance/references/illustrated-essays.md). Let the image supply an observable situation or action and the wording add context, qualification or a changed interpretation. Use [phrase activation and picture ownership](references/reflective-subtitle-collage.md#activate-phrases-without-moving-the-reading-path) to manage pending/current/context text, stable shaping and subject clearance; choose one attention owner per interval.

For 字幕拼图, reflective essays or a text-led film intended to prompt reconsideration, read [reflective subtitle collage](references/reflective-subtitle-collage.md). Build a connected argument from authorized sources or original writing; give each strip a reasoning role and each translation pair the same meaning. Convert a static collage into an intentional reading timeline, preserve useful context and provide a thinking interval after the final new words. This treatment can own the primary scene when typography carries the argument. Compose with the audio methods for requested music.

For artistic mathematical notation, use [mathematical spectacle](../motion-skills/references/mathematical-spectacle.md). Shape exact formulas to vector paths, preserve semantic groups, fraction baselines, scripts and accents, and rasterize only at sufficient projected scale. When a glyph becomes a meaningful graphic witness, preserve the anchor and restore a sharp reading pose; avoid repeating centered formula cards.

For a shared operation moving through programming languages, assembly and WebAssembly text, read [polyglot output as kinetic type](references/polyglot-output.md). Establish authoritative source examples and one exact output, classify excerpts, retain platform and host conventions, then direct uneven reading and recognition intervals. Give syntax, graphic glyph material and computed formula witnesses distinct roles.

1. Complete the product-specific design above, then set the final copy, font, maximum line width, alignment, and safe margins.
2. Break text into meaningful units for its language and role. Keep words and glyphs intact where separation would impair reading; line-level animation is one useful technique, not a required visual identity.
3. Fit the final sharp layout to the composition. Add only the opacity, translation or blur needed for the chosen entrance.
4. Use [references/timing.md](references/timing.md) to implement and measure that treatment. Derive the actual rhythm from message complexity and surrounding actions.
5. Coordinate text with the surrounding motion. Protect dense reading intervals without forcing every shot into the same geometry-then-title sequence.
6. Inspect the fully sharp frame and watch the complete reading interval at delivery speed.

## Technical sample values

These values describe one quiet reveal study at a 1080 px canvas height. They are not a universal palette, typography system or timing template. Choose the actual font, layout and movement from the brief; scale design-pixel values proportionally and measure reading time in the target language.

| Property | Sample value |
| --- | --- |
| Stage | `#171717` or another quiet, high-contrast surface |
| Text | Near white with a neutral sans-serif |
| Short title | 80–110 px |
| Supporting line | 40–46 px |
| Vertical travel | 6–16 px |
| Initial blur radius | 8–16 px |
| Entrance | 0.25–0.45 s |
| Line stagger | 0.04–0.08 s |
| Sharp hold | 1.20–2.50 s for brief sample titles; measure actual reading load |
| Exit | 0.18–0.30 s |

Keep blur brief. The final pose must be fully sharp, opaque, and stationary apart from a deliberately designed parent movement.

## Hierarchy

Give each shot one primary message. Use size, spacing, and position to distinguish supporting text. Keep letter spacing restrained and review the actual script; wide tracking can reduce legibility in compact text.

Use optical alignment where letter shapes make mathematical centering look uneven. Reserve enough surrounding space for the initial blur and travel so neither is clipped by the layout box.

## Motion rules

- When using the bundled soft entrance, start text slightly below its final baseline and ease into place. Choose another treatment when that movement has no purpose.
- If blur is used, resolve it early enough to protect the reading interval. The sample resolves it before position settles.
- Use line staggering only when it improves grouping or emphasis; a block may also arrive together or already be present.
- Avoid per-letter random delays, large spring bounce, or repeated blur pulses during a readable hold.
- Give the exit a clear end time before the next primary message occupies the same region.

For a meaningful local wording change, use a measured semantic slot while keeping unchanged context stable. A sentence can also persist across several image cuts without replaying its entrance. Read [timing and sentence continuity](references/timing.md); preserve script-aware shaping, grammar and the final reading interval.

Read [localized distortion and crisp handoff](references/localized-warp.md) when a brief spatial disturbance serves the message. Keep final text layout authoritative and resolve the visual effect before reading begins.

For bounded pixel reveals, changing word blocks or a moving text lens, read [local text fields](references/local-text-fields.md). Use its WebGL2 helper when actual per-pixel coverage or displacement is needed. Keep cell identities in layout coordinates, share an event clock, preserve unchanged context, and restore exact endpoint images. The same reference separates a persistent subject, scrolling document text and a viewport effect layer; those three layers have independent coordinate owners.

For expressive type, read [clear and diffuse type](references/focus-counterpoint.md). Separate the sharp language layer from the sampled graphic layer, assign reading roles before cropping or splitting, and count essential holds only after complete restoration. Whole-layout nesting may turn an outgoing composition into a new detail; keep necessary captions outside that transform.

For typography or code used as a material, read [procedural type materials](references/procedural-type-materials.md). Use its inverse sampling maps, temporal outlines and restoration envelope only for the chosen passage. It also routes shared character/dot fields and growing ink contours to their existing owners. Inspect the neutral [material relationships](assets/templates/type-materials.svg); recompose the actual subject rather than filling a preset montage.

## Reference assets

Inspect the neutral [text composition](assets/templates/reference.svg) and [timing template](assets/templates/timing.svg) to understand spacing, sharpness and property timing. They demonstrate techniques, not finished layouts to refill. Rebuild hierarchy, placement and rhythm around the actual message and product imagery.

## Reusable module

[scripts/type-motion.mjs](scripts/type-motion.mjs) exports pure timing and Canvas2D text helpers. It has no package imports.

| Function | Inputs and result |
| --- | --- |
| `revealState(time, options = {})` | Returns `{opacity, y, blur}`. Timing options are `start`, `end`, `enter`, and `exit` in seconds; `offset` and `blur` use pixels; `blurFraction` sets the portion of the entrance used to resolve blur. |
| `drawText(ctx, text, x, y, time, options = {})` | Draws one line with the reveal state. Text options include `size`, `weight`, `color`, `align`, `family`, `opacity`, and `letterSpacing`, plus the timing options. |
| `drawWords(ctx, text, x, y, time, options = {})` | Centers a space-delimited phrase and offsets each word's `start` by `stagger` seconds. Other text and timing options pass through. |

`revealState` defaults to a 0.42 s entrance, 0.28 s exit, 14 px travel, and 9 px blur. Blur resolves in the first 70% of the entrance, opacity reaches its target in 85%, and position finishes at 100%. `end` marks completion of the exit. Keep the interval long enough for the entrance, reading hold, and exit. For scripts without spaces, use `drawText` per complete line or a caller-defined phrase segmentation.

These defaults reproduce one technical study. Set relevant options explicitly for the chosen treatment. The helper implements a specific opacity/vertical-travel/blur family; it is not a general typography director. Use a project-specific timing or drawing layer for other behavior rather than forcing the entire film through this function. `drawWords` centers space-delimited words and does not implement general text shaping, wrapping or script-aware segmentation.

The default font family is DejaVu Sans with common sans-serif fallbacks. Load an appropriate font before drawing. Blur uses the Canvas2D `filter` property; verify that the chosen rendering context implements it. Coordinates use the caller's current context transform.

The [text-field module](scripts/local-text-field.mjs) adds `createTextFieldRenderer`, `prepareTextFieldState`, `sampleTextField` and `cellNoise`. It operates on already shaped source images; it does not choose copy, lay out text or simulate physical glass. Read the [field contract](references/local-text-fields.md) before use, inspect the [neutral diagram](assets/templates/local-text-fields.svg), and use the [runnable study](assets/text-field-study.html) to examine local replacement and displacement separately. Keep its example copy and composition out of production defaults.

## Acceptance

- With the name and logo hidden, the copy's organization and relationship to the visuals still support the intended product task or result. If only replacing a few words makes the sequence equally suitable for an unrelated product, redesign the narrative and layout before final export.
- Each use of blur, motion or staggering has a content or reading purpose. Repeating the sample reveal everywhere does not satisfy the design requirement.
- The chosen hierarchy, placement and rhythm differ from inspected examples for stated reasons. For a typography study, evaluate its declared visual and reading objective instead.
- The complete message reaches a fully sharp pose.
- Reading time begins after the last required line becomes legible.
- No glyph, accent, or script-specific mark is cropped.
- Text stays readable against both quiet and moving backgrounds.
- A reduced-motion variant can use an opacity-only entrance when the delivery context requires it.

Technical timing and legibility checks do not establish originality. If the concept is still a template reskin, revise the story and affected shots, then review a new preview before final export.
