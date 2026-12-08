# Add a motion skill

A skill is a self-contained production or delivery recipe. Visual skills define a reusable visual language independent of the promotional film. Delivery skills describe an authorized, verifiable publication workflow. The manual entry point is the only collection-wide orchestrator.

## Package contract

Create `skills/<lowercase-hyphenated-id>/` with:

| File or directory | Required content |
| --- | --- |
| `SKILL.md` | YAML `name` and `description`, a clear workflow, visual and timing rules, and acceptance checks |
| `references/` | Focused notes for details that would make the main instructions too long |
| `agents/openai.yaml` | Display name, short description, and a default prompt invoking the skill |
| `scripts/` | Optional self-contained helpers with documented signatures, units, and coordinate assumptions |
| `assets/templates/` | Authored neutral SVG references showing layout, geometry, and hierarchy |

Use the same identifier for the directory, the `name` field, and the catalog entry. Keep the main instructions short enough to read as a working procedure. Link every supporting reference from `SKILL.md`.

Each new technique must have a distinct communication job and clear reasons to omit it. Explain input requirements, coordinate and time units, evidence status, focal identity and entry/exit handoff. Give a reduced-motion alternative where travel, propagation or rapid feedback is involved. A new palette over an existing shot sequence does not constitute a new skill.

## Content rules

Write general rules for composition, color, typography, materials, camera behavior, and timing. State units and distinguish recommended ranges from fixed constraints. Specify final poses and reading intervals as carefully as entrances.

Template references should contain abstract geometry and neutral content slots. Keep project names, product claims, and promotional scripts in separate demonstrations. Public skill packages should remain usable with unrelated subjects.

Inspect the complete reference timeline and consecutive frames around important events before extracting a mechanism. Keep source footage, filenames, logos, identifying content, copied scenes and private analysis outside the repository. Author new vector diagrams. Label suggested parameter ranges as tunable, and distinguish observations from inferred implementation. Avoid claims about sound that were not actually heard.

Keep the package self-contained. If a script or template is required for execution, include it or clearly state the external dependency. Avoid coupling one skill to another unless the relationship is optional and explicit.

## Register the skill

Add an entry to `catalog.json` with `id`, `name`, `version`, `path`, `description`, `tags`, and `preview`. The preview must point to an SVG template inside that skill's `assets/templates/` directory.

Set `kind` to `visual`, `delivery`, or `orchestrator`. Add `routing` with `goals`, `requires_any` and `role`. Each nonempty array in `requires_any` is a group of alternative asset types; every group must have an available member. Visual roles are `primary` or `support`. Add a new goal only for a distinct editorial need and document it in the master routing reference. The router reads this metadata, so registration does not require another hardcoded product rule.

Run `npm run catalog:sync` to refresh the index bundled with the manual entry point. Add the skill to both README tables. Use a new version when its public instructions or assets change in a way that affects the result.

## Verify the result

Run `npm run validate` for package structure and local references. For visual skills, produce a neutral composition or a small motion study and inspect it at delivery size and playback speed. For delivery skills, test the local workflow and verify a previously authorized public asset; run `npm run check:skills` for offline helper tests.

Run `npm run check:routing` for evidence readiness, delivery boundaries and renamed package discovery. Run `npm run check:techniques` for deterministic helper behavior, shared clocks, coordinate transforms and the numerical relationships that a scene depends on. Test a new technique against a concrete possible failure; avoid tests that simply restate its implementation. A static diagram inspection and a video playback check should be reported separately.

Check that the instructions explain the visible result, parameter units are clear, final poses are stable, and templates remain editable. A successful structure check complements visual review; both serve a different practical purpose.

## Media and repository hygiene

Commit text, code, and editable SVG assets. Keep generated PNG, audio, video, frame dumps, dependencies, and build output outside Git. Publish finished renders as release assets or authorized GitHub user attachments; neither needs a tracked media blob.

Contributions are provided under the repository's MIT License. Use only assets that you can redistribute under compatible terms, and preserve any required notices for dependencies.
