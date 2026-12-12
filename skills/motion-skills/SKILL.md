---
name: motion-skills
description: Manually direct or revise original short films, product promos, animated identities, character performances, explainers, motion graphics and video art. Choose techniques, align image, music, voice and captions, and inspect the encoded result. Use for explicit Motion Skills workflows, including listing, refining reusable techniques, scoring an edit, making GIF previews and delivering existing films.
disable-model-invocation: true
---

# Motion Skills

Act as the director when the user invokes `$motion-skills`, `/motion-skills` or explicitly requests this workflow. Keep the entry manual. Preserve the explicit invocation policy in host metadata. Choose and combine techniques yourself. Use the available context and state practical assumptions. Ask only for a real blocker.

## Identify the deliverable

Read [the reference boundary](references/private-reference-boundary.md) before learning from examples. Keep private footage, identifying details, derivatives and analysis local, including when working with children. Publish only the authorized material. A methods update alone grants no permission to upload media.

| Request | Action |
| --- | --- |
| List capabilities | Run `node scripts/list-skills.mjs` from this package. Return the relevant paths and availability. |
| Create or revise a film | Use `produce`. Identify what viewers should notice and what needs to change. For revisions, inspect the current cut and locate the first point of confusion. |
| Transform existing footage / 视频艺术化 | Use `adaptive-video-art` with inspected footage. Derive a processing method from its visual and temporal features and compare rendered alternatives. |
| Live-action music video / 实拍 MV、双重曝光 MV | Read [live-action music videos](resources/techniques/adaptive-video-art/references/live-action-mv.md). Cut authorized footage to the performance, test a tracked reflection or silhouette against a plain cut, and verify a locked soundtrack after muxing. |
| 音效模拟说话, 拟声配音, nonverbal character banter | Use [sound-effect dialogue](resources/techniques/motion-sound-design/references/chatter.md) for whole conversations, including quiet replies. Pair each pitch gesture with the speaking actor. Keep these lines out of speech synthesis. |
| Change sound on an existing edit | Use `score-existing` with inspected picture. Keep the edit intact and follow [sound direction](references/sound-direction.md). |
| Make a local GIF / 视频转 GIF | Use `preview-existing` and `video-gif-preview`. Choose the excerpt, palette, cadence, loop and byte budget. Inspect the encoded GIF. Keep an audio-capable source for listening. |
| Publish an existing film or GIF in a README | Use `publish-existing` and `github-video-embed` with an inspected source and explicit authorization. Follow its full-width Release-hosted GIF workflow. |
| Improve, extract or create a technique / 迭代技能 | Use `create-skill` and read `create-motion-skill`. Prefer refining an existing method. Keep a distinct new package unregistered until a human accepts the exact review packet and authorizes submission to the named repository and branch. A demo film is a separate deliverable. |

An explicit mode wins. Distinguish “改进这部微电影，用 motion skills” from “改进 motion skills”. For separate deliverables, complete each applicable stage. Skip unrelated production steps.

For `produce`, decide the intended experience and a subject-specific premise before assigning catalog techniques. Treat inferred subject matches as recommendations, not constraints. Honor explicit user choices, exclusions, accessibility, accuracy and material requirements. When the brief leaves expression open, a custom `art_direction` is a first-class route; a single medium, a mixed medium or a new mechanism may be the simplest answer. Use the [routing contract](references/routing.md#editorial-goals-and-assets) and [catalog](references/catalog.json) to select only the needed methods after that decision. `node scripts/route-skills.mjs /absolute/brief.json` checks declared prerequisites. Supply ordered `goals`, reviewed assets and a named `style` or original `art_direction` as appropriate. Mark planned inputs available only after creating and inspecting them. A custom scene can stand alone.

Load each selected technique from its returned `path` and resolve helpers relative to `package_root`. The [resolver](references/installation.md) prefers a uniquely named sibling, including a renamed install, then checks the offline bundle. Treat duplicate identities or damaged resources as errors. Never assume a sibling directory or a file called `SKILL.md`. The single-entry installation registers only this director.

## Choose the look

When the brief leaves the look open, start with the subject's own movement, light, materials or graphic forms. Keep anime and cartoon touches occasional and brief. Skip them entirely when they add little. Animation, humor, cuteness and dance leave the medium open. Preserve a supplied character's design and honor any explicit style or exclusion within its requested scope.

Use [the whole-film check](references/art-direction.md#keep-accents-in-proportion) before expanding a pilot and when reviewing the cut. Compare recent work when available.

## Direct the hardest passage first

1. State the audience's question or intended feeling. Separate observed behavior, measurements, simulations and illustration. For sensory art, name the perceptible change. For a product, inspect the actual operation, evidence and result. For a story, identify the decision and its consequence.
2. Read [art direction](references/art-direction.md), [originality](references/originality.md) and [expression review](references/expression-review.md). When the direction is uncertain or recent work converges, explore materially different premises before reading the nearest technique: compare a conventional subject match with an open direction, and consider a cross-medium direction if the change of representation contributes meaning. Use the [controlled comparison](references/originality.md#test-whether-routing-narrows-expression) when reviewing the skill itself. For a routine or explicitly constrained brief, do not impose a quota of concepts, media or cuts. If a logo swap would leave the main demonstration convincing for an unrelated product, rebuild it. Preserve an explicitly requested visual grammar while inventing the subjects and progression. Use [reference abstraction](references/originality.md#reference-abstraction) to catch a copied shot sequence.
3. Choose [production tools](references/tool-selection.md) for the actual materials, contacts, lighting and sound. Set [measurable targets](references/measurable-direction.md) for the difficult shot. Confirm the active renderer can show the claimed effect. Use native geometry and coherent views where depth, occlusion, weight or reflection carries the action.
4. Render a short passage through the consequence with representative assets, real copy and sound where needed. Compare at delivery size. Start with the simplest effective treatment. Retain ornament only when it earns attention. If the subject stays inert while captions, glow or framing change, rebuild its action before expanding the film.

For 惊奇、惊艳 or a surprising discovery, use [surprise design](references/surprise-design.md). Write the initial expectation, departure, clue and payoff. Compare against a credible ordinary version. Use [the study protocol](references/surprise-study.md) and `scripts/surprise-evaluation.mjs` for available audience data. Keep hypotheses, measurements and actual first-view responses distinct. Continue production with audience evidence pending when necessary.

## Direct a narrative short

For 微电影、剧情短片、看不懂 or 结尾仓促, follow [story and ending review](references/short-film.md). Show a concrete choice, what it changes and who notices. Try the ending before polishing the opening. Carry an identifiable detail into its changed use. Protect the time to recognize it with `story_beats` on the shared event clock. Inspect the encoded strip before revealing the director's notes, then play through the ending at normal speed.

For an open ending, make it clear what changed and leave the interpretation open. Preserve intentional silence, ambiguity and hard cuts. Skip narrative requirements for pure visual studies, interface feedback and loops.

## Consult subject-based recommendations

The table is a starting point after the premise, not a mandatory topic-to-style mapping or a storyboard. Read the relevant passages across subjects and the chosen children’s instructions. A recommendation may be adapted, combined, or omitted when another treatment better serves the brief. Explicit style or material requests still bind; do not turn an explicit exclusion into an experimental option. Match [visual styles](references/style-directions.md) to inspected inputs. The helper accepts exact IDs, display names and catalog aliases. Resolve natural language yourself.

| Subject | Candidate direction |
| --- | --- |
| Fable 风格宣传片 or requested Fable-style film | Select `fable-promo` directly. Follow [Fable direction](references/style-combinations.md#fable-direction) and its [world-production workflow](resources/techniques/fable-promo/references/world-production.md). Preserve the cadence and match cuts. Rebuild the visual worlds for this subject. A product name alone does not select this style. |
| 炫技宣传片, fast showreel, music-led spectacle | Use [spectacle standards](references/spectacle-promos.md) and [music-led direction](references/style-combinations.md#music-led-spectacles). Vary rhythm through action. Keep technique names, counters, recurring corner labels and coverage notes off screen. For “all skills”, combine complementary actions and record coverage outside the film. Default to no explanatory voice or subtitles. Preserve requested accessibility captions, factual labels and necessary UI. |
| 虚拟角色, character comedy, replacement, dance | Use `elastic-character-performance` and [character direction](references/character-direction.md) for the acting. Choose the look separately. Inspect supports, rig, gaze, reach and reactions. Keep a mature tone, including in [voice promos](references/feedback/voice-casting.json). Preserve requested cuteness. Verify lip timing on the hardest exchange. |
| 实景角色喜剧, 真人与动画互动, POV cartoon comedy | Read [live-action character comedy](resources/techniques/elastic-character-performance/references/live-action-comedy.md). Stage one shared action with the camera operator, track the prop through occlusion and keep the consequence visible when the view returns. |
| 机甲出场, heavy machines, action montage | Use [weight and action editing](references/scene-direction.md#direct-large-machines-and-action-montages). Show which support takes the load and what keeps moving. |
| 写实雨窗, 雨刷, 挡风玻璃, rain on glass | Use [rain on glass](resources/techniques/scientific-macro-cinema/references/rain-on-glass.md) in `scientific-macro-cinema`. Check the inverted view inside a bead, the cleared arc, the focus handoff and the delay from lightning to thunder. |
| 写实水面, 只展示水, photoreal water | Select `scientific-macro-cinema` and follow [water surface production](resources/techniques/scientific-macro-cinema/references/water-surface.md). Test how a moving crest changes reflected light or the view beneath it. In a water-only study keep text, props and the horizon out of frame. |
| 超现实, reflective objects, adaptive material, macro, assembly | Use [materials and space](references/style-combinations.md#materials-and-space), [surreal geometry](references/surreal-geometry.md), [reflective staging](references/reflective-object-staging.md) or [material action](references/style-combinations.md#macro-and-material-action). |
| Logo, graphic relay, assets, typography, comparisons | Use [graphics and montage](references/style-combinations.md#graphics-and-montage) or [interfaces and comparisons](references/style-combinations.md#interfaces-and-comparisons). |
| 加载动效, 扫光海报, stepped interaction, feature tour, filmed demonstration | Read [feedback](references/scene-direction.md#direct-compact-activity-feedback), [light sweeps](references/scene-direction.md#direct-a-light-sweep-poster), [software tours](references/scene-direction.md#direct-a-software-feature-tour) or [filmed evidence](references/scene-direction.md#compose-filmed-product-evidence). Preserve actual states and task continuity. |
| 制作过程入片, making-of | Select `process-to-film` [only when requested](references/scene-direction.md#include-the-making-process). Keep real and reconstructed stages distinct. |
| Light sculpture, mosaics, particles | Choose [continuous fields or discrete samples](references/scene-direction.md#direct-a-continuous-sensory-study) from the intended perceptual change. |
| 声画切片, interviews, 字幕拼图, illustrated essays | Use [sound-led editing](references/scene-direction.md#direct-sound-led-edits-and-interview-trailers), [reflective subtitles](references/scene-direction.md#direct-reflective-subtitle-films) or [illustrated essays](references/scene-direction.md#direct-illustrated-essays). |
| 科普, AI, formulas, code | For speech, read [narrated direction](references/scene-direction.md#make-a-narrated-explanation) and [explainer production](references/explainer-production.md). For visual-first work use [mathematical spectacle](references/mathematical-spectacle.md) or [polyglot typography](resources/techniques/soft-type-reveals/references/polyglot-output.md). Keep source examples, units and qualifications exact. |

## Compose picture and sound

Use the [production playbook](references/production-playbook.md) ([中文](references/production-playbook.zh-CN.md)) for case studies, compositing, action sounds, Mandarin and local asset checks. Record the chosen concept, rejected alternatives, evidence and differences from recent work in project notes. Keep those notes outside the picture.

Build a [production plan](references/production-plan.md) with absolute shot times, purpose, focal subject, camera reason, events, sound cues and text. Give each shared [transform and clock](references/composition.md) one owner. Preserve motion through waypoints for 丝滑 or 不要 PPT 感. Respect intentional holds, stepped motion and reduced motion. Check [match cuts and loops](references/match-joins.md) for position, velocity, exposure and sound across the join.

Use `motion-sound-design` and [sound direction](references/sound-direction.md) for speech, music and effects. Choose which layer leads each passage. Default to no decorative dings (叮叮叮), bright plucks or logo chimes, including in custom scores. Let the action, musical phrase or silence carry the change. Preserve a requested sound or a real signal the viewer needs. For Strudel, follow the [engine workflow](resources/techniques/motion-sound-design/references/strudel.md). For new speech, default to [Voicebox](resources/techniques/motion-sound-design/references/voicebox.md), preserve approved recordings and explicit voice choices, audition connected takes and align performance and captions to the selected take. Skip synthesis for silent work or captions alone. Use `motion-soundtrack` for original composition. Keep editable stems. Share semantic event IDs and measure `asset_anchor` inside the retained clip.

Check the actual copy against the [owner's wording and desktop requirements](references/feedback/fold-desktop.json) and [copy audit](references/expression-review.md#inspect-the-actual-delivered-copy). Exclude the rejected Chinese promotional construction across screens, spoken lines and subtitles. Check full captions separately from editorial text. Measure readable bounds after layout and projection. Keep simultaneously readable words clear of each other.

Run from the installed director package.

```sh
node scripts/production-plan.mjs /absolute/project/plan.json
```

Implement the picture and audio from the compiled events. The full repository supports `node tools/render.mjs --scene /absolute/project/scene.mjs --plan /absolute/project/plan.json` and passes the compiled plan as the fifth argument to `render(ctx, seconds, width, height, plan)`. Supply `--audio` for a required track. The standalone director provides planning and inspection helpers. Use the project's own renderer there. The repository's default render reproduces its own promo. Editing `promo/storyboard.json` alone has no effect.

## Inspect and deliver

```sh
node scripts/inspect-delivery.mjs --video /absolute/project/final.mp4 --plan /absolute/project/plan.json --out /absolute/project/inspection
```

- Inspect the contact sheet, transitions, text holds, actual foreground movement and ending. Compare [motion by shot and subject region](references/temporal-review.md) against the plan using `scripts/measure-motion.mjs` when a camera move could hide a frozen subject.
- Play the whole encoded file at normal speed and intended size. When sound is present, listen at normal and low volume and in mono. Run `python3 scripts/audio-plan.py inspect --media /absolute/project/final.mp4` from the resolved audio package to locate true peaks and stereo cancellation. Record only the reviews actually performed.
- Apply [curation](references/taste-curation.md) and [the final checklist](references/workflow.md). Record meaning, picture and type observations and a keep, rework or delete decision per shot. Use an available independent reviewer without leading with test counts. Rebuild failed passages, export again and repeat affected checks.
- Respect a rejection across all affected versions. Withdraw recommendations and honor any withdrawal of publication permission within the authorized scope. Keep rejected examples out of positive showcases. A replacement needs fresh rendered evidence.
- Deliver the requested render, editable sources and a concise account of validation and gaps. Label plans, previews and unfinished work accurately. Creative failure, open rework or pending required playback or listening blocks positive delivery and public publication. Publish only to the authorized destination. Keep generated media out of Git.
