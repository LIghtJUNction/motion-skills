# Routing contract

The model reads the brief, inspects assets and chooses the argument. The local helper makes missing prerequisites and unavailable packages visible. It uses semantic goals supplied by the model. The explicit Fable-style request is also recognized from a style field or a matching production prompt; a product name alone does not select it.

## Brief input

Pass a JSON object to `node scripts/route-skills.mjs /absolute/brief.json`.

| Field | Values and meaning |
| --- | --- |
| `mode` | `produce` (default), `list`, `publish-existing`, or `create-skill`; explicit modes override prompt inference |
| `goals` | Ordered editorial goals from the table below; derive them from the brief |
| `style` | Optional explicit style, such as `fable`, `fable-style`, or `fable-promo` |
| `prompt` | Optional original user request; recognizes explicit Fable video-style language and requests to create or extract a reusable motion skill |
| `assets` | Array of `{id, type, status}`; `status` is `available` or `planned` |
| `requested_skills` | Optional skill IDs explicitly requested by the user |
| `avoid_skills` | Optional skill IDs excluded by the user or creative direction |
| `reduced_motion` | Optional boolean; propagates an adaptation requirement |
| `publication_authorized` | Explicit boolean for a publication request |

Add free-form product, audience, claim sources, duration, format and creative rationale to the same brief for the director. The helper deliberately does not turn those values into a fixed storyboard. Asset `available` means the operator has inspected it; a declaration is not independent evidence verification.

For each `routing.requires_any` group in the catalog, at least one listed asset type must be available. Every group must be satisfied. Planned assets remain blockers until created and inspected. The helper prefers installed packages in the same skills root, refuses ambiguous duplicate frontmatter names, and otherwise uses the director's bundled technique resources. Read the returned `path` and resolve resources from `package_root`; do not assume a sibling `SKILL.md`. Missing or corrupt resources remain blockers; no implicit network download occurs. See [installation.md](installation.md).

## Skill authoring

`create-skill` selects only `create-motion-skill`, with role `author`. Without an explicit mode, that requested ID, the `create-motion-skill` goal, or an unambiguous request such as “新增一个动效技能”, “从视频提取一个独立技能”, or “create a reusable motion skill” selects authoring. A request to make a video using existing skills remains production. The helper respects explicit exclusions and negated authoring requests; it does not treat a style request as permission to author a new package.

The authoring child decides what reference material and validations the new technique needs. Producing a demonstration video, delivery and publication remain separate tasks. An explicit `produce` mode does not route authoring or delivery children as visual techniques; `publish-existing` still selects only the delivery stage.

## Editorial goals and assets

| Goal | Asset types | Decision |
| --- | --- | --- |
| `style-fable` | Actual product brief, then newly authored subjects and media | Preserve a recognizable invariant across match cuts with a tightening middle and a long resolution |
| `interaction` | `ui-capture` or `ui-model` | Show an action and visible response; label a model as illustrative |
| `comparison` | `paired-measurements`, `paired-simulation` or `category-measurements` | Match conditions and scales; synchronize evolving evidence and keep categorical reveals separate from observation time |
| `mechanism` | `process-trace` or `equation-model` | Show an operation and dependent output histories; derive several channels from one state with explicit units and transforms |
| `spatial-navigation` | `semantic-map` | Navigate stable relationships; preserve construction state across changes of scale |
| `field-dynamics` | `scalar-field` or `vector-field` | Encode known quantities as color or calibrated geometry; a scalar field supplies no flow direction |
| `interaction-feedback` | `feedback-events` | Connect a semantic action to local and surrounding responses |
| `structure` | `interface-structure` | Expose hierarchy or layers the audience needs to understand |
| `abstract-identity` | `custom-geometry` | Use geometry rooted in the product, with an explicit communicative role |
| `visual-coherence` | `curated-media-set` or `illustrative-media-set` | Connect meaningful views through palette roles and editing; inspect media rights |
| `layer-reveal` | `layered-content` | Expose a meaningful hidden layer with shared coverage and subject coordinates |
| `feature-annotation` | `tracked-footage` or `subject-model` | Attach callouts to verified features with explicit identity and occlusion handling |
| `contrast-boundary` | `contrast-model` | Maintain subject identity through complementary field regions; verify shared-edge sampling |
| `typography` | Final copy in the brief | Support a message without becoming the film's universal main effect |

Fable style is selected before supporting goals when explicitly requested. Natural-language negation suppresses this trigger; `avoid_skills` blocks an otherwise requested candidate. A structured `style` field records the operator's resolved intent; preserve the user's exclusions when constructing it. Style selection does not prove product facts or supply assets: inspect the project and author original scenes before rendering. Unknown styles do not produce a fallback.

The route output contains proposals in requested goal order, blocked goals, explicit requests, excluded packages, and unresolved production requirements. Select the relevant candidates per shot. Do not assemble the catalog table top to bottom. The helper may return several primary candidates for different goals; it never means that all should animate at once.

## Incomplete briefs

If the product is known but materials are sparse, inspect its documentation or existing project assets. A mechanism can support an authored illustrative model; label it and derive its rules explicitly. Avoid invented measurements and fabricated UI results. State a practical default for duration or aspect ratio when these are preferences. Ask for an input only if its absence blocks the requested result.

An unsupported goal produces a blocker rather than a fallback hero template. A requested child with missing inputs stays visible in the report. Honor the user's intended technique when feasible, then choose a useful alternate scene only if it preserves the communication goal.

## Delivery

`list` enumerates availability without selecting a production sequence. `publish-existing` requires an available `finished-gif` asset or `finished-video` conversion source and publication authorization, then selects only `github-video-embed` for Release-hosted GIF delivery. Its presence in the catalog does not authorize an upload. A new-film-plus-publication request finishes and verifies production before invoking this delivery stage.
