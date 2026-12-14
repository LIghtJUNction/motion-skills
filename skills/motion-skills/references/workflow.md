# Production checklist

## Reference privacy and publication scope

Read [the reference boundary](private-reference-boundary.md) before learning from supplied media. Keep originals, derivatives and source-specific working records local. Review the exact text files and generated technique copies before publishing generic prompts or methods. A methods-only update includes no media upload, source report, source link or reconstructive shot list.

## Product brief and routing

For an existing video awaiting publication, inspect and deliver the authorized file; do not restart creative production. For a new film, establish the audience's task, real product objects and operations, observable value, supporting evidence, required brand identity, and delivery constraints. Read available product material before making the central visual claim. Label conceptual depictions and assumptions; omit unsupported capabilities or metrics.

For a style-extraction request, describe transferable motion and composition principles with neutral studies. Exclude source-specific subjects and scripts, and state how the principles must be adapted to future products. A reference study is never a ready-made storyboard.

## Creative direction

For every new cut, start with the [viewer’s experience](expression-review.md#emotion). Say in plain words what someone might think or feel differently by the end, why it matters and which detail earns it. If the pitch only describes a look, revise it before storyboarding.

[Screen real footage](installation.md#screen-footage) before storyboarding. Check recent work by eye as well as by file. After locking the edit, record the originals that made the cut once per film.

Compare distinct ways to explain this product before selecting skills. Write a short direction note for each candidate: its narrative entry, main subject or action, scene organization, and product reason. Recoloring or relabeling the same sequence fails this comparison. Do not turn the comparison into a fixed menu, fixed number of shots, or an obligatory sequence of effects.

Apply the [early originality checks](originality.md#reject-an-ordinary-concept-before-expansion) to the candidate and its hardest rendered passage. Record the actual departure from a routine treatment and rebuild a failed concept before expanding the timeline. A sparse layout or the absence of forbidden words does not establish expressive quality.

Use [surprise design](surprise-design.md) when discovery is part of the intended experience. In that case, render the complete decisive passage and inspect the discovery at normal speed before expanding the film. Keep hypothetical audience expectations explicit. Use [the study protocol](surprise-study.md) and `scripts/surprise-evaluation.mjs` for supplied or authorized audience data; preserve a pending audience state when no real responses exist.

Select the direction that best serves the intended experience in a representative pilot and make routine choices autonomously. Use catalog entries only to find mechanisms needed by that design. Choose custom product footage, interface behavior, diagrams, typography, or other suitable scenes when the catalog effects add no explanatory value. Using no visual child is valid.

Keep brief and direction notes with the project's editable source. A short note is sufficient; this process requires no new framework or approval ceremony.

Define the visual system's stable relationships, subject-specific decisions and applicability limits with [art-direction.md](art-direction.md). Choose the renderer from the real material and delivery needs. Render an uncertain scene using the actual copy and data before expanding it into a full film.

For a visually driven showreel, apply [spectacle promo standards](spectacle-promos.md) before expanding the timeline. Keep skill coverage in the project notes, remove recurring corner labels and explanatory overlays, and default to no narration. Pilot the hardest handoff and a representative dense passage at normal speed; a beautiful still does not establish the requested fast, fluid rhythm. A longer requested runtime needs evolving passages and contrast, not uniformly stretched demonstrations.

## Meaning, picture and type

Read [expression-review.md](expression-review.md) before the storyboard. Write each passage’s contribution in its existing purpose notes, then decide how image, motion, sound and words work together. Keep technique coverage and direction notes off screen. At rough-cut review, record separate observations for meaning/copy, picture and type in the existing curation evidence; recompose after removing redundant wording. Start with a plain cut. Try [lettering and effects](kinetic-lyrics.md#art-captions) separately when they serve the idea or the brief. Keep necessary captions and locked pictures intact.

Audit the current runtime, generated standalone output, persisted generated defaults and recorded timeline with the [delivered-copy procedure](expression-review.md#inspect-the-actual-delivered-copy). Collect the visible and spoken inventory, run `node scripts/check-copy.mjs /absolute/copy-inventory.json`, and inspect the final encoded text. Keep the literal scan and semantic judgment separate. Refresh every affected derivative before reporting a wording correction.

## Shared timeline

Record each shot's start, end, communication purpose, actual product action or evidence, focal subject, composition, transition cause, settled hold, and text. Choose rhythm from the information and intended feeling. Reusing a previous shot order, geometric progression, camera path, or audio arc with new labels is prohibited. For an explicit style request, preserve its requested cadence and transition grammar while deriving the subject, media interpretations and narrative from the current product.

Normalize geometry and use seconds. Choose a coherent visual system for this project while allowing scenes to differ according to purpose. Derive framing and reading time from the content at the target size; do not impose default black backgrounds, centered heroes, fixed card stacks, or repeated blur entrances.

Keep executable scheduling data in the [production plan](production-plan.md). Run `node scripts/production-plan.mjs /absolute/project/plan.json` from the master package. Resolve sound cues by event ID and preserve an explicit reading budget for each fully legible text state. Use empty arrays for a deliberate absence of text, events or sound; missing data remains an error. A silent film and a single stable shot are valid.

The repository exporter accepts `--scene /absolute/scene.mjs --plan /absolute/plan.json`, reads output specifications from the plan and passes the compiled data to the scene. Inspect the scene and score code to ensure both consume those events. Other renderers can use the same compiled data. Declared timestamps alone do not measure the encoded sound or visible action.

The repository's `npm run render` is a renderer for `studio/film.mjs`, the bundled promotional film. `promo/storyboard.json` documents that film and is not consumed by the renderer. New product work needs its own authored scenes and rendering setup; modifying only that JSON cannot change the rendered scenes.

## Voiceover and sound

Route audio work to `motion-sound-design` and read its focused references. For an existing picture use `score-existing`; for a new film design sound alongside the visual argument. Decide whether each passage is carried by speech, music, material sounds or quiet. Keep voice optional and make the sound palette specific to the product.

When the brief genuinely needs speech, write short conversational phrases with a concrete purpose. Remove generic manifesto copy and words that merely describe the visible action; omission remains the default for a spectacle promo. If the latest feedback removes narration, do not keep it to satisfy an earlier coverage list. Required tutorial and accessibility captions retain their purpose and timing.

Record or generate complete spoken phrases using an authorized voice, inspect pronunciation and natural emphasis, and fit dependent shots to the chosen take. Use shared event IDs for semantic stresses and action contacts. `asset_anchor` identifies the audible landmark inside a retained clip; the compiler subtracts it from the event time when placing that clip. Do not confuse file start, source trim and audible attack.

Build a rough mix from isolated stems, choose gains and fades explicitly, and preserve intentional gaps and tails. Measure the actual encoded film, then listen at normal speed, low volume and in mono. Keep pronunciation, intelligibility, material fit and emotional pacing unreviewed until heard. Do not describe waveform-only evidence as a listening review. GIF previews cannot carry this sound; their linked full film must use an audio-capable format.

## Originality review before export

Review the storyboard, then the lightweight preview, against these questions:

| Check | Passing evidence | Rework trigger |
| --- | --- | --- |
| Thought and feeling | A viewer can follow what changes and point to the detail that made it matter | A smooth cut skips the reason for a reaction, a slogan supplies the entire idea, or the score dictates an unearned feeling |
| Product substitution | Main scenes express the actual task, objects, or mechanism | An unrelated product fits after replacing branding and captions |
| Visual causality | Major motion explains a real action, relationship, or result | Generic spectacle replaces the central demonstration |
| Structural difference | Narrative, subjects, composition, pacing, or transitions change for product reasons | Changes are limited to copy, color, logo, seed, or effect quantity |
| Reference comparison | Supplied examples and accessible recent work were compared concretely | An existing sequence is reused without substantive redesign |
| Clarity | The viewer can follow the product action and read the message | Novelty makes the result harder to understand |
| Meaningful surprise | The setup establishes an expectation, a subject-specific change is visible and its resolution is worthwhile | A predictable sequence, arbitrary disruption, confusion or an empty payoff survives the rough-cut review |

Revise failed scenes before a full export. Compare available references even when no production history is accessible; report the comparison's actual scope. Preserve legitimate brand consistency and low-level motion primitives. Do not claim global uniqueness or treat arbitrary variation as evidence of good design.

Apply [taste curation](taste-curation.md) to the actual rough cut. Compare alternatives for disputed choices and compare a passage with its weakest element removed. Remove deleted shots from the final plan and review corrections before keeping them. Before final delivery, [record the whole-film review](taste-curation.md#bind-the-decision-to-the-deliverable) and run `node scripts/check-curation.mjs --plan <plan.json> --review <curation.json> --video <film.mp4>` from the installed skill. Rework a failed passage. Keep an incomplete review in draft. Preserve the user's existing publication authorization.

## Technical verification

Inspect the actual preview and final output. Confirm readable text, stable identity, coherent depth, no accidental clipping or flash, motion comfort, and consistent frame timing. Check container, streams, resolution, duration, and frame rate with an available media inspector. If no visual playback tool is available, distinguish still-frame and metadata checks from playback. Record creative review separately from these technical results; neither substitutes for the other.

Run `node scripts/inspect-delivery.mjs --video /absolute/final.mp4 --plan /absolute/plan.json --out /absolute/inspection` from the installed master. Check `report.json` and the generated contact sheet. Review the first/last frames, every shot boundary, semantic event neighborhoods and fully readable text states. The inspector requires matching dimensions, frame rate, duration and audio policy, plus any declared codec and pixel format. Metadata-only `--probe-only` runs leave sampling unperformed.

Use [temporal review](temporal-review.md) to examine movement between sampled stills. Run the director's `scripts/measure-motion.mjs` on an encoded preview when checking unexpected freezes or loop joins, including a region around the subject that should move. Reconcile low-change candidates with planned holds; whole-frame motion can come from a camera or background. Verify arbitrary scene seeks separately, and declare whether repetition uses continuous motion or an intentional cut.

Read the actual on-screen copy at delivery size and watch the full encoded film at normal speed. Listen to the mix when sound exists. The inspector intentionally leaves visual, playback and sound-alignment decisions unreviewed; record the observed findings in project review notes. Rework failed scenes and refresh their rendered evidence. Do not turn a successful metadata check into a completed creative or playback review.

## Delivery boundary

Keep rendered media outside Git. Publication, uploading public media, closing issues, force pushes, and release creation are separate side effects; perform only those authorized by the user's task. Do not treat skill installation or invocation as permission to publish. If publishing is requested, use the registered delivery skill, verify its actual player and media response, and report the destination and limitations.

## Maintain the collection

For requests to create a reusable technique, load the resolved `create-motion-skill` authoring workflow. Keep a new candidate as an unregistered draft until a human accepts the exact reviewed package and authorizes commit/push to the named repository and branch; automated checks and model approval do not satisfy this gate. After that acceptance and authorization, register the new child in the root catalog, run `npm run catalog:sync` and `node tools/sync-master-resources.mjs`, then `npm run validate` and the routing tests. This updates both the index and the offline resource library that travel with the entry point. Each visual child must carry its own applicability limits, product-adaptation instructions, and originality checks so direct invocation preserves this contract.

Installing only the entry point supplies its selected child instructions, helpers, references and neutral assets through the bundled library. Independently installed siblings remain optional and take precedence when unambiguous. Load only the resources needed for the current task. The installation contract and resolver statuses are documented in [installation.md](installation.md).
