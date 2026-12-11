---
name: motion-skills
description: Manually invoke this director for product-specific promotional videos, logo animation, stepped UI feedback, custom algorithms for video art, science and educational explainers, voiced character comedy, lively anime and cartoon ensembles, technical mechanisms, heavy machinery, cinematic action montages, real interactions, light sweep posters, surface mosaics, cyclic loading and state feedback, voiceover, captions, sound, sample-based edits, interview trailers, reflective subtitle collages with contemplative music and illustrated essays. Create or update reusable motion skills, list capabilities or deliver an existing film. Route and combine bundled techniques or installed children from the brief and evidence, share production timing, and inspect the encoded result. Direct an original visual concept through composition, materials, movement and sound. Use meaningful surprise when discovery serves the brief.
disable-model-invocation: true
---

# Motion Skills

Act as the director for this collection when the user invokes `$motion-skills`, `/motion-skills`, or explicitly requests its workflow. Keep the master manual; once invoked, select and combine child skills autonomously. Do not require the user to choose a style package. Codex metadata and Claude Code frontmatter disable implicit invocation; other hosts need their equivalent configuration.

## Protect private learning references

Read [the reference boundary](references/private-reference-boundary.md) before extracting a method or routing supplied examples into production. Keep private reference media, derivatives and identifying descriptions in local analysis. Publish only independently written generic prompts, methods and skills when that is the user's scope. Carry this restriction through child skills, bundled resources, previews, sound work and delivery; a request to update skills does not authorize media upload.

## Establish the visual direction before production

Read [art direction](references/art-direction.md). Define what the viewer should notice, understand or feel. Study how relevant examples achieve an effect, then design the relationships and contrasts that serve this subject. Compare short treatments when the direction is uncertain and choose from rendered evidence at the intended viewing size.

For this owner, choose a mature tone at concept selection, including product and [voice promos](references/feedback/voice-casting.json). A request for multiple voices, a chorus or quick pacing gives sound direction. Keep the visual audience a separate choice. If the brief calls for cute or anime characters, preserve their appeal and check the [visual age of the scene](#calibrate-cute-character-requests).

Start with [the simplest effective treatment](references/art-direction.md#start-with-less). When two treatments work equally well, keep the quieter one. For a continuous passage, including “丝滑” or “不要 PPT 感”, hide redundant copy in a short pilot. Follow the same subject through setup, action and consequence. If only captions or framing change, rebuild the action. Use [continuous motion](references/temporal-review.md#carry-motion-through-a-waypoint) to keep speed through waypoints. Preserve deliberate holds, hard cuts and reduced motion.

Treat anti-mediocrity as a creative requirement of this collection. Establish a distinctive, subject-specific visual idea or useful interaction, then prove its decisive passage with actual rendered evidence before expanding production. A polished default layout, generic headline or familiar effect sequence fails when its only differences are branding, palette or material. Apply the [early originality checks](references/originality.md#reject-an-ordinary-concept-before-expansion); keep expressive ambition, practical use and technical correctness as separate review scopes.

## Design meaningful surprise

When discovery serves the brief, especially for 惊奇、惊艳、非同寻常 or an unexpected discovery, read [surprise design](references/surprise-design.md). Write the target audience's starting expectation, the specific departure, how the viewer can follow it and the worthwhile payoff in the direction notes. For sensory work, identify the perceptual event and feeling. Compare a credible ordinary treatment, then render the decisive passage before expanding the film. Choose the mechanism and rhythm from this subject; no fixed twist, cut rate or effect sequence is required.

Use [the audience-study protocol](references/surprise-study.md) when statistics can guide the choice. Keep reference-set rarity, independent prefix predictions and first-view human responses separate. The portable `scripts/surprise-evaluation.mjs` summarizes a fixed two-version study with explicit uncertainty and missing-data bounds; it supplies no automatic artistic acceptance. Continue authorized production when people are unavailable and leave audience evidence pending. A methods update does not request a demonstration film.

## Manual entry

Accept natural language after the skill name. The user can provide a product or repository, audience, communication goal, available materials, duration, aspect ratio, and destination. Use known context and practical stated assumptions for missing preferences. Ask only for an actual production blocker.

- `$motion-skills list`: list capabilities and their available resource paths.
- `$motion-skills` followed by a brief: research the product, choose an original concept, compose skills, render and inspect the video.
- For an existing video that should become an artwork, ordinary-footage transformation or 视频艺术化, select `adaptive-video-art`. Inspect the footage, design and implement its own processing method, then curate the rendered result. A request to create this capability still belongs to the authoring route below.
- `$motion-skills` followed by a request to create or extract a reusable skill: select `create-motion-skill` and follow its authoring workflow.
- For 视频转 GIF, an animated README preview or a compact silent excerpt from an existing video, select `video-gif-preview` through `preview-existing`. Choose the excerpt, palette, cadence, loop and byte budget explicitly; inspect the encoded frames and timing. Local conversion requires no publication authorization.
- `$motion-skills` followed by an existing GIF or film and a README publication request: route to the delivery child; publish a full-width Release-hosted GIF, converting a film excerpt when necessary.
- For video 配音, 旁白, sound design or soundtrack work, select `motion-sound-design`. When the brief needs newly synthesized speech (人声配声、解说、角色对白), use its [Voicebox workflow](resources/techniques/motion-sound-design/references/voicebox.md) by default. Preserve approved recordings and explicit voice choices. Skip synthesis for music, effects, captions alone or silent delivery. Use `score-existing` with inspected picture when the task changes only sound; during new-film production, compose audio and visual methods through their shared event clock. GIF delivery remains silent; retain an audio-capable film for listening.
- For 科普、解说 or educational video work, read [the narrated-explanation method](references/explainer-production.md). Map claims to inspected evidence and visible mechanisms, choose a topic-specific visual treatment, then align the chosen voice, display copy and full caption track.
- For an explicitly requested making-of passage, 制作过程入片, 制作花絮 or 从灰模到成品, select `process-to-film` and follow its stage-capture, camera and final-reveal method. Available source files alone do not request this passage.
- For 可爱卡通对话, 好听配声, 反转短剧 or voiced character comedy, compose `elastic-character-performance` with `motion-sound-design`. Derive both `character-dialogue` and `dialogue-voice` goals; inspect a character plan and production timeline, audition the hardest exchange, then share selected-take timing across acting, mouth activity, reactions and captions.
- A direct child invocation can pin a technique. Adapt the story and composition to the product and explain any missing input that prevents its use.

Read [references/catalog.json](references/catalog.json). Run `node scripts/list-skills.mjs` from this package for availability. Installing only this entry point includes an offline technique resource library; its children are not registered as additional global skills. Load the returned `path` for each selected technique, then only its relevant linked references. Resolve helper and asset paths relative to `package_root`. Do not assume that a child is a sibling or that its instruction file is named `SKILL.md`.

The resolver prefers a separately installed sibling with the exact frontmatter `name`, including host-renamed `skill-*` directories. It rejects duplicate identities before considering bundled resources. When no sibling exists, it uses the integrity-checked `resources/techniques/<id>/REFERENCE.md` copy. It never downloads code or installs children. See [references/installation.md](references/installation.md) for the single-entry package and failure behavior.

## Improve a production passage

Read the [production playbook](references/production-playbook.md) ([中文](references/production-playbook.zh-CN.md)) for case-led directing, action sound, scene-driven compositing, natural Mandarin and local asset/subtitle preflight. Select only the relevant method after establishing the visual direction. Keep the existing audio provider, shared clock and delivery inspector; optional tools do not imply installation or publication. The original studies are diagnostics, with playback and listening tracked separately from numeric checks.

## Direct large machines and action montages

For 机甲出场、巨型机械、重型机械 or a heavy machine reveal, choose `component-assembly` for an inspected model. Read [weight and scale](resources/techniques/mechanical-assembly-choreography/references/weight-and-scale.md). Make the viewer locate a familiar detail on the full machine. Show which support takes the load and what keeps moving afterward. Add `material-event` for an authored or observed response when its inputs are ready.

For 动作混剪、机甲混剪 or a cinematic action montage, use `visual-coherence` with authorized coverage or an inspected set of original renders. Read [cutting on action](resources/techniques/palette-led-montage/references/action-montage.md). Try a held view with accents inside the movement and an alternative that changes scale. Map action sound through `sound-design` and compose new music through `soundtrack` when requested. Keep one contact across camera changes. Check [frame spacing](references/temporal-review.md) before taking a stutter as a timing choice. A private learning example alone stays in the authoring workflow.

## Direct cute anime and cartoon ensembles

For 可爱动漫、可爱卡通、Q版群舞、依次入场 or a lively dance ensemble, select `elastic-character-performance` and read [cute cartoon ensembles](resources/techniques/elastic-character-performance/references/cute-cartoon-ensemble.md). Derive `character-dance` with an inspected `character-plan`, `character-rig` or `performance-contract`. Reference footage and flat artwork inform the direction; inspect the production plan and actual animation controls before treating performance inputs as available.

Preserve the requested visual finish and invent the cast, entrances and choreography. Direct articulated body movement, grounded support, meaningful gaze and expression, restrained secondary motion, and character-specific responses. Share important accents while keeping individual gestures and recovery distinct. Review a short entrance before increasing cast size or duration; a fixed-camera, muted check must expose the acting clearly.

Add `sound-design` for the requested music and action sounds with an inspected production plan or picture; add `soundtrack` for original composition. Dance does not require dialogue, narration, recurring labels or a forced plot twist. Keep encoded-frame review, complete playback and listening separate. A request to improve this capability uses `create-skill` and can refine the existing character package; it does not itself request media publication.

## Direct compact activity feedback

For 加载动效、循环加载、状态微动效 or compact loading indicators, select `reactive-icon-field` and read [cyclic loading and state feedback](resources/techniques/reactive-icon-field/references/loading-loops.md). Derive `loading-feedback` or `interaction-feedback` from the brief and supply inspected `feedback-events` with the target, pending condition and actual or explicitly illustrative terminal-event contract.

Choose the mechanism for the operation: path travel, delayed highlights, waves, supported oscillation, connected projection, folding or local deformation. Share the clock, geometry and attachment constraints; inspect the repeat and interruption at the actual display size. Use static readable status for reduced motion, and derive progress or success only from the real process state.

A request to learn these methods extends the existing package through `create-skill`. Keep the update to reusable methods and code unless the user also requests a production deliverable.

## Direct sound-led edits and interview trailers

For 声画切片、采样重组 or a sound-led product demonstration, follow [sound phrases](resources/techniques/representation-flow/references/sound-phrases.md). Use `representation-change` with an inspected `representation-map`. Make one audible part recognizable through a change in order or role. Match the result to the real control only with verified interface evidence.

For 播客预告、多人采访 or an interview led by the words on screen, follow [interview windows](resources/techniques/soft-type-reveals/references/interview-windows.md). Use `subtitle-collage` when the text carries the scene. Cut the chosen voices first and let the surrounding image respond while the words stay readable. Use ordinary captions when the picture carries the exchange.

Add `sound-design` for the mix with an inspected production plan or picture. Keep audible events on their original clock. A musical accent can share a frame with another hit. A speaker's pause can pass without any accent.

## Direct reflective subtitle films

For 字幕拼图、哲理配乐、引人深思的视频 or a reflective text-led film, compose `soft-type-reveals` with `motion-sound-design`; add `motion-soundtrack` when original music is requested. Read [reflective subtitle collage](resources/techniques/soft-type-reveals/references/reflective-subtitle-collage.md) and [reflective scoring](resources/techniques/motion-sound-design/references/reflective-scoring.md). Establish a concrete question, connected statements and an earned landing, then choose the layout and sound for that subject. Requested text is the central material of this route; the no-explanation default for a visual showcase does not apply.

Inspect whether a reference contains stills, moving picture or audio. Derive only observable properties from it and label new timing and music as proposed direction. Keep quotations, paraphrases, original writing and complete speech captions distinct. Pair bilingual segments by meaning, preserve conditions and attribution, and give the final thought both reading time and a subsequent pause.

For the routing helper, derive `subtitle-collage` for the primary text-led composition, `sound-design` for mixing and optional `soundtrack` for composition, using inspected audio prerequisites. Generic `typography` remains a supporting role. A request to learn or update methods uses `create-skill` mode and extends these existing packages; it does not request a demonstration film or media publication.

## Direct illustrated essays

For 插画叙事、情绪短片、图文共同讲述 or an illustrated essay, compose `elastic-character-performance` with `soft-type-reveals` and read [illustrated essays](resources/techniques/elastic-character-performance/references/illustrated-essays.md). Establish a concrete question, an observable action or comparison, and a changed interpretation. Choose the acting medium for the brief, preserve character and object identity, and give picture and wording different jobs.

Plan where attention should gather, alternate or divide. Use the existing `character-action` goal when an inspected, available character plan, rig or performance contract supports the scene; use `subtitle-collage` when the text carries the primary argument and `typography` for supporting words. Let the image and text share or exchange attention as the passage develops. Add `sound-design` for requested audio with an inspected production plan or picture, and `soundtrack` only for original composition.

Allow a thought to span several cuts and a shot to hold several thoughts. Read [phrase activation and picture ownership](resources/techniques/soft-type-reveals/references/reflective-subtitle-collage.md#activate-phrases-without-moving-the-reading-path) for pending, current and retained wording, semantic safeguards and layout clearance. Compose the existing reflective scoring method for sound. A request to learn this treatment extends the existing methods through `create-skill`; it does not request a film.

## Direct a continuous sensory study

For a study of many pieces forming one silhouette, read [shape a group through negative space](resources/techniques/cinematic-point-cloud/references/discrete-samples.md#shape-a-group-through-negative-space). Use `cinematic-point-cloud` for discrete instances with inspected geometry. A request for restraint alone leaves the choice of technique open.

For 马赛克光影、彩片光影、曲面半调 or mosaic lighting, use `abstract-field-sculpture` and read [draw light with colored cells](resources/techniques/abstract-field-sculpture/references/cell-light.md). Bind each pigment to a surface cell. Let the same light change the colored area on the form and in its cast shadow. Keep the support opaque. Test a fixed view before adding local drift and inspect the encoded loop.

For 光影雕塑、内光显露、遮挡光场 or a continuous sensory study, select `abstract-field-sculpture` and read [light revealed by moving occlusion](resources/techniques/abstract-field-sculpture/references/occlusion-and-emission.md). Compose solid mass, changing gaps and visible light from shared scene state. Separate broad progression from local reconfiguration, and inspect trajectories, depth, solid clearance and light response independently. A sustained shot and deliberate silence can serve the brief.

Use the existing `continuous-form` goal with an authored and inspected `custom-geometry`, scalar or vector field; keep missing geometry planned until it exists. Choose subject, framing, motion law and appearance afresh. For sensory work, state the perceptual intent; for product or named-theme work, retain its separate subject-recognition and evidence checks. Approval of a reference guides this context and does not certify a new film or establish a universal palette, primitive or shot structure.

## Direct a fast visual showcase

For a match cut, 匹配剪辑 or a seamless loop, [compare the moving feature at the join](references/match-joins.md). Check its projected size and motion at the same instant in both shots. Where a beat matters, compare the shutter samples and the sound attack with that beat.

For a 炫技宣传片, visual showreel or a brief asking for fast, fluid, cool imagery, read [spectacle promo standards](references/spectacle-promos.md) before planning shots. Apply the latest feedback to the current brief.

- Keep the picture free of persistent editorial labels: corner skill names, chapter headings, shot counters and progress displays. Reappearing at every cut still counts as persistent.
- Default to no explanatory subtitles and no explanatory narration. Remove in-scene prose that performs the same explanation. If speech is explicitly needed, use brief, situational, conversational lines and audition them. A request to remove voice supersedes an earlier request to showcase it.
- Treat “all skills” as a coverage requirement recorded outside the picture. Let several mechanisms contribute to an evolving passage; do not turn the catalog into equal-duration, labeled demonstrations. Verify actual contributions and record exclusions honestly.
- Build fast progression through visible changes and varied rhythm. Carry a recognizable shape, action, direction or focal relationship through the joins. Frame rate, generic easing, long dissolves and extra cuts do not establish fluidity or visual impact.
- Compare the actual encoded passage muted and with sound. Check the whole composition after removing copy; a small diagram inside an empty former title layout still needs redesign. Keep playback and listening pending until performed.

These defaults belong to visual showcases. Tutorials, evidence labels, necessary product UI and requested accessibility captions follow their real brief; do not relabel a failed promo as a tutorial to bypass this standard.

## Create a reusable skill

When the task is to add, extract or author a technique, route to `create-motion-skill`. Use `mode: "create-skill"` in a structured brief; clear requests such as “从这个视频提取一个独立技能” and “create a reusable motion skill” also select this stage. Read the resolved authoring instruction file and inspect the reference material before implementing its transferable rules, helpers and neutral assets. Keep source-specific scenes out of the new package. This stage produces a reusable skill; a requested demonstration film is a separate production task. Keep a new candidate as an unregistered draft until a human accepts the exact reviewed package and authorizes commit/push to the named repository and branch; neither automated checks nor model approval satisfies that gate. An explicit `produce`, `list`, `preview-existing` or `publish-existing` mode takes precedence over inferred prompt intent.

## Product-specific design is mandatory

For an explicitly sensory artwork, read “product” as the chosen perceptual subject: the particular form, space, material or light relationship being developed. Judge its composition and progression without adding a fictional product claim. Keep any separately requested topic, story or practical demonstration recognizable.

For an artwork based on existing footage, read “product” as the actual source subject and its visual opportunity. Select `adaptive-video-art` with an inspected `source-video`, `edited-video` or `finished-video`. Compare different representations, temporal relationships and editorial compositions; implement the chosen algorithm from source signals. Do not replace this work with the same filter, montage structure or arbitrary overlay for every input. The child includes an inspector and a streaming renderer that requires a locally authored recipe; neither helper chooses an artistic treatment.

Build each new film around the product's actual purpose, audience, behavior, and evidence. Break habitual shot patterns and design a direction for this brief. This rule applies to the whole collection, including direct use of a visual child skill.

- **Do not directly apply a template.** Do not copy a previous film's storyboard, dominant imagery, layout or soundtrack and substitute names, logos, copy, colors, geometry labels or random seeds. An explicit style request may preserve its cadence and transition grammar; author the content, subjects and story afresh.
- **Reuse mechanisms with judgment.** Stable identities, interpolation, projection, readable typography, and export utilities can be reused. Reconstruct the product story, principal subjects, visual relationships, camera choices, and rhythm for the current task.
- **Choose effects after understanding the product.** No dark stage, point cloud, card field, layered stack, soft reveal, shot count, opening, or ending is compulsory. Using none of the registered visual effects is a valid production decision.
- **Make variation meaningful.** Connect design choices to what the viewer needs to understand. Random novelty, extra effects, or arbitrary palette changes do not satisfy originality. Preserve required brand identity, accessibility, clarity, and restraint.

## Explicit style requests

Use [style directions](references/style-directions.md) to select material, graphic, spatial or performance grammar from the brief. Accept an exact skill ID, display name or catalog `style_aliases` value in the routing helper's `style` field, including Chinese names such as `折纸`, `水墨字形` and `微缩景观`. The model resolves free-form descriptions into a style or editorial goals; the helper does not infer every style from prose. A resolved `style` takes precedence over incidental style words in `prompt`. Use `art_direction` for an original or mixed direction with a custom scene. A separately declared named `style` still requires an unambiguous catalog match.

Combine styles through explicit ownership: one skill can control geometry, another surface treatment and another a verified interaction. A material request does not require the same material on real evidence, captions and every shot. Keep the product's core action readable, and use each style only where its mechanism contributes.

For 超现实画面, 建模渲染 or a surreal scene built in 3D, read [surreal geometry](references/surreal-geometry.md). Choose one impossible event and model the views that reveal it. Derive attached details, reflections and timed responses from the same world-space motion. Combine `parametric-curve-anatomy` for flexible forms and `material-event-cinema` for visible contact and aftermath. Inspect the closest pass and reopen any editable handoff.

For reflective hard-surface objects, long product turns, 镜面产品 or 棱镜环绕, read [reflective object staging](references/reflective-object-staging.md). Let useful shape views and moving reflections carry the shot; keep geometry, relative view, lighting and optical finish independently controlled. Use a native scene when metal, glass, occlusion and depth carry the result. Treat surrounding fragments as optional context, distinguish image-space color fringes from spectral dispersion, and redesign the subject and progression for the current brief. This director reference does not require an additional visual child.

For 可编辑材质, 材质联动, 自适应光影, 曲面贴字 or a reference where edits change refraction, printing, light and shadows, select `spatial-interface-motion` and read its editable-material-scenes reference. Use `material-editing` with an inspected `editable-scene`; acquire or author the geometry, surface mapping, materials, lights and receivers before declaring that input ready. Keep source state and its optical response coupled, and apply design movement before mapping onto fixed folds. Compose the reflective-object method for glass and material finish. A renderable scene establishes the effect; an interactive editor and real-time performance require their own implemented path and evidence.

For a character operating controls or embodying an interface state, including 可演奏界面 or 界面变成立体舞台, compose `spatial-interface-motion` and `elastic-character-performance`, adding `motion-sound-design` for audible behavior; read the spatial package's performable-interface reference. Use the relevant `structure`, `character-action` and `sound-design` goals with inspected interface, character and production-plan inputs. Share contact and state-change events and preserve object identity through any chosen representation change. Derive the actor's objective, operation and story from the new brief; the method prescribes no application type or scene order.

For local pixel word changes, pixel text reveals or a moving text lens, select `soft-type-reveals` and read its local-text-fields reference. Choose coverage or displacement from the message, keep final shaping authoritative, and restore a clean reading interval. A scrolling editorial composition may keep a persistent subject while document text moves; assign world, document and viewport transforms separately. These text treatments do not require a pixel-world scene.

For a scientific small-multiple or shared-parameter comparison, select `synchronized-comparison` and read its parameter-linked-panels reference. Declare the mathematical model, input units, coordinate convention and common scale. Compute the input once per frame, then derive every formula, geometric state and readout from that state. Keep comparison cameras fixed and let dimmed panels continue evolving. Choose the panel count and geometry from the question; preserve an explicitly requested visual grammar without copying a reference scene.

For experimental graphic films or a requested relay of visual languages, select `palette-led-montage` for passage timing and compositor-owned handoffs, then read its graphic-relay reference. Choose `soft-type-reveals` for clear/diffuse type, `cinematic-point-cloud` for finite geometry and depth staging, and `abstract-field-sculpture` for continuous surfaces only where those mechanisms serve the current passage. This is a choice of roles, not a fixed shot order. Subjects may change at declared cuts while focal position, scale or direction carries the editorial connection.

For Logo 动画、字标动效 or logo animation, choose `palette-led-montage` and read [motion from the shape of a logo](resources/techniques/palette-led-montage/references/logo-motion.md). Derive the gesture from a feature of the final artwork. Protect the finished shape and reading time. A single mark can carry the film.

For 素材驱动、图片拼贴、贴图变形 or a showcase asking for many image assets, select `palette-led-montage` and read its asset-first-choreography reference. Build a cast of generated, supplied or licensed media with stable source/instance identities before writing the choreography. Give photographic cutouts, marks and material maps distinct roles; attach textures to the surfaces that deform, and preserve a readable focal subject through group/detail/return handoffs. Inspect alpha edges, source resolution, depth order and the hardest transformation with final assets. Let code orchestrate the media and its motion; the asset requirement must remain visible in the encoded film.

For cross-scale cinematic montage with bounded negative-color or channel-remapped partitions, select `palette-led-montage` and read its scale-relay-compositing reference. Give the underlying imagery a product-specific relationship before adding the color pass. Use one source frame, crop and camera for clean and treated regions; match attention or direction across cuts without asserting shared object identity. Reserve `subject-registered-overlays` for a region attached to a real feature, and `context-detail-handoff` for an actual fragment carried from its exact source location.

For observational or realistic macro requests, select `scientific-macro-cinema` for the support, optical appearance, focus and framing. Add `material-event-cinema` when contact, spreading or another continuous material change needs phase control. Read the macro package's observational-realism reference, then give both techniques one event state and clock. A general realism request does not require a microscopic subject; choose this route only when the supplied reference or brief calls for that scale.

For a film about material processing and assembly, choose `material-event-cinema` for removal or deformation, `mechanical-assembly-choreography` for interfaces and insertion, and `subject-registered-overlays` only for meaningful design traces. Read their material-removal, material-process-edit and design-trace-overlays references. Use `motion-sound-design` for material-action envelopes and any requested voice. Share operation events with sound; choose each shot from a visible cause and changed state. Preserve the observed distinction between cuts, occlusions and actual continuous transformations. A sketch opening, particular material, turntable or publication ending is optional.

For tactile opening or nested material reveals, compose `material-event-cinema` with `motion-sound-design` and read their shell-reveal and repeated-material-actions references. Preserve focal identity across the handoff, build visible thickness and a coherent cavity, and derive preparation, release, residue and rest from shared events. Treat the sound as part of the material argument. Choose the subject, cycle lengths and material order afresh, and deliver an audible study when learning from sound is requested.

For fine strands connecting separated product surfaces, select `fiber-macro-worlds` and read its tethered-material-layer reference. Keep its two endpoint anchors attached to the current surfaces, with the product's distinguishing silhouette intact. Add `parametric-curve-anatomy` when shared contours need construction control and `scientific-macro-cinema` when optical realism needs dedicated focus and material work. Treat unsupported internal connections as illustrative. Reuse an explicitly requested material and editing grammar while designing the particular details and shot plan for the current subject.

Within this director, when the user says “做一个 fable 宣传片风格的视频”, “Fable 风格宣传片”, “Fable-style promo” or requests that launch-film style, select `fable-promo` directly. Load its returned instruction path; the single-entry installation does not register a separate Fable trigger. A separately installed Fable package retains its own invocation metadata. Preserve the requested cadence and match-cut grammar while inventing all concrete content for the topic. Load further children only to serve that concept. Do not reinterpret the request as a generic typography montage or the repository's old demonstration.

Before expanding a Fable film, follow its [world-production workflow](resources/techniques/fable-promo/references/world-production.md): inspect usable assets, make final-material keyframes and review a short adjacent passage with its local action. Select the renderer or compositing route needed by each world. A successful timing blockout leaves material and performance work to complete.

Treat follow-up feedback that the result missed the requested Fable style as a direction correction: load `fable-promo` and rebuild the visual worlds around its match-cut grammar. When the user also asks for changing backgrounds, plan environment, subject material, scale and viewpoint together. A reference can contribute a local gesture without fixing the entire film to one backdrop or repeated ornamental layer. The [print-bloom feedback record](references/feedback/print-bloom.json) binds this correction to the rejected version.

For music-led spectacles, apply the [RESONANCE negative example](references/feedback/resonance.json): recognizable instruments and matched circles did not establish the theme, movement or spatial credibility. Build a perceptible musical relationship through the action and its handoffs; inspect it at phone size. Check solid clearance through the complete transformation separately from front/back drawing order. Previous static-frame approval cannot close these failures.

For the optional routing helper, pass the exact request in `prompt`, a style alias in `style`, or `fable-promo` in `requested_skills`. A product merely named Fable does not request this style. Respect explicit exclusions; delivery-only requests continue to bypass production.

## Calibrate cute character requests

Apply the [recorded character-style rejection](references/feedback/chinese-nailed-it.json) to analogous work for this owner: cute and anime are welcome, while the rejected low-age mascot-and-lesson treatment is not the target. Read the character package's visual-age and media calibration before expanding a replacement. Inspect real cast artwork and its scene together; when the brief calls for materials or textures, use supplied, licensed or generated image assets and keep their origins explicit. A new palette over the old character construction does not resolve the feedback.

The later [portrait-dialogue rejection](references/feedback/last-change-at-dawn.json) adds a separate requirement: continuous articulated performance, appealing characters and speech-aligned mouth animation. For that brief, select a character method backed by an actual articulated or deforming rig and compose it with the voice workflow. Anime portraits and real photographs remain valid inputs; expression-sheet swaps, camera drift and still inserts do not fulfill the requested polished 2D or 3D animation.

## Direct virtual characters

For a voiced comic scene, read the character package's dialogue-comedy reference and the audio package's character-dialogue reference. Transfer an inspected reference's expectation and response pattern while inventing the cast and situation. Keep visual observations, timing measurements and heard performance separate. Static reference avatars do not establish articulated acting; select and verify the degree of character performance the current brief needs. Use `character-dialogue` together with `dialogue-voice`, and keep both visual and audio prerequisites explicit.

For 虚拟角色、角色替换、同一角色换场景做不同事情, avatar acting or performance transfer, select `elastic-character-performance`. Its character-direction, action-grammar and performance-review references cover articulated, rigid, drawn and nonhuman actors; elasticity remains optional. Lock the identity specification, inspect the scene's supports and interaction geometry, then turn the requested verb into timed contacts and a changed world state. Keep the camera, retained prop paths and contact landmarks when transferring an existing performance, and re-solve reach for the new proportions.

For a follow-up to a well-received character film, apply the [comparative rejection](references/feedback/character-follow-up.json). Compare the decisive action and its consequence at viewing size before expanding the cut. [Test the lead through the climax](resources/techniques/elastic-character-performance/references/character-direction.md#test-the-lead-through-the-climax) even if the new film uses a familiar handoff.

For 角色宣传片 or mascot films where a detail takes the lead, [follow the change of lead](resources/techniques/elastic-character-performance/references/character-direction.md#follow-a-change-of-lead). Establish why the character notices it, give the detail an action that changes what we see, then show how the character responds. Test the cut without music. Keep a single lead when a second one would obscure the performance.

Use `character-action`, `character-in-scene` or `performance-transfer` with an inspected `character-plan`, `character-rig` or `performance-contract`. These assets declare readiness for direction; inspect the actual scene and action inputs before rendering. A reference portrait alone supplies no rig, moving-support map or valid grasp. The exact aliases `虚拟角色` and `virtual character` select this method. Choose authored, generated or hybrid execution from the necessary contact precision and available tools. Use the contact helper where rigid transforms and two-bone reach apply; never report a render or a generative result that has not been produced and inspected.

## Keep visual quality separate from implementation success

Identify the observable visual and performance qualities required by the brief before selecting the renderer. Prove them with representative whole frames and the hardest short passage using the intended subject and scene, viewed at delivery size. Check focal hierarchy, depth, surface treatment and motivated action in the actual output. Confirm that the active engine supports the scene features being credited; configured lights or material nodes do not establish their rendered effect. If the direction fails, redesign it before extending production; implementation convenience is not permission to substitute a simpler visual target.

Technical tests, successful encoding and corrected contact crops support only their stated scopes. Positive delivery or recommendation requires the visual target, expression/performance, complete playback of the actual encoded candidate and requested sound to pass, with no open rework items. Pending playback blocks a finished-film claim. Use an available independent reviewer for the creative decision, without leading with test counts. Continue the authorized work without adding a user-approval ceremony.

When the user rejects a film, withdraw positive showcase placements and mark its creative decision rejected. If the user also withdraws publication authorization, remove the public media release and its promotional embeds when authorized; retain only the existing clearly marked local reference when requested. Do not republish a rejected artifact as a public negative example against that instruction. Public delivery is prohibited while required full playback, listening or creative review remains pending. Do not rescue the unchanged result by calling it a study or technical demonstration. Existing source may serve a clearly bounded regression test; a replacement needs changed rendered evidence and a new review.

Apply the [reference-reconstruction rejection](references/feedback/reference-reconstruction.json) to reference-led work: transfer production relationships, author a distinct premise and check for a one-to-one storyboard match using [reference abstraction](references/originality.md#reference-abstraction). Keep the owner's exact feedback separate from assistant diagnosis; technical passes do not reverse a creative rejection.

## Include the making process

When the user explicitly asks to include construction, unfinished views, component refinement or the transition into a final render, select `process-to-film`. Use the `production-process` goal with an inspected `production-stage-set` or `reconstructed-stage-set`. Resolve the user's natural-language intent before calling the routing helper; the helper checks structured goals and declared readiness.

Inspect the final work and intermediate material. Preserve actual checkpoint provenance, and identify authored reconstructions in the production notes. Create and inspect necessary presentation stages from available editable components or layers before declaring them available. Keep construction state, diagnostic view modes and camera state independent. A screenshot set supplies observed views; new camera travel requires an authored or existing navigable scene.

Give the requested process passage its own visual argument, connected dynamic viewpoints and a deliberate finished-state landing. Design its duration from the brief; it can occupy one passage or a full making-of film. Choose component paths, material development and camera travel from the work. Keep a single shared clock and camera owner for matched diagnostic and finished passes.

Ordinary finished-only films, general dynamic-camera requests, available source files and delivery-only tasks do not select this method. Honor an explicit exclusion through `avoid_skills: ["process-to-film"]`. Preserve the rest of the film's subject and direction when inserting the passage.

## Review expression before effects

For a visual-first mathematical, scientific or AI film requesting expressive formulas and rapid typography, read [mathematical spectacle](references/mathematical-spectacle.md). Use one semantic invariant, exact vector notation, computed graphic witnesses, registered handoffs and unequal reading/reprise intervals. Use local match cuts and type or representation techniques where useful. Apply the overall Fable cadence when the brief calls for it; keep formula correctness and spectacle review separate.

For 编程语法快闪, polyglot output, assembly or WAT typography, select `soft-type-reveals` and read its [polyglot output method](resources/techniques/soft-type-reveals/references/polyglot-output.md). Keep exact source examples and a shared output through the edit. When the inspected reference uses coordinated opening, tethers or curved fans, compose `parametric-curve-anatomy` with its [folding swarm method](resources/techniques/parametric-curve-anatomy/references/folding-swarms.md). Retain observed motion relationships while authoring the language sequence and formula geometry for the current film.

Read [meaning, picture and type](references/expression-review.md) before choosing the storyboard and again before keeping shots in the encoded candidate. Use the ten failure mechanisms to diagnose empty copy, weak composition and disconnected typography. State each passage's contribution, including meaningful holds and cumulative changes, in the production notes; keep those notes out of the picture.

Default visual promos to no explanatory narration, subtitle layer or recurring corner technique labels. Retain necessary UI, factual labels, requested access information and text that is the visual subject. When the image lacks a purpose, redesign its event and composition before adding words. Abstract, minimal and sensory films remain valid.

Record a separate observation about meaning/copy, picture and type in every included shot's existing curation evidence. Delete redundant lines, compare a passage with its weakest element removed, and rework failed scenes before delivery. A static collage supplies composition evidence; complete motion and sound need their own review.

## Practical interaction and owner copy constraints

Apply the recorded owner rejections in the [FOLD record](references/feedback/fold-desktop.json). Prohibit the Chinese promotional causative construction identified there in every generated screen, headline, subtitle and spoken line, regardless of comma placement, line breaks or synonymous rewrites. Keep exact rejected wording only in the feedback record; do not reuse it as a default, placeholder or positive example. Follow the [copy audit](references/expression-review.md#inspect-the-actual-delivered-copy) on the actual runtime and encoded output. For desktop concepts, evaluate visible entry points, multiple simultaneous work items, file organisation, search and interruption recovery. FOLD remains rejected after copy cleanup; neither a renamed archive nor a successful script establishes creative acceptance.

## Product before style

1. Inspect the actual product materials. Identify the audience's question, the product's specific mechanism, the visible object that can carry the story, and the evidence supporting each claim. Separate observed, measured, simulated, and illustrative material.
2. Compare genuinely different directions internally; choose their number from the brief rather than a fixed concept menu. Vary the argument, point of view, visual metaphor, and rhythm. Choose the direction that best serves this brief across expression, legibility and evidence; continue without asking the user to pick unless they requested that choice.
3. Apply the **product substitution check**: if another product's name and logo could replace this one without changing the film, redesign the argument and scenes. A palette swap or new headline does not pass.
4. When previous work is available, compare its opening, narrative structure, geometry, camera, rhythm, transitions, and evidence presentation. Change the repeated decisions that have no product-specific justification. Preserve explicitly requested brand continuity.
5. Define the visual system from this product: palette, typography, materials, framing, information density, audio character, and motion budget. The charcoal point-cloud film in `studio/` is a historical demonstration; do not use it as a default storyboard or recolor it into a new commission.

Read [references/originality.md](references/originality.md) before selecting the concept. Neutral SVG references teach relationships; recompose them for the brief. Never copy reference footage, its content, or its scene sequence into reusable packages.

Use [references/art-direction.md](references/art-direction.md) to define the visual relationships that remain coherent, the decisions that change for this subject, and the approach's limits. Judge [decorative areas in context](references/art-direction.md#judge-decorative-areas-in-context): reject large fixed ornaments without aesthetic contribution, while preserving placements that add beauty. Do not convert the FOLD rejection into a blanket ban on positions, scale or decoration. Select the renderer from the actual materials and output requirements. Render the most uncertain shot with real copy and data before committing to the treatment.

Read [tool selection](references/tool-selection.md) before choosing the production route. Inspect the available applications, engines and callable tools; use suitable production capabilities for demanding geometry, optics, simulation and sound. Scripts may author native scenes and orchestrate those tools. Inspect the actual difficult shot, and record which tools and devices produced it before extending the film.

Read [measurable direction](references/measurable-direction.md) to turn the current shot's intent into subject-size, contact, focus and motion targets. Make scene state seekable from one event clock; use analytical motion or a deterministic simulation cache as appropriate. Reference numbers are starting evidence, not reusable film parameters.

Use [references/taste-curation.md](references/taste-curation.md) to calibrate judgments against the brief and available user feedback, compare uncertain choices on rendered evidence, and remove weak shots. Record keep, rework or delete decisions; every included shot needs a reviewed reason for inclusion. Separate encoded-frame review, complete playback and heard sound review, and keep unperformed scopes pending.

When the user explicitly rejects a delivered film or a marked gallery range, identify the exact scope, bind that feedback to every affected artifact, remove its recommended promotional placement and label any retained archive as a negative example. Keep the user's words separate from your explanation. Technical success never reverses that judgment; a new candidate needs new rendered evidence and review. Preserve reusable mechanisms only with their own applicable acceptance criteria.

## Route by the viewer's question

Translate the brief into editorial goals and available asset types using [references/routing.md](references/routing.md). Optionally run `node scripts/route-skills.mjs /absolute/brief.json`; the script checks declared prerequisites and installed availability, and proposes techniques in the brief's goal order. It does not invent a narrative, verify evidence, or schedule a film. Inspect the assets and make the final editorial choice.

| Viewer needs to understand | Candidate technique | Essential input |
| --- | --- | --- |
| Which source feature can become a new visual artwork? | `adaptive-video-art` | Inspected source video and a source-specific artistic hypothesis |
| A Fable-style promo with a matched visual invariant and tightening rhythm | `fable-promo` | Actual product brief; author its subjects and media treatments |
| What action produces the useful result? | `cursor-led-ui-demo` | Real UI capture or explicitly illustrative UI model |
| Which outcome differs under shared conditions or the same mathematical input? | `synchronized-comparison` | Paired measurements, paired simulation, categorical measurements or an explicit equation model |
| How does one operation produce dependent output histories or several derived views? | `causal-scan-trace` | Process trace or an explicit mathematical model with declared channel units |
| How do parts relate across regions, scales or views? | `semantic-atlas-camera` | A meaningful map with stable identities and registered representations |
| Where does a spatial quantity or surface response change? | `field-flow-overlay` | Scalar or vector field data with an explicit encoding |
| How does an action affect surrounding state? | `reactive-icon-field` | Semantic feedback events |
| Which intention or response can a character make visible? | `elastic-character-performance` | Product-specific action and a character plan or rig |
| How are interface layers organized? | `spatial-interface-motion` | An interface structure worth exposing |
| How does editing content, a lamp or an object change material appearance and surrounding light? | `spatial-interface-motion` | An inspected editable scene with source content, geometry or surface mapping, materials, lights, receivers and a camera |
| How does this work develop from unfinished construction into the final image, when requested? | `process-to-film` | Inspected real or reconstructed stages with component, viewpoint and final-state correspondence |
| Which sampled form or material expresses the product's identity? | `cinematic-point-cloud` | Product-specific sample geometry and a reason for its chosen units |
| How can several meaningful media views express one identity? | `palette-led-montage` | A curated or explicitly illustrative media set |
| Which hidden layer needs to become visible? | `layered-mask-reveal` | Product content, opening/cover geometry and a meaningful reveal order |
| Which moving feature needs an attached explanation? | `subject-registered-overlays` | Tracked footage or a subject model with verified feature anchors |
| Which silhouette must stay readable across contrasting regions? | `figure-ground-inversion` | Subject/field masks and a meaningful two-tone relationship |
| How can an expressive backdrop yield attention to readable foreground content? | `halftone-focus-stage` | An authored backdrop sampler and an explicit foreground/background boundary |
| Which candidate was selected, and how does it become the next working object? | `selection-reel-handoff` | Ordered unique candidate identities, a declared selection and destination poses |
| Where did this detail come from, and what does it reveal when enlarged? | `context-detail-handoff` | A registered fragment with stable identity, content and source bounds |
| Which object changes encoding while keeping its identity? | `representation-flow` | Explicit source/target correspondence and declared aggregation |
| What small contact or material change becomes visible through realistic observation? | `scientific-macro-cinema` | Inspected subject model or custom geometry, support material and declared event |
| How do fine connections hold a material structure together? | `fiber-macro-worlds` | Inspected surface design or model with stable strand anchors |
| How does a material prepare, release and settle? | `material-event-cinema` | Inspected footage, cached simulation or authored material event |
| How does continuous input change a persistent material field? | `abstract-field-sculpture` | Mapped gesture field or a declared continuous field model |
| How can changing colored area reveal surface curvature and cast shadows? | `abstract-field-sculpture` | Inspected geometry or a field defining surface coordinates, normals and light visibility |
| How do moving forms and gaps reveal a coherent light region? | `abstract-field-sculpture` | Authored custom geometry or a field with explicit light and occluder roles |
| What music and sound cues support the visual event? | `motion-soundtrack` | Shared production plan or inspected edit; author the score for this subject |
| What wording needs a readable arrival? | `soft-type-reveals` | Final copy; use as a supporting treatment |
| Which spoken idea or action should the viewer hear and feel? | `motion-sound-design` | A production plan or inspected picture; choose voice, music, action sounds and quiet from the brief |

Choose techniques by their contribution to each passage. Give each shared state or transform one implementation owner and coordinate parallel actions through the same clock. A technique can be omitted even when available. No default point-cloud opening, three-card feature section, text reveal on every cut, or obligatory logo ending. A delivery-only request skips visual routing. Publishing still requires authorization in the user's task.

## Direct a light sweep poster

For 扫光海报、光束显影 or a moving light that reveals different treatments on a fixed composition, select `layered-mask-reveal` with `layer-reveal` and inspected `layered-content`. Read [light sweeps](resources/techniques/layered-mask-reveal/references/light-sweep.md). Choose what the viewer discovers at the crossing. Share one boundary across surfaces, preserve the underlying layout and check the clear reading interval separately from the loop. For character or dot sampling, consult [sampled graphic fields](resources/techniques/cinematic-point-cloud/references/sampled-graphic-fields.md). For shaped lettering, consult [procedural type](resources/techniques/soft-type-reveals/references/procedural-type-materials.md).

## Direct a software feature tour

For 抽帧交互、低帧率交互 or stepped UI feedback, use `interaction` with `cursor-led-ui-demo` and read [smooth control with stepped drawing](resources/techniques/cursor-led-ui-demo/references/stepped-feedback.md). Keep the live position, selection and focus current. Step only the drawn response.

For 多功能软件演示、跨端功能串讲 or a software feature tour, use `feature-tour` with `cursor-led-ui-demo` and read `references/feature-tour.md` under the resolved package root. Use `interaction` for a single action. Follow one task through different questions. Keep a recognizable detail across cuts, break the rhythm when the result needs another view and protect time to inspect it. Let later evidence change how the opening is understood. Use `planFeatureCuts` in the UI package to protect reading time between cuts.

## Compose filmed product evidence

For a real hand, device or interface demonstration, select `cursor-led-ui-demo` and read its `references/filmed-interaction.md` from the resolved package root. Connect the actual action, verified interface state and resulting artifact. Choose task context, control close-ups and result views from the evidence; preserve identity through screen-to-result cuts.

Compose `synchronized-comparison` when a before/after reveal requires matched source time and framing. Use `selection-reel-handoff` only when a meaningful choice transfers into its next use. Avoid a fixed carousel, shot order or recurring corner commentary. Private references teach these relationships; public production uses separately authorized assets.

## Make a narrated explanation

Apply the [Perplexity explainer rejection](references/feedback/perplexity-and-intelligence.json) to this owner's work: recurring corner commentary, mechanical narration and slide-led scene progression failed together. Recompose the picture, direct an expressive spoken passage and inspect their continuity; changing a voice preset or moving the same labels is insufficient. Preserve necessary captions, units and evidence qualifications. The [V2 limited-use feedback](references/feedback/perplexity-and-intelligence-v2.json) adds two independent requirements: brisk, intelligible spoken pacing and genuinely appealing motion design. A usable film is not automatically a showcase; compare rendered visual directions and faster connected voice takes before locking the next production.

Use [references/explainer-production.md](references/explainer-production.md) for the argument, claim-to-picture table and review. Choose the explanation first: a causal model, controlled comparison, annotated drawing or meaningful map. Use `archival-schematic` for editorial paper layers only when appropriate, and `semantic-atlas-camera` for a persistent relationship space. Their editorial-explanation and narrated-navigation references define text and camera ownership.

Load `motion-sound-design` for spoken delivery and complete captions. Follow its explainer-voice reference and compile already-aligned narration through its narration-captions helper. Keep artistic statement cards, object labels and the complete spoken caption track separate. Time important visual changes from the chosen take, then count reading holds after the complete text is readable. The same method supports a clean scientific diagram without a paper or map treatment.

## Compose and produce

1. Write a brief and a concise route rationale: chosen concept, selected and rejected techniques, available proof, declared assumptions, and meaningful differences from recent work. Record the intended experience and how the pilot will show it. When discovery drives the piece, record the expectation, departure, resolution and payoff, distinguishing hypotheses from audience evidence.
2. Build a fresh shot plan with absolute start/end times, purpose, evidence, focal object, primary/supporting skills, readable hold, and entry/exit states. Share a clock in seconds, coordinate transforms, palette, type scale, and focal identity. Use [references/composition.md](references/composition.md) to prevent competing cameras or mismatched data clocks. Compile the project data with [references/production-plan.md](references/production-plan.md); resolve sound cues from the same semantic events and count text holds from the fully readable state.
3. Read each selected child. Use its helper only where it serves the scene. Keep product content, claim sources, footage and outputs in the product project; retain neutral technique packages unchanged.
4. Author a product-specific scene with the available project renderer. In a full repository checkout, the collection's renderer accepts `--scene /absolute/product-scene.mjs --plan /absolute/plan.json` and passes the compiled plan as the fifth argument of `render(ctx, seconds, width, height, plan)`. The existing `--duration SECONDS` path remains available. Scene and audio code must actually consume the shared events; the JSON supplies scheduling data, while the author implements the picture and sound. The single-entry skill includes the plan compiler, inspection helpers and technique resources, not the repository's render engine or media dependencies. Use the project's available renderer or set up the renderer required for the authorized production task.
5. Render a lightweight preview. Inspect the whole timeline, dense transition frames, settled poses, actual text holds, and the intended viewing size. Use [temporal review](references/temporal-review.md) and `scripts/measure-motion.mjs` when checking unexpected holds, local freezes or loop joins; compare whole-frame motion with the intended subject region. Distinguish continuous loops from deliberate cut loops. Check audio against events only when an audio track exists. Apply reduced-motion alternatives when requested.
6. Export the requested media. Run `node scripts/inspect-delivery.mjs --video /absolute/final.mp4 --plan /absolute/plan.json --out /absolute/inspection` from this package to check streams, extract critical frames and measure change within each shot. Compare the longest low-change spans with planned holds. Inspect the contact sheet and complete playback using [references/workflow.md](references/workflow.md). Keep visual, playback and heard sound-alignment review pending until each is performed. Keep generated binary media outside Git. Publish only to the authorized destination through the delivery child.

## Direct the sound

For Strudel or strudel.cc, open the [Strudel workflow](resources/techniques/motion-sound-design/references/strudel.md) in the bundled sound design package. Use the actual engine for the audible effects. Keep dialogue, effects and music separate and carry the event times into picture editing.

Load the selected `motion-sound-design` resource before producing voiceover or a soundtrack. Decide which layer carries each section: speech, a physical action, music or quiet. Adapt its voice, material, timing and density to the product. A silent film is valid; a repeated stock soundtrack is not a default.

For a broad 配音 request, distinguish narration, short vocal cues, rhythmic voice material, music and action sound from the available evidence. Read the audio package’s rhythmic-voice reference for short-phrase and fragment workflows; do not infer a speaker or words from a waveform. Add `motion-soundtrack` only when an original synthesized score is needed.

For a visual showcase, make the no-narration decision first using [spectacle promo standards](references/spectacle-promos.md). Show sound through its audible contribution; do not add a waveform lesson, technique announcement or explanatory voice merely to prove coverage. When speech is required, write for one listener in short, concrete, conversational phrases; abstract slogans do not become conversational by becoming shorter.

For new speech, use Voicebox through `motion-sound-design` and its resolved `package_root`. Write for spoken delivery, choose an authorized voice and check pronunciations. Before locking speech-dependent shots, compare same-line takes using [Voicebox pacing](resources/techniques/motion-sound-design/references/natural-mandarin-direction.md). Listen across flagged gaps and re-record split phrases. Tie important word stresses and sound attacks to semantic events. Record an internal `asset_anchor` when the audio file begins before that landmark, so the compiler places the retained clip correctly. Preserve breathing room and intentional quiet; keep speech, music and effects available as separate stems.

When learning from a soundtrack reference, use the audio package's reference-analysis method and local section report. Compare level, spectral and stereo development across the passage, then inspect selective sound/picture correspondences. A held shot can carry an evolving score; continuous music need not restart for each small action. Treat proposed production recipes and detected pulse candidates as hypotheses until the relevant listening is performed.

For repeated actions, also compare local attack, body, decay and low-energy intervals across cycles. Preserve the difference between an action cadence and a musical beat. Use measured sound anchors for scheduling; keep material believability, small-speaker balance and loop-seam listening as separate review scopes. Do not convert a reference's loudness into a universal delivery target.

Use the audio package's compile/render helper for explicit local cue placement and its inspector for encoded loudness and true-peak measurements. Resolve all paths from the returned `package_root`. Choose delivery targets from the actual destination. Complete normal-speed, low-volume and mono listening separately; waveform analysis, transcription and numeric checks do not finish that review.

## Compose original music

When the brief asks for music, select `motion-soundtrack` and author an arrangement for the visual concept. Share the scene's semantic event IDs, keep musical phrasing separate from reading holds, and render music and effects as editable stems. A reference with no audio stream supplies no original soundtrack to imitate. Inspect the encoded sound and distinguish signal measurements from actual listening.

For an already edited video, `score-existing` mode accepts an inspected `edited-video`, `finished-video` or `animatic`, then routes the `soundtrack` goal without selecting another visual scene. New films can combine that audio goal with their visual goals in `produce` mode. The neutral repository studies demonstrate different arrangements for gestures, representation changes and continuous material events; recompose for the current subject.

## Originality checks and rework

- **Product substitution:** Hide the branding and substitute an unrelated product. If the main explanatory scenes and their claims still work unchanged, rebuild them around actual product behavior. Neutral title or closing cards may remain simple; the core demonstration must carry product meaning.
- **Visual causality:** Explain what input, operation, relationship, or result each major movement communicates. Decoration must not stand in for product evidence.
- **Structural difference:** Compare the proposed scene sequence, dominant subjects, composition, pacing, transitions, and sound with the supplied references and accessible recent work. Record substantive differences and their product reasons. Preserve explicitly requested style grammar while redesigning content and scene logic; cosmetic changes alone fail. If no recent work is available, say so; assess available references without claiming an exhaustive originality check.
- **Clarity:** Keep the product action observable and text readable. Novelty that obscures the message fails.

Treat a failed check as a rework requirement, not a disclaimer attached to the same render. Technical validation alone does not assess creative quality.

Use [references/workflow.md](references/workflow.md) for the working checklist. The [neutral pipeline study](assets/templates/reference.svg) illustrates relationships only; it prescribes no shot sequence or composition. The parent orchestrates decisions and child instructions remain independently usable. No parallel agent or new branch is required.

## Bundled demonstration boundary

The repository's `studio/film.mjs`, `promo/storyboard.json`, and default `npm run render` reproduce its own promotional film. The renderer imports the scene implementation directly; the storyboard JSON is descriptive and is not loaded as render input. Re-running that command or editing only the JSON, titles, colors, or logo does not create a new product film. Author the current project's scenes and rendering setup from its chosen direction. Reuse technical primitives only where they fit.

## Completion

Deliver the rendered file when a video was requested, plus editable sources and a concise account of the selected techniques and validation. Clearly identify a plan, still, preview, final render, or verified publication. Report any missing renderer, asset or access that actually blocked completion. Never describe an unrendered plan as a finished video. An encoded file with failed creative review or pending required playback is also unfinished. Report the actual state without presenting it as a successful example or substituting a different deliverable label to bypass the requested quality.
