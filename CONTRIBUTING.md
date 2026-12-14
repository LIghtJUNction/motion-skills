# Add a motion skill

A skill is a self-contained production or delivery method. Visual skills explain reusable mechanisms and require new creative decisions for each product. Audio skills connect spoken meaning, action sounds, music and quiet to the shared production clock. Delivery skills describe an authorized, verifiable publication workflow. Authoring skills prepare new mechanisms and evidence for human approval. The manual entry point is the only collection-wide orchestrator.

Start with `$motion-skills create a new motion skill for <communication need>`. The bundled [Create Motion Skill workflow](skills/create-motion-skill/SKILL.md) produces distinct concepts, working prototypes, preview media, and a review packet. New visual packages remain outside the registered catalog until a human reviews the exact packet and authorizes its addition. See [the authoring guide](docs/creating-motion-skills.md).

## Package contract

Create `skills/<lowercase-hyphenated-id>/` with:

| File or directory | Required content |
| --- | --- |
| `SKILL.md` | YAML `name` and `description`, applicability limits, product-adaptation workflow, technical rules, and creative and technical acceptance checks |
| `references/` | Focused notes for details that would make the main instructions too long |
| `agents/openai.yaml` | Display name, short description, and a default prompt invoking the skill |
| `scripts/` | Optional self-contained helpers with documented signatures, units, and coordinate assumptions |
| `assets/templates/` | Authored neutral SVG studies explaining geometry, layout, or timing; never a compulsory production composition |

Use the same identifier for the directory, the `name` field, and the catalog entry. Keep the main instructions short enough to read as a working procedure. Link every supporting reference from `SKILL.md`.

Each new technique must have a distinct communication job and clear reasons to omit it. Explain input requirements, coordinate and time units, evidence status, focal identity and entry/exit handoff. Give a reduced-motion alternative where travel, propagation or rapid feedback is involved. A new palette over an existing shot sequence does not constitute a new skill.

Separate the mechanism's invariant relationships from decisions that must change with the subject. State applicability limits and produce an actual rendered study of the difficult relationship. Use the master's [art-direction guidance](skills/motion-skills/references/art-direction.md) to check attention, camera purpose and the choice of renderer. Keep a demonstration's subjects, soundtrack and shot order outside the reusable rules.

## Content rules

Write general rules for composition, color, typography, materials, camera behavior, and timing. State units and distinguish sample values from technical constraints. Specify final poses and reading intervals as carefully as entrances. Do not make one palette, subject, shot order, or timing pattern mandatory for unrelated products.

Reference studies should contain abstract geometry and neutral content slots. Explain the mechanism they illustrate and require the actual project's composition to be designed from its content. Prohibit filling the slots while retaining the same film. Keep project names, product claims, source-identifying material, and promotional scripts in separate demonstrations.

## Originality contract for visual skills

Put the product-specific requirement in the skill's description and workflow, and keep agent metadata and catalog wording consistent. Every visual child must include enough guidance to work independently:

- Define when the mechanism helps and when to omit it. Explicitly allow a better technique if the current product has no matching relationship or action.
- Require a brief grounded in real product behavior and evidence, then compare distinct narrative and visual directions before implementation.
- Require substantive decisions about subjects, composition, motion causes, rhythm, and transitions. Reject direct template reuse, cosmetic reskins, and random novelty.
- Include product-substitution, visual-causality, and reference-comparison checks, with rework before export when they fail. Keep brand consistency, accessibility, and readable output.
- Mark helper defaults and neutral assets as technical studies. Document hardcoded presentation assumptions so they do not silently determine every new film.

Do not add a fixed replacement formula such as an obligatory number of shots, prescribed concept menu, or quota of effects. Keep instructions concise. Delivery-only skills must continue to publish already approved media without forcing creative redesign.

Inspect the complete reference timeline and consecutive frames around important events before extracting a mechanism. Keep source footage, filenames, logos, identifying content, copied scenes and private analysis outside the repository. Author new vector diagrams. Label suggested parameter ranges as tunable, and distinguish observations from inferred implementation. Avoid claims about sound that were not actually heard.

Keep the package self-contained. If a script or template is required for execution, include it or clearly state the external dependency. Avoid coupling one skill to another unless the relationship is optional and explicit.

## Human approval before registration

A passing structural or rendering test is evidence for the reviewer, not creative approval. Prepare a review packet with the new skill, two different application prototypes, playable previews, comparison with existing skills, test results, and the proposed repository patch. Keep the decision `pending` until a person reviews it. Record the real approval source and explicit commit/push authorization; never write an approval on behalf of a reviewer. Any change to the reviewed material requires a new packet and renewed approval. The review checker binds files to a digest but does not authenticate a human identity. Verify the original approval before publishing.

## Register the skill

Add an entry to `catalog.json` with `id`, `name`, `version`, `path`, `description`, `tags`, and `preview`. The preview must point to an SVG template inside that skill's `assets/templates/` directory.

Set `kind` to `visual`, `audio`, `delivery`, `authoring`, or `orchestrator`. An authoring package uses role `author` and never participates as a shot effect. Add `routing` with `goals`, `requires_any` and `role`. Each nonempty array in `requires_any` is a group of alternative asset types; every group must have an available member. Visual roles are `primary` or `support`. Audio packages use role `audio` and participate in production or `score-existing`, without supplying a primary visual scene. Add a new goal only for a distinct editorial need and document it in the master routing reference. The router reads this metadata, so registration does not require another hardcoded product rule.

Run `npm run catalog:sync` and `npm run bundle:sync` to refresh the index and offline resources bundled with the manual entry point. Every resource is derived from its authoring package; do not edit the bundled copy directly. Run `npm run bundle:check` before publishing. Add the skill to both README tables. Use a new version when its public instructions or assets change in a way that affects the result.

For named visual directions, add optional `style_aliases` with concise English or localized names. IDs and display names already match. Aliases must resolve uniquely across visual packages after Unicode, case and separator normalization. The routing helper uses this metadata for the explicit `style` field; the director resolves free-form intent. Document each new style goal and its production inputs in the director's style-directions reference. Style selection must retain missing-input, exclusion and delivery-stage checks.

## Verify the result

Run `npm run validate` for package structure and local references. For visual skills, produce a neutral composition or a small motion study and inspect it at delivery size and playback speed. For delivery skills, test the local workflow and verify a previously authorized public asset; run `npm run check:skills` for offline helper tests.

Run `npm run check:routing` for evidence readiness, delivery boundaries and renamed package discovery. Run `npm run check:techniques` for deterministic helper behavior, shared clocks, coordinate transforms and the numerical relationships that a scene depends on. Test a new technique against a concrete possible failure; avoid tests that simply restate its implementation. A static diagram inspection and a video playback check should be reported separately.

For production-plan or output-inspection changes, run `npm run check:production` and the affected renderer tests. Validate an actual short encoded film as well as malformed contracts and required-output mismatches. Preserve `not-reviewed` states for visual and playback work that the tool did not perform. A valid declaration of text bounds and reading time still needs rendered evidence.

Check that instructions explain the visible result, parameter units are clear, final poses are stable, and reference assets remain editable. When changing creative guidance, try materially different product briefs and inspect whether their main subjects, scene logic, and pacing follow each product. Generic plans with substituted names fail. Structure validation checks package integrity; creative review checks product relevance and substantive design differences. Report the actual scope of each.


## Audio methods

Keep voice, music and action sounds optional and specific to the brief. Distinguish a source file's trim position from the audible landmark inside its retained clip. Declare gains, fades, quiet intervals and delivery targets explicitly. Keep stem files, recordings and encoded media outside Git.

For audio helpers, run `npm run check:audio` and the affected production/routing checks. Exercise real encoded audio with temporary synthetic fixtures: verify event alignment, retained preparation and tails, exact duration, missing sources and safe handling of local paths. Measure final encoded loudness and true peak separately from listening. Never mark pronunciation, intelligibility, sound identity or mix quality reviewed from waveforms or a passing numeric check.

## Media and repository hygiene

Commit text, code, and editable SVG assets. Keep generated PNG, audio, video, frame dumps, dependencies, and build output outside Git. Publish finished renders as release assets or authorized GitHub user attachments; neither needs a tracked media blob.

New contributions are provided under the [repository license](LICENSE), to the extent you have the rights to license them. Prior MIT grants are preserved in [LICENSE-MIT](LICENSE-MIT). Use only assets that you can redistribute under compatible terms, and preserve any required notices for dependencies.
