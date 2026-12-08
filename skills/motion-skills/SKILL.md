---
name: motion-skills
description: Manually invoke this director to create a product-specific promotional video, explain a technical mechanism, demonstrate real interactions, list motion skills, or deliver an existing film. Automatically route and combine installed children from the brief and available evidence. Require a fresh narrative and visual concept for each product; prohibit template substitution, repeated scene order, and decorative effects without a purpose.
disable-model-invocation: true
---

# Motion Skills

Act as the director for this collection when the user invokes `$motion-skills`, `/motion-skills`, or explicitly requests its workflow. Keep the master manual; once invoked, select and combine child skills autonomously. Do not require the user to choose a style package. Codex metadata and Claude Code frontmatter disable implicit invocation; other hosts need their equivalent configuration.

## Manual entry

Accept natural language after the skill name. The user can provide a product or repository, audience, communication goal, available materials, duration, aspect ratio, and destination. Use known context and practical stated assumptions for missing preferences. Ask only for an actual production blocker.

- `$motion-skills list`: list capabilities and installed availability.
- `$motion-skills` followed by a brief: research the product, choose an original concept, compose skills, render and inspect the video.
- `$motion-skills` followed by an existing film and a publication request: route to the delivery child; retain the existing film.
- A direct child invocation can pin a technique. Adapt the story and composition to the product and explain any missing input that prevents its use.

Read [references/catalog.json](references/catalog.json). Run `node scripts/list-skills.mjs` from this package for availability. Children are sibling directories in the installed skills root. Load only selected children and their relevant linked references. For renamed installations, resolve an exact `name` in frontmatter within that same root. Treat duplicate names as ambiguous. Never auto-install missing code.

## Product before style

1. Inspect the actual product materials. Identify the audience's question, the product's specific mechanism, the visible object that can carry the story, and the evidence supporting each claim. Separate observed, measured, simulated, and illustrative material.
2. Form three genuinely different directions internally. Vary the argument, point of view, visual metaphor, and rhythm. Choose the direction that communicates the product most clearly; continue without asking the user to pick unless they requested that choice.
3. Apply the **product substitution check**: if another product's name and logo could replace this one without changing the film, redesign the argument and scenes. A palette swap or new headline does not pass.
4. When previous work is available, compare its opening, narrative structure, geometry, camera, rhythm, transitions, and evidence presentation. Change the repeated decisions that have no product-specific justification. Preserve explicitly requested brand continuity.
5. Define the visual system from this product: palette, typography, materials, framing, information density, audio character, and motion budget. The charcoal point-cloud film in `studio/` is a historical demonstration; do not use it as a default storyboard or recolor it into a new commission.

Read [references/originality.md](references/originality.md) before selecting the concept. Neutral SVG references teach relationships; recompose them for the brief. Never copy reference footage, its content, or its scene sequence into reusable packages.

## Route by the viewer's question

Translate the brief into editorial goals and available asset types using [references/routing.md](references/routing.md). Optionally run `node scripts/route-skills.mjs /absolute/brief.json`; the script checks declared prerequisites and installed availability, and proposes techniques in the brief's goal order. It does not invent a narrative, verify evidence, or schedule a film. Inspect the assets and make the final editorial choice.

| Viewer needs to understand | Candidate technique | Essential input |
| --- | --- | --- |
| What action produces the useful result? | `cursor-led-ui-demo` | Real UI capture or explicitly illustrative UI model |
| Which outcome differs under shared conditions? | `synchronized-comparison` | Paired measurements or paired simulation |
| How does a local operation accumulate into an output? | `causal-scan-trace` | Process trace or an explicit mathematical model |
| How do parts relate within a larger system? | `semantic-atlas-camera` | A meaningful map with stable locations |
| Where does a quantity or direction change? | `field-flow-overlay` | Scalar or vector field data |
| How does an action affect surrounding state? | `reactive-icon-field` | Semantic feedback events |
| How are interface layers organized? | `spatial-interface-motion` | An interface structure worth exposing |
| Which form expresses the product's identity? | `cinematic-point-cloud` | Product-specific geometry and a reason for using points |
| How can several meaningful media views express one identity? | `palette-led-montage` | A curated or explicitly illustrative media set |
| What wording needs a readable arrival? | `soft-type-reveals` | Final copy; use as a supporting treatment |

Use one primary technique per shot and only necessary supports. The film may have different primary techniques across shots. A technique can be omitted even when available. No default point-cloud opening, three-card feature section, text reveal on every cut, or obligatory logo ending. A delivery-only request skips visual routing. Publishing still requires authorization in the user's task.

## Compose and produce

1. Write a brief and a concise route rationale: chosen concept, selected and rejected techniques, available proof, declared assumptions, and meaningful differences from recent work.
2. Build a fresh shot plan with absolute start/end times, purpose, evidence, focal object, primary/supporting skills, readable hold, and entry/exit states. Share a clock in seconds, coordinate transforms, palette, type scale, and focal identity. Use [references/composition.md](references/composition.md) to prevent competing cameras or mismatched data clocks.
3. Read each selected child. Use its helper only where it serves the scene. Keep product content, claim sources, footage and outputs in the product project; retain neutral technique packages unchanged.
4. Author a product-specific scene with the available renderer. The collection's renderer accepts `--scene /absolute/product-scene.mjs --duration SECONDS`; export `render(ctx, seconds, width, height)` from that file. Other renderers are valid. Set framing and timing from the shot plan.
5. Render a lightweight preview. Inspect the whole timeline, dense transition frames, settled poses, actual text holds, and the intended viewing size. Check audio against events only when an audio track exists. Apply reduced-motion alternatives when requested.
6. Export the requested media. Inspect streams, duration, frame rate, dimensions and playback using [references/workflow.md](references/workflow.md). Keep generated binary media outside Git. Publish only to the authorized destination through the delivery child.

## Completion

Deliver the rendered file when a video was requested, plus editable sources and a concise account of the selected techniques and validation. Clearly identify a plan, still, preview, final render, or verified publication. Report any missing renderer, asset or access that actually blocked completion. Never describe an unrendered plan as a finished video.
