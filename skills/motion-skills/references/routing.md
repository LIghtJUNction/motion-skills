# Routing contract

The model reads the brief, inspects assets and chooses the argument before locking a technique for an open production brief. Subject matches are recommendations, not implicit style requests. For an original or mixed premise, pass `art_direction` without inventing an explicit `style`; include only goals that serve the chosen treatment. An explicitly requested style, exclusions and asset prerequisites retain their existing behavior. The local helper makes missing prerequisites and unavailable packages visible. It uses semantic goals supplied by the model. Resolve named visual directions through catalog IDs, display names and `style_aliases`; the Fable production prompt also retains its explicit-language trigger. Product names alone do not choose a visual treatment.

For a new cut, the router starts with [what changes for the viewer](expression-review.md#emotion). Requests for [art captions and coded compositing](kinetic-lyrics.md#art-captions) can add separate suggestions. Keep accessible captions readable even when decorative type is excluded. Check [recent, unused footage](installation.md#screen-footage) against the audience and story location before declaring it available. These suggestions add no primary technique or asset declaration.

## Brief input

Pass a JSON object to `node scripts/route-skills.mjs /absolute/brief.json`.

| Field | Values and meaning |
| --- | --- |
| `mode` | `produce` (default), `score-existing`, `preview-existing`, `list`, `publish-existing`, or `create-skill`; explicit modes override prompt inference |
| `goals` | Ordered editorial goals from the table below; derive them from the brief |
| `style` | Optional explicit skill ID, display name or catalog alias, such as `折纸`, `微缩景观`, `paper-fold-engineering` or `fable` |
| `art_direction` | Optional original or mixed visual direction for a custom scene, with or without catalog support. Supply an explicitly requested catalog style in `style`. |
| `prompt` | Optional original user request; recognizes explicit Fable video-style language and requests to create or extract a reusable motion skill |
| `assets` | Array of `{id, type, status}`; `status` is `available` or `planned` |
| `requested_skills` | Optional skill IDs explicitly requested by the user |
| `avoid_skills` | Optional skill IDs excluded by the user or creative direction |
| `reduced_motion` | Optional boolean; propagates an adaptation requirement |
| `publication_authorized` | Explicit boolean for a publication request |

Add free-form product, audience, claim sources, duration, format and creative rationale to the same brief for the director. The helper deliberately does not turn those values into a fixed storyboard. Asset `available` means the operator has inspected it; a declaration is not independent evidence verification.

For each `routing.requires_any` group in the catalog, at least one listed asset type must be available. Every group must be satisfied. Planned assets remain blockers until created and inspected. The helper prefers installed packages in the same skills root, refuses ambiguous duplicate frontmatter names, and otherwise uses the director's bundled technique resources. Read the returned `path` and resolve resources from `package_root`; do not assume a sibling `SKILL.md`. Missing or corrupt resources remain blockers; no implicit network download occurs. See [installation.md](installation.md).

For editable material scenes, `editable-scene` means inspected geometry or calibrated surface maps together with their text bindings, lights, receivers and camera. A source video supplies reference evidence; it does not supply these scene dependencies by itself. The director must inspect them before declaring the asset available. An interface structure without these bindings remains suitable for interface layout only.

## Narrative shorts and revisions

Use `produce` for an original 微电影 or a revision to its picture. Describe the original scene in `art_direction` and follow [short film direction](short-film.md). Add goals such as `character-action` or `sound-design` when their prerequisites are ready. Revising a film with Motion Skills keeps the film as the target. Revising the reusable methods themselves selects authoring.

## Skill authoring

`create-skill` selects only `create-motion-skill`, with role `author`. Without an explicit mode, that requested ID, the `create-motion-skill` goal, or an unambiguous request such as “新增一个动效技能”, “继续迭代 motion skills”, “从视频提取一个独立技能”, or “create a reusable motion skill” selects authoring. A request to make a video using existing skills remains production. The helper respects explicit exclusions and negated authoring requests; it does not treat a style request as permission to author a new package.

The authoring child decides what reference material and validations the new technique needs. Producing a demonstration video, delivery and publication remain separate tasks. An explicit `produce` mode does not route authoring or delivery children as visual techniques; `publish-existing` still selects only the delivery stage.

## Editorial goals and assets

| Goal | Asset types | Decision |
| --- | --- | --- |
| `video-art` | `source-video`, `edited-video` or `finished-video` | Inspect the footage, design a custom representation, temporal treatment or editorial composition, implement it and review the encoded work |
| `style-fable` | Actual product brief, then newly authored subjects and media | Preserve a recognizable invariant across match cuts with a tightening middle and a long resolution |
| `interaction` | `ui-capture` or `ui-model` | Show an action and visible response; label a model as illustrative |
| `feature-tour` | `ui-capture` or `ui-model` | Follow related actions across several results. Label illustrative models. Read `references/feature-tour.md` inside the resolved UI package |
| `comparison` | `paired-measurements`, `paired-simulation`, `category-measurements` or `equation-model` | Match conditions and scales; use one input state for mathematical panels, keep dimmed states running, and separate categorical reveals from observation time |
| `mechanism` | `process-trace` or `equation-model` | Show an operation and dependent output histories; derive several channels from one state with explicit units and transforms |
| `spatial-navigation` | `semantic-map` | Navigate stable relationships; preserve construction state across changes of scale and verify imagery/height registration before using relief |
| `field-dynamics` | `scalar-field` or `vector-field` | Encode known quantities as color or calibrated geometry; paired views share values and normalization, and a scalar field supplies no flow direction |
| `continuous-form` | `scalar-field`, `vector-field`, `custom-geometry` or `gesture-field` | Compose a continuous form or an evolving light-and-occluder relationship; declare product meaning or an explicit sensory intent |
| `interaction-feedback` | `feedback-events` | Connect a semantic action to local and surrounding responses |
| `structure` | `interface-structure` or `editable-scene` | Expose hierarchy or spatial dependencies the audience needs to understand |
| `material-editing` | Inspected `editable-scene`, or an `interface-structure` that includes its actual scene bindings | Edit source text or an object once, then derive refraction, curved labels, illumination, receiver shadows and fold wrapping from the same scene state |
| `abstract-identity` | `custom-geometry` | Choose samples, instances or glyphs from the product geometry or the intended visual change in an abstract study |
| `component-assembly` | `assembly-model` or `subject-model` | Establish scale, part motion, support and contact from inspected geometry. |
| `visual-coherence` | `curated-media-set` or `illustrative-media-set` | Animate the mark or connect views through palette, action and editing. Inspect media rights. |
| `layer-reveal` | `layered-content` | Expose a meaningful hidden layer with shared coverage and subject coordinates |
| `feature-annotation` | `tracked-footage` or `subject-model` | Attach callouts to verified features with explicit identity and occlusion handling |
| `contrast-boundary` | `contrast-model` | Maintain subject identity through complementary field regions; verify shared-edge sampling |
| `background-focus` | `backdrop-model` | Keep a screen-space lattice stable while backdrop contrast and filtering yield attention to untouched foreground content |
| `selection-handoff` | `selection-model` | Resolve ordered candidates in one fixed aperture and preserve the selected identity through a single ownership handoff |
| `context-detail` | `registered-fragment` | Preserve one fragment, its data and aspect ratio while moving it from known source bounds to an explanation area |
| `representation-change` | `representation-map` | Preserve declared item correspondence across encodings and compute explicit aggregations |
| `material-event` | `material-event`, `material-footage` or `simulation-cache` | Keep preparation, surface-to-fragment continuity and the aftermath visible |
| `gesture-response` | `gesture-field`, `scalar-field`, `vector-field` or `custom-geometry` | Map inputs into material coordinates and preserve independent decaying histories |
| `soundtrack` | `production-plan`, `event-timeline`, `edited-video`, `finished-video` or `animatic` | Compose original music and synthesized effects from the shared event clock |
| `character-response`, `character-action`, `character-in-scene`, `performance-transfer` | `character-plan`, `character-rig` or `performance-contract` | Preserve actor identity while solving supports, reach, manipulation and the visible task outcome; inspect scene/action inputs separately from this readiness declaration |
| `character-dance` | `character-plan`, `character-rig` or `performance-contract` | Stage entrances, weight shifts, shared accents and recovery. Choose the look separately and inspect the actual animation controls. |
| `character-dialogue` | `character-plan`, `character-rig` or `performance-contract` | Direct the speaker and listener through an original comic exchange; use with `dialogue-voice` and actual selected-take timing |
| `dialogue-voice` | `production-plan`, `edited-video`, `finished-video` or `animatic` | Cast and direct audible character dialogue, preserve reply gaps and align reactions, mouth activity and captions; use with `character-dialogue` during new-film production |
| `lyric-poster` | Approved lyric text and phrasing from the selected vocal take | Let a word carry the action in a [graphic MV](kinetic-lyrics.md#lyric-posters). The note suggests a poster for explicit poster requests. Supply the goal once the words lead the film. |
| `subtitle-collage` | Inspected wording, attribution and selected takes for spoken interviews | Make the words primary across a text-led essay or interview. Use supporting captions for a picture-led scene. |
| `typography` | Final copy in the brief | Support a message without becoming the film's universal main effect |
| `voiceover`, `sound-design` or `captions` | `production-plan`, `edited-video`, `finished-video` or `animatic` | Design spoken phrasing, action-linked sounds, music and deliberate quiet from semantic events; choose only the layers the brief needs |

See [style directions](style-directions.md) for material, graphic, spatial and performance goals and their required production inputs. A plan or illustrative model may be created during production; declare it available only after inspection. A product brief alone does not supply a fold plan, character rig or scientific model.

For production, the helper returns a uniquely matched `style` in the supplied spelling with surrounding whitespace trimmed. Different looks can share a technique. The first declared goal that the technique supports takes priority. If none match, the helper uses its first catalog goal. A supplied `art_direction` is returned with surrounding whitespace trimmed and needs no catalog primary. It takes precedence over inferring a catalog style from the prompt alone. Explicitly requested goals and skills still report missing prerequisites. The helper matches explicit IDs, display names and aliases after Unicode normalization, case folding and separator normalization. The model resolves free-form language before filling `style`. Natural-language negation suppresses the legacy Fable prompt trigger; `avoid_skills` blocks any otherwise selected candidate. A nonempty structured `style` takes precedence over incidental prompt language. Unknown and ambiguous explicit styles produce requirements without selecting a fallback. Style selection does not verify product facts or supply assets.

The single-entry installation bundles these directions as offline resources. Follow [installation](installation.md), load each resolver result's `path` and resolve resources from `package_root`. Installed siblings and bundled references share the same prerequisite and exclusion checks; no additional global skill installation is required.

The route output contains proposals in requested goal order, blocked goals, explicit requests, excluded packages, and unresolved production requirements. Select the relevant candidates per shot. Do not assemble the catalog table top to bottom. The helper may return several primary candidates for different goals; it never means that all should animate at once.

## Match the movement to the subject

Treat “less is more” as direction for any passage. Apply [the simpler treatment](art-direction.md#start-with-less) within the chosen technique. Use `art_direction` when the brief needs a custom treatment.

| Resolved style | Goal and inspected input | Package and reading path |
| --- | --- | --- |
| 雨窗, 雨滴折射, 挡风玻璃, wet windshield | Use `macro-mechanism` with an inspected `custom-geometry` drop study. Use `sound-design` with a `production-plan` for sweep and thunder cues. | `scientific-macro-cinema/references/rain-on-glass.md` |
| 写实水面, photoreal water | `macro-mechanism` with a `subject-model`, `scientific-model` or `custom-geometry`. Inspect a rendered wave and its reflection before marking a procedural surface available. | `scientific-macro-cinema/references/water-surface.md` |
| 声画切片, sample-based product edit | `representation-change` with a verified `representation-map` and `sound-design` with an inspected plan or picture. | `representation-flow/references/sound-phrases.md` |
| 多人采访, 播客预告, interview trailer | `subtitle-collage` for a text-led edit. Inspect the selected takes and speaker assignments. Add `sound-design` for a planned mix. | `soft-type-reveals/references/interview-windows.md` |
| 机甲出场, 巨型机械, heavy machine reveal | `component-assembly` for a rigged or authored model. Add `material-event` when a surface or medium visibly responds. | `mechanical-assembly-choreography/references/weight-and-scale.md` |
| 机甲混剪, 动作混剪, cinematic action montage | `visual-coherence` for inspected production views. Add `sound-design` for action accents or `soundtrack` for original music with its own timing evidence. | `palette-led-montage/references/action-montage.md` |
| Logo 动画, 字标动效, logo animation | `visual-coherence` with a `curated-media-set` or `illustrative-media-set`. One authorized mark with its layout constraints or one original study is enough. | `palette-led-montage/references/logo-motion.md` |
| 抽帧交互, stepped UI feedback | `interaction` with `ui-capture` or `ui-model`. Identify the actual control and how it settles. | `cursor-led-ui-demo/references/stepped-feedback.md` |
| 极简粒子动效, minimal particle motion | `abstract-identity` with `custom-geometry`. Inspect the repeated unit and the gaps that define the group. | `cinematic-point-cloud/references/discrete-samples.md` |

A learning reference alone supplies none of these production assets. A request to improve these methods stays in `create-skill` mode.

## Beat-synced masks

For 蒙版卡点、遮罩卡点、分区显色, `beat-synced masks` or `mask beats`, use [蒙版卡点](../resources/techniques/layered-mask-reveal/references/mask-beats.md) with `layer-reveal`. Inspect the two treatments of one shot and their region masks before marking `layered-content` ready. Listen to the chosen track before timing the changes. For an inset that previews the next shot, see [landscape windows](landscape-windows.md).

## Light sweep posters

For 控件与实景联动、实景交互、滑杆变景、昼夜切换、日夜切换, `scene control` or `day-night slider`, use [scene control](../resources/techniques/layered-mask-reveal/references/scene-control.md) with `layer-reveal`. Inspect the registered states, depth cutouts and control path before marking `layered-content` ready. Keep feature demonstrations tied to verified UI behavior.

Map 扫光海报、光束显影、扫光显影, `light sweep poster` and `rotating light reveal` to `layer-reveal`. Read `references/light-sweep.md` in the resolved `layered-mask-reveal` package. Inspect the aligned layers, alternate treatments and intended path before marking `layered-content` available. A flat reference alone leaves that work planned.

Use `typography` if a word needs its own treatment. A graphic sweep can reveal an illustration without implying a successful scan or a change in system state. Use `mechanism` for an actual process trace or `continuous-form` for light emerging between moving solids when that relationship drives the scene.

## Software feature tours

Choose `feature-tour` for a sequence or `interaction` for a single operation. Inspect each claim separately. A model can support an illustrative walkthrough. Cross-device continuity needs a recognizable result on each side. Add `comparison` for matched evidence, `representation-change` for a verified mapping, or `visual-coherence` for an independently curated montage when the corresponding assets exist. A private reference supplies none of those assets.

## Live-action character comedy

For a drawn actor interacting with a real scene or the person filming, use `character-in-scene` or an explicit style such as `实景角色喜剧`, `实景卡通互动`, `真人与动画互动`, `第一人称角色喜剧`, `live-action character comedy` or `POV cartoon comedy`. Read the [staging method](../resources/techniques/elastic-character-performance/references/live-action-comedy.md) in `elastic-character-performance`. A reviewed character plan, rig or performance contract enables direction. Inspect the plate, scale, grips and moving occluders separately. Reference footage alone supplies none of these readiness declarations.

Use `sound-design` with an inspected production plan or picture for the observer's perspective and physical cues. Add `dialogue-voice` for voiced exchanges. A reaction to a sound can play silently on the character's face. Keep learning requests in `create-skill`.

## Ensemble movement and visual style

For 群舞 or 依次入场群舞, derive `character-dance` and follow [ensemble movement](character-direction.md#direct-ensemble-movement). Leave `style` unset when only the choreography is specified. The alias `依次入场群舞` remains available for successive entrances. Keep the same performance method for an explicit look such as `Q版群舞`, `chibi ensemble`, `cute cartoon ensemble` or `anime dance`.

For a local accent such as “只在落地时加一笔漫画线”, describe the surrounding shot and the accent's start and end in `art_direction`. Keep an exclusion such as “不要卡通感” in the brief. Use `avoid_skills` only to exclude an actual method. A realistic actor can still use the same contact solver.

Declare a character plan, rig or performance contract available only after inspecting it. A reference video or an unprepared flat illustration alone does not satisfy that prerequisite. A plan can make the method eligible while rigging or generation remains production work; route eligibility does not certify those assets or a completed performance.

Add `sound-design` with an inspected production plan or picture when music or action sound belongs to the brief; use `soundtrack` for original composition. Keep voice optional. Place art captions clear of the dancers’ silhouettes. A capability update remains `create-skill`, and `publish-existing` retains its separate publication requirement. Honor exclusions and missing assets without substituting an unrelated visual style.

## Voiced character comedy

For voiced comic exchanges or a spoken reversal, derive both `character-dialogue` and `dialogue-voice`. The first selects `elastic-character-performance`; the second selects `motion-sound-design`. Supply an inspected character plan and production plan, then audition the hardest exchange before locking the film. These declarations make the methods available; they do not certify voice quality, body performance or lip synchronization.

Share stable line IDs, selected takes and measured speech intervals with reactions and captions. Keep waveform-driven mouth opening labeled as stylized speech activity unless actual phoneme alignment has been produced and inspected. A brief asking only to rescore existing picture uses `score-existing` with `dialogue-voice`; publication still belongs to the delivery stage.

## Science and educational explanations

Use [narrated explanations](explainer-production.md) to map the audience's question to evidence and a visible mechanism. Select visual goals from that relationship; a request for science communication does not select an archival or map style automatically. Combine `mechanism` with an inspected `equation-model` or `process-trace`, `spatial-navigation` with a meaningful `semantic-map`, or `comparison` with its declared evidence. Add `voiceover` and `captions` with an inspected `production-plan` or picture asset. These audio goals resolve to the same package; load it once.

The `captions` goal opens the final-take alignment and export workflow. It does not certify a transcript or produce speech. Keep display statements separate from full captions, then verify the resulting SRT/VTT against the encoded picture and voice. `score-existing` accepts this goal when its existing-picture prerequisite is met.

## Continuous sensory studies

For a coherent form, moving apertures or light revealed through an authored arrangement, derive `continuous-form` and select `abstract-field-sculpture`. Its occlusion-and-emission reference covers stable object identities, negative space, independent motion time scales and consistent light response. Use inspected geometry or a declared field; a reference clip is learning input, not an available scene model.

For 马赛克光影、彩片光影、曲面半调、Voronoi 光影 or surface halftone, derive `continuous-form`. Read [draw light with colored cells](../resources/techniques/abstract-field-sculpture/references/cell-light.md) with the inspected surface or field. Establish the surface map, normals and shadow receiver before rendering. Use `background-focus` when a screen pattern recedes for reading and `abstract-identity` when individual pieces move through space. A request to learn the technique follows `create-skill`.

An explicitly sensory brief can use perceptual progression as its subject. Product claims and named themes keep their separate communication checks. Do not add a montage, voice, score or new authoring package merely because the scene uses abstract forms. A request to learn this treatment remains `create-skill` mode and can refine the existing package.

## Music-led graphic films

For 叙事电音 MV, 黑白线场, 水墨线场, 版画 MV or an engraved music video, choose `continuous-form` and read [engraved music videos](../resources/techniques/abstract-field-sculpture/references/engraved-mv.md). Inspect an authored field or `custom-geometry` study. A song alone supplies timing. A learning reference supplies neither the production mix nor geometry.

Use the production track to drive the pictures. Choose `soundtrack` separately when composing original music. Keep `video-art` for an edit built from footage and `score-existing` for changing sound on fixed picture. Respect style exclusions and use a stable camera with reduced motion.

## Incomplete briefs

For 文旅宣传片, 真实素材 or a portrait of a craft, first try [sound-led montage](../resources/techniques/adaptive-video-art/references/sound-led-montage.md). [Source the missing material](installation.md#source-real-material) before declaring `source-video` available. Use `style: "声画蒙太奇"` or `style: "sound-led montage"` with `video-art` for this edit. Honor local-only and no-footage briefs. Routing is offline.

For a vocal MV, listen to what changes when a line returns. Use [phrase timing](kinetic-lyrics.md#plan-a-phrase) for animated lyrics and [真实风与代码合成](kinetic-lyrics.md#hybrid-vocal-mv) when the request pairs them with filmed or realistic action. Use `video-art` for inspected footage and `typography` for supporting lyrics. A photoreal scene built in code can remain an original direction. Keep source limits and check the lyric text against the chosen vocal edit.

For `实拍 MV`, `实拍MV`, `胶片感 MV`, `双重曝光 MV` or `live-action music video`, use [live-action music videos](../resources/techniques/adaptive-video-art/references/live-action-mv.md) with `video-art` and inspected production footage. A locked song constrains the picture edit. Use `score-existing` only when changing sound on fixed picture. A song alone cannot satisfy the visual prerequisite.

For `抽帧蒙太奇`, `抽帧 MV`, `抽帧MV`, `定格拼贴` or `stepped montage`, use [stepped montage](../resources/techniques/adaptive-video-art/references/stepped-montage.md) with inspected footage. Mark the gesture and its result, then plan the holds separately from the lyrics.

For `倒影跟踪`, `瞳孔倒影` or `tracked reflections`, use [tracked reflections](../resources/techniques/adaptive-video-art/references/tracked-reflections.md) with the same footage requirement. Inspect the boundary and prepare an aligned insert. A passing foreground object may need a separate visibility mask.

For “把普通视频加工成艺术品” or an equivalent request, derive `video-art` and supply the inspected clip as `source-video`. The model makes this semantic decision; the helper accepts the declared goal or a registered alias such as `视频艺术化`. A single source is sufficient: additional crops, regions and moments may come from it. An edited reference can inform the method without becoming the production source. Keep `create-skill`, `score-existing` and `publish-existing` precedence when the user is authoring a capability, changing only sound or publishing a finished film.

If the product is known but materials are sparse, inspect its documentation or existing project assets. A mechanism can support an authored illustrative model; label it and derive its rules explicitly. Avoid invented measurements and fabricated UI results. State a practical default for duration or aspect ratio when these are preferences. Ask for an input only if its absence blocks the requested result.

An unsupported goal produces a blocker rather than a fallback hero template. A requested child with missing inputs stays visible in the report. Honor the user's intended technique when feasible, then choose a useful alternate scene only if it preserves the communication goal.

## Score an existing picture

Set `mode: "score-existing"` when the request adds or revises sound for an existing film. Supply an inspected `edited-video`, `finished-video` or `animatic`. The helper selects only audio packages, using `sound-design` when no goal is supplied. It does not require a new primary visual scene or select a visual style. A production plan alone can support audio design during `produce`, but does not supply the existing picture required by this mode. Missing media, planned assets, exclusions and unavailable packages remain explicit.

During `produce`, audio goals compose with visual goals and retain role `audio`. Audio does not replace the product's primary visual argument. A voiceover goal opens a voice workflow; it does not imply a particular speaker, provider or permission to clone a reference voice. Select the same audio package once when both goals name it. Publication still belongs to the delivery stage.

For original score construction, request `goals: ["soundtrack"]` and use `motion-soundtrack`; its music and effects stems can then join recorded speech and clips through `motion-sound-design`. Both methods share the picture event clock.

## Delivery

`list` enumerates availability without selecting a production sequence. `publish-existing` requires an available `finished-gif` asset or `finished-video` conversion source and publication authorization, then selects only `github-video-embed` for Release-hosted GIF delivery. Its presence in the catalog does not authorize an upload. A new-film-plus-publication request finishes and verifies production before invoking this delivery stage.

## Procedural typography and code as material

For a programmatic type study, character field, optical code treatment or typography-led graphic montage, first decide whether text carries required information or supplies visual material. Read soft-type-reveals' procedural-type-materials reference for temporal outlines, inverse coordinate sampling and exact restoration. Use cinematic-point-cloud's sampled-graphic-fields reference for persistent character/dot cells or granular density, and ink-fluid-type's contour-growth reference for expanding marks and correlated edges.

Keep the existing routing roles. For a complete montage, select `visual-coherence` with an actually authored and inspected `illustrative-media-set`, then add the `typography` support goal. Palette-led-montage directs the passage relationships; soft-type-reveals does not become the whole product narrative. A direct type effect on an existing scene may use that support alone. Add other techniques only for the passages that need them.

A sequence of effects does not require a continuous morph between every shot. Preserve continuous motion within a passage and choose clean cuts or designed handoffs between passages. Rebuild the source content, controlling behavior, framing, rhythm and ending for the current subject. Do not infer an identity-mapping story from decorative text, a focus handoff from every dot grid, or sound cues from a silent reference.

## Include the making process

Add `production-process` only when the user asks to include making-of footage, component construction, pre-render stages or a transition from work in progress to the finished result. Available models, screenshots and stage assets alone do not select this goal. Resolve the user's free-form request before calling the helper; use `avoid_skills: ["process-to-film"]` for an explicit exclusion.

| Goal | Available asset alternatives | Editorial purpose |
| --- | --- | --- |
| `production-process` | `production-stage-set` or `reconstructed-stage-set` | Include the requested process passage, preserve stage correspondence and reveal the final state through purposeful camera motion |

A `production-stage-set` contains inspected production checkpoints and their subject, stage and viewpoint correspondence. A `reconstructed-stage-set` contains newly authored and inspected presentation stages, with their reconstruction status, dependencies and final-state correspondence declared. Neither a generic subject model nor a finished video supplies these stages by itself. Keep proposed stages `planned` until generated and inspected.

Keep fixed-view records distinct from navigable 3D scenes; inspect available geometry before designing camera travel. The director can author missing presentation stages within an authorized video task. `process-to-film` may carry one passage or a complete making-of film. The helper checks declared readiness; the director inspects the stages and chooses the screen time.

## Local GIF previews

Use `preview-existing` with an inspected `source-video`, `edited-video` or `finished-video`. A request containing only the `gif-preview` goal or `video-gif-preview` skill selects this mode when no explicit mode or authoring request takes precedence. A combined production request remains in `produce` until its picture is finished. The helper resolves only the conversion package, honours exclusions and refuses planned or missing media. It does not need publication authorization and cannot select a publication child.

Inspect the video before choosing start, duration, crop, width, frame rate, palette, dither, background, loop behavior and maximum bytes. The converter reports the encoded result and fails cleanly if the candidate exceeds its budget; choose the next candidate deliberately. Keep conversion distinct from `publish-existing`, which still requires an available finished asset and authorization. For a combined new-film and README request, finish the picture, create and inspect its GIF, then publish the fixed Release assets.
