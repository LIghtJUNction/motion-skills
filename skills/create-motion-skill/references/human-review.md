# Human review and submission contract

Human acceptance applies to a concrete package with visible results. The creation workflow does the implementation and builds the review pack before asking for a decision.

## Reference confidentiality

Keep private learning references and all their derivatives out of distributable demonstrations and package directories. A review pack may expose source paths, hashes, descriptions or preview media; treat source-dependent packs as private and inspect them before any handoff. Human review of a method does not grant permission to publish its reference.

When publication is limited to prompts, methods and general skills, publish only that reviewed text. Use new subjects and independent wording to explain the technique. Do not publish source transcripts, exact shot maps, embedded media, tracing or encoded payloads. A local preview requirement does not expand the permitted public output.

## Proposal inputs

Paths in `proposal.json` resolve relative to that file. The package directory contains only distributable skill files. Keep review packs, prototypes and rendered previews outside it to avoid a self-referential digest.

| Field | Required evidence |
| --- | --- |
| `skillName`, `goal` | A lowercase skill identifier and the communication problem it solves. |
| `target` | Exact repository in owner/name form and intended branch. |
| `skillDirectory` | The candidate package, including instructions, metadata, references and a neutral SVG. |
| `existingCapabilities` | At least one inspected capability, overlap and the remaining gap. |
| `concepts` | At least three directions with mechanism, narrative, spatial, camera and rhythm logic. |
| `chosenConcept`, `selectionReason` | A referenced direction and a comparison-based reason to choose it. |
| `contract` | Triggers, inputs, outputs, at least two suitable uses and at least two counterexamples. |
| `demonstrations` | At least two distinct subjects, each with a `sourceDirectory`, runnable `source` entry inside it, actual `preview` and explanation. |
| `evidence.catalog` | A snapshot of the catalog used to compare existing capabilities. |
| `evidence.validation` | JSON containing `checks` with actual command, integer `exitCode` and result `summary`; every listed check must pass. |
| `evidence.integration` | Exact proposed integration patch for the package registry, README and relevant routing or validation updates. |

The helper hashes the proposal, every file in the package, every file recursively in each demonstration's `sourceDirectory`, and every listed evidence file. Include all local prototype dependencies and assets in that directory, except shared files in the already bound skill package. Two demonstrations may share a source directory. Keep generated build and review directories outside it; symlinks are rejected. A self-contained HTML preview can live beside the source. Runtime assets served remotely must be made local and included before review so the preview remains reproducible.

The helper also binds the gate implementation so a changed acceptance rule requires a fresh pack. An output directory must be new and outside the package and demonstration source directories; preparation will not overwrite an existing decision. The helper binds the declared source directories without parsing an arbitrary JavaScript dependency graph. Inspect the prototype to ensure its required inputs are within the declared evidence.

The manifest records files and their digest, and `REVIEW.md` summarizes the concepts and contract. The generated `decision.json` starts with `decision: "pending"`, empty reviewer details and null scores. No helper command creates an approved record.

## Scoring

Show all four criteria before requesting the human's decision. A human can explicitly accept the current package against the criteria as a whole, without filling in numbers. Record `assessmentMode: "rubric"` and `rubricAccepted: true`; keep every score and score reason null. Preserve the exact human statement, including a brief response such as “这版通过，提交推送”, and verify its scope from the original conversation.

When a human supplies individual scores, use `assessmentMode: "scored"`. Each dimension must receive an integer score of at least **3 out of 4**, with the person's explanation referring to the demonstrations, package or validation evidence. Do not convert overall acceptance into invented numerical scores. Record unresolved issues as `revise` under either path.

| Dimension | 0–1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Originality | Existing mechanics or a finished example are relabeled or reskinned. | A useful variation exists, but its distinct capability remains weak. | The mechanism supplies a clear, useful capability beyond inspected alternatives. | The capability opens a coherent new family of explanations and retains a simple underlying rule. |
| Clarity | Trigger, behavior or visible result is unclear. | It can be followed with undocumented help or ambiguous timing. | Instructions, units, inputs and motion are understandable from the package and preview. | Another maker applies it correctly without coaching; entry, exit and reading states remain clear. |
| Reusability | It depends on one product or copied sequence. | It transfers only through substantial undocumented rewriting. | Two distinct subjects use the same mechanism with appropriate new composition; counterexamples are clear. | Transfer works under a new brief, and the package makes adaptation and omission decisions easy. |
| Technical correctness | The prototype fails, obscures the mechanism or misstates evidence. | It works in a narrow case while material errors remain. | Demonstrations run, relevant checks pass, claims match evidence and limitations are explicit. | Boundary cases, continuity and reduced-motion behavior are well supported without unnecessary complexity. |

Human review includes complete playback. A screenshot, generated score, automatic test log or model review cannot replace watching timing and transitions. A high visual-difference score does not justify unreadable or semantically empty motion.

## Decision record

The record must identify a human reviewer and a verifiable source: `conversation` or `review-system`, with an original message reference and exact quote. The quoted decision must apply to the current `bundleDigest`; obtain confirmation when a message's scope is unclear. Do not fabricate identities, timestamps, citations or approval language.

Quality approval and publication authorization are separate. Set `authorization.commit` and `authorization.push` to true only when the actual human instruction authorizes those actions for the exact repository and branch. An earlier instruction can supply authorization when it unambiguously covers this result; record its source in `authorization.evidence`. A quality-only approval remains blocked for submission until authorization exists.

`check` reports `record-complete` only when the record, explicit rubric acceptance or passing human-supplied scores, exact current digest and submission scope are complete. This is a local consistency check. JSON fields do not authenticate human identity, and the script cannot verify that an external message exists. The publisher must read the original human sources and verify their authority before acting. The script contains no Git execution, network publishing or approval-generating path.

## Revisions and relocation

Changed package files, proposal text, previews, validation results, integration patch or gate code invalidate the previous digest. Prepare a new review directory and obtain acceptance for that revision. Preserve a previous record as historical evidence only when requested; do not silently carry its score forward.

Relocating an unchanged package is supported with `check --package-dir PATH`. The relative file names and bytes must match. Apply only the approved integration patch, compare the staged diff with it, and recheck before committing. If integration requires a material patch change, update the review pack first.

## Failure states

- `pending`: A concrete draft exists, and human review is outstanding.
- `revise` or `rejected`: A human requested changes or declined the proposal.
- `blocked`: Files changed, evidence is missing, a score is below 3, or publication scope is incomplete.
- `record-complete`: The current files and recorded human decisions are internally consistent; verify the original human sources before submission.

The workflow must name this human-review requirement when it stops for the person's decision. Present the preview and the requested decision together so that the person can evaluate the result immediately.
