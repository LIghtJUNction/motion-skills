---
name: create-motion-skill
description: Develop a new reusable motion skill when asked to explore original animation ideas, create a new visual mechanism, or expand the motion skill collection. Compare existing capabilities, develop materially different concepts, build runnable demonstrations and prepare a content-bound human review. Require explicit human acceptance and repository submission authorization before committing or pushing the new skill.
disable-model-invocation: true
---

# Create Motion Skill

Use this workflow for requests to invent or extend a reusable production capability. A request to make one product film belongs to the motion director. Keep this authoring workflow manual; creating a draft is separate from accepting and publishing its result.

## Protect reference inputs

Treat supplied learning examples as private. Extract general relationships into independently written methods and variable-based prompts; exclude source media, derivatives, transcripts, identifying details and reconstructive shot maps from distributable packages and public text. Keep source-dependent review material local. A methods-only update does not authorize rendered demo uploads, even when another workflow requests previews.

Extend or compose an existing capability when it already covers the mechanism. The new-capability review process below still applies when creating a distinct new package; an authorized textual refinement of existing skills can proceed within the user's existing scope.

## Find a useful gap

1. Read the collection catalog and the nearest existing skills. Record what each relevant skill already explains, where it falls short for the requested communication problem, and whether composition of existing skills solves it.
2. Define the audience's question, the visible relationship that should become understandable, available evidence and constraints. Distinguish observed, measured, simulated and illustrative material. State practical assumptions and continue when the brief permits them.
3. Develop at least three substantially different directions. Change the underlying mechanism, narrative point of view and spatial organization; also explore different camera and timing logic. A color, typeface, logo or terminology change does not create another direction. Use [inspiration questions](references/inspiration.md) to search the mechanism rather than imitate a finished film.
4. Compare the directions with the nearest existing capabilities. Choose a useful, reusable gap and explain the choice. Refine or compose an existing skill when no distinct capability remains. Do not manufacture a new skill merely to increase the package count.

## Build and demonstrate

1. Work on the requested repository's existing branch and workspace. Put an unaccepted package and its production evidence under an ignored draft directory such as `dist/skill-drafts/<name>/`; do not register it in the public catalog yet.
2. Initialize the package with the available skill-creator initializer, using the user's repository destination. Follow the local package contract: concise `SKILL.md`, focused references, agent metadata, authored neutral SVG study, and any scripts required to execute it. Keep a distributable helper inside its package; avoid dependencies on the repository's absolute location.
3. Write the mechanism before visual polish. Specify trigger conditions, inputs, outputs, units, time and coordinate conventions, focal identity, entry and exit states, reading holds, practical parameter ranges, and a reduced-motion alternative where relevant. Explain when to use the skill and at least two counterexamples where it should be omitted.
4. Build the smallest runnable prototype that demonstrates the missing capability. Create at least two demonstrations for materially different subjects using the same instructions. Recompose each around its subject; do not merely rename the first example. Keep product content and rendered media outside the reusable package.
5. Run the prototype, inspect its complete motion and settled states, and record commands with actual exit codes. Check behavior that could fail: state continuity, timing boundaries, geometry, missing inputs or misleading evidence. When independent testing is available, give another maker only the skill and a new brief, without an expected storyboard.
6. Compare the new result with the nearest existing skill. Explain the difference in narrative, composition, visual language, camera and rhythm. Apply the collection's creative-diversity checks when the candidate uses the supported scene contract; document visual review when it uses another renderer.

Use the [neutral study](assets/templates/reference.svg) only to understand alternative relationships. It is not a prescribed opening, scene sequence or prototype to reskin.

## Prepare a reviewable proposal

Fill [proposal-template.json](assets/proposal-template.json). Include the capability inventory, three directions, selection rationale, package contract, two runnable demonstrations and their actual previews. Each demonstration declares a `sourceDirectory` containing its entry, local dependencies and assets; only shared files inside the fully reviewed skill package may live outside that directory. Use self-contained previews or local assets within these reviewed directories. Supply a validation record, a snapshot of the inspected catalog and the exact proposed integration patch, including registry and README changes. These inputs all contribute to the review digest.

```bash
node scripts/review.mjs prepare \
  --proposal /absolute/draft/proposal.json \
  --output /absolute/draft/review-v1
```

The helper creates a readable review pack, a content manifest and a pending decision record. It never grants approval, executes proposed commands or calls Git. Read [the review contract](references/human-review.md) before presenting the result.

Present the chosen mechanism, alternatives and rejection reasons, previews, two reuse demonstrations, validation evidence, proposed repository changes and limitations. Then request a human decision on that concrete package. Explain that this skill requires human review before a new capability enters the collection. Continue independent corrections while review is pending, but prepare a new digest after changing any reviewed input.

## Accept only the reviewed result

1. Retain the human's actual response or review-system record, its author, date and source reference. Record the exact approval quote; never compose a quote on the person's behalf. Model self-assessment, an automatic test result or a request to begin exploration is not a completed human review.
2. Show the originality, clarity, reusability and technical-correctness criteria with the package. Accept either the human's explicit overall acceptance against those criteria, or their individual scores and reasons. For overall acceptance use `assessmentMode: "rubric"`, set `rubricAccepted: true`, and leave every numeric score and score reason null. For human-supplied numbers use `assessmentMode: "scored"`; each dimension needs at least 3 out of 4 with a reason. Never invent numbers or expand a person's short approval quote. A request to revise or an unresolved issue keeps the proposal pending.
3. Verify that the approval covers the current content digest. Retain repository and branch scope and explicit authorization to commit and push. A human may approve quality without authorizing publication. Respect previously given publication authorization when it covers this exact reviewed result; do not request it again unnecessarily.
4. Transcribe only verifiable human decisions into the pending record. Check it against the current files:

```bash
node scripts/review.mjs check \
  --proposal /absolute/draft/proposal.json \
  --review /absolute/draft/review-v1/decision.json
```

`record-complete` means the record is complete and the reviewed files match. The helper does not authenticate a person's identity or establish that a quoted message exists. Inspect the original human source before treating the record as authorization. A mismatch, missing provenance, low score, pending decision or missing submission scope blocks acceptance.

## Submit after acceptance and authorization

Move the accepted package into the requested skills directory and apply only the reviewed integration patch. If its location changed, use `--package-dir /absolute/repository/skills/<name>` with `check`; relative package filenames and content must still match. Recheck after integration and immediately before staging. Any changed package, preview, proposal, validation evidence or integration patch requires a new review pack and human acceptance.

Run the relevant package, catalog, routing and production checks. Inspect the exact staged diff, keep generated media out of Git, commit on the existing branch and push normally only within the human-approved scope. Verify the published files. Do not bypass a branch rule, create a new branch or force-push without the user's authorization.

Deliver the result with one accurate state: draft, awaiting human review, needs revision, accepted but awaiting submission authorization, or published and verified. For pending work, include the review pack and the precise human action needed. Preserve unresolved judgments instead of presenting a model's score as human acceptance.
