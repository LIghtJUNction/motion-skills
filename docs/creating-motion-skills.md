# Create a motion skill with human review

Invoke [`$motion-skills`](../skills/motion-skills/SKILL.md) with a request to create a new reusable motion skill. The director loads its bundled [Create Motion Skill](../skills/create-motion-skill/SKILL.md) workflow to explore the capability, build demonstrations and prepare a concrete human review. The workflow keeps an unaccepted visual skill in a draft directory. It registers, commits and pushes the result only after a human accepts the reviewed content and authorizes submission to the stated repository and branch.

```text
$motion-skills Create a new reusable motion skill for a useful capability missing from this collection.
Develop three substantially different mechanisms, choose one, and build it.
Demonstrate it on two different subjects and show me the review pack.
Keep the candidate pending until I have reviewed the actual result.
```

The single-entry installation needs no separate authoring skill. Only if you explicitly install `create-motion-skill` as a standalone package can you invoke `$create-motion-skill` directly.

## From inspiration to a useful capability

Inspect existing skills before selecting a concept. Record the communication problem, overlap with the closest techniques and the remaining gap. A new name, palette, typeface or scene order does not establish a new capability. When composing existing techniques solves the problem, use that result or improve the existing guidance.

Develop at least three directions whose mechanism and narrative or spatial logic differ. Explain what causes the visible change, what the viewer learns and why motion helps. Choose the smallest useful mechanism and write its inputs, outputs, trigger conditions, adaptation rules and counterexamples. The [inspiration questions](../skills/create-motion-skill/references/inspiration.md) support this exploration without prescribing a promotional film template.

Build two demonstrations for different subjects. They should share the underlying rule while adapting their argument, geometry and timing to each subject. Run the prototype, inspect full playback and record actual validation commands. Keep the neutral skill package separate from product-specific content and generated media.

Each demonstration declares a source directory containing its entry file, local dependencies and assets. The review digest includes every file in that directory, so changing an imported helper invalidates the prior record even when the entry file is unchanged. Shared dependencies inside the reviewed skill package are also bound. Keep previews self-contained or include all of their local assets in those directories; remote runtime assets are unsuitable for a reproducible review.

## Review states

```mermaid
flowchart TD
    A["Three distinct directions"] --> B["Runnable package and two previews"]
    B --> C["Pending human review"]
    C -->|"Revise"| B
    C -->|"Accepted"| D["Verify human source and submission scope"]
    D -->|"Authorized"| E["Submit and verify"]
    D -->|"Scope missing"| F["Await submission authorization"]
```

The assistant should complete the reviewable package before requesting acceptance. The human sees the selected mechanism, alternatives, instructions, actual previews, validation results and proposed registry/README changes together. A request to begin ideation does not constitute acceptance of a later unseen result.

## Prepare the review pack

Copy the [proposal template](../skills/create-motion-skill/assets/proposal-template.json) into an ignored draft directory, fill it with the actual proposal and provide the referenced files. The complete [input and decision contract](../skills/create-motion-skill/references/human-review.md) describes every field.

```bash
node tools/skill-review.mjs prepare \
  --proposal dist/skill-drafts/new-capability/proposal.json \
  --output dist/skill-drafts/new-capability/review-v1
```

Preparation writes three files:

| File | Purpose |
| --- | --- |
| `REVIEW.md` | Readable comparison of the directions, selected mechanism, package contract and demonstration paths. |
| `manifest.json` | Content digest and file manifest covering the proposal, package, full demonstration source directories, previews, validation, catalog snapshot, integration patch and gate implementation. |
| `decision.json` | Pending human decision with null scores and no publication authorization. |

Preparation refuses an existing output directory so it cannot replace a person's decision. Use a new review revision after modifying the proposal. Keep review output outside the candidate package to avoid making the digest depend on its own generated files.

## Human acceptance criteria

The human reviews **originality, clarity, reusability and technical correctness**. Present those criteria with the actual result. The person can accept the current package against the criteria as a whole; this uses `assessmentMode: "rubric"` and `rubricAccepted: true`, with all numeric scores left null. A short explicit response is valid when its original context clearly identifies the reviewed result and scope. Preserve it verbatim; do not expand the quote or invent ratings.

When the human chooses to provide numbers, use `assessmentMode: "scored"`. Every dimension must reach 3 out of 4, with a reason. A 3 means the capability is distinct and useful, instructions are understandable, two subjects demonstrate transfer, and execution and claims agree with evidence. A 4 requires stronger transfer or validation. The [full scoring anchors](../skills/create-motion-skill/references/human-review.md#scoring) make these standards inspectable without requiring a numerical form from every reviewer.

Record the reviewer's real identity, date, original source reference and exact statement. Do not convert model self-evaluation, a CI result or a synthetic test record into human approval. Any unresolved issue keeps the decision at `revise` even if its numbers meet the threshold.

Submission scope is recorded separately. The human may accept the skill's quality without authorizing a commit or push. Existing explicit authorization remains usable when it covers the reviewed result and destination; record its actual source rather than repeatedly requesting the same permission.

```bash
node tools/skill-review.mjs check \
  --proposal dist/skill-drafts/new-capability/proposal.json \
  --review dist/skill-drafts/new-capability/review-v1/decision.json
```

A complete, current record produces `record-complete` and exit code 0. Pending, rejected, incomplete or stale records return a blocking status and exit code 2. Malformed files or missing inputs exit with code 1. The helper requires explicit human provenance, overall acceptance of the displayed criteria or four passing human scores, no unresolved issues and authorization for both commit and push to the exact target.

The helper verifies consistency, not identity. An editable JSON record cannot authenticate a person or prove that an external statement exists. The publisher must inspect the original human review and authorization sources before submitting. Neither preparation nor checking executes Git, performs network publishing, runs commands from the proposal or manufactures an approval.

## Apply the accepted change

Move the unchanged candidate package into `skills/<name>/` and apply the exact reviewed integration patch. Recheck against the new location with `--package-dir /absolute/repository/skills/<name>`. The package's relative filenames and bytes remain the review identity; changing its location alone does not invalidate it.

Inspect the actual staged diff against the approved patch, run relevant package and catalog checks, and submit on the existing authorized branch. Any change to a reviewed source, preview, evidence file, integration patch or the acceptance helper invalidates the previous content digest and requires a fresh review. Keep videos, screenshots and other generated binaries out of Git.

## Regression coverage

Run the focused checks with:

```bash
npm run check:authoring
```

The tests cover pending defaults, preservation of an existing decision, both human-acceptance paths, short exact approval quotes, rejection of invented scores in overall acceptance, AI-authored review rejection, missing provenance, low scores, unresolved issues, missing submission authorization, mismatched targets, changed prototype dependencies and other content, unchanged relocation, repeated previews, failed validation and execution from an installed package without a repository root. Complete records inside tests are explicitly synthetic and remain in temporary directories; they grant no real approval.

The [creative diversity regression](creative-diversity.md) remains a separate check using three geometric motion studies. It can supply structural evidence when a new technique uses that renderer. Human review decides whether a newly authored capability is useful, clear, reusable and correct for its intended scope.

## 中文调用

使用 `$motion-skills 创建一个新的可复用动效技能：……` 请求探索新机制、制作新技能和审核材料。主路由会读取内置创作流程，无需另装全局子技能。只有明确单独安装 `create-motion-skill` 时，才使用 `$create-motion-skill` 作为独立入口。流程先比较现有能力，再产生三个实质不同的方向，完成可运行原型和两个不同主题的演示，最后把具体成果交给人类审核。只有当前内容通过人审、提交与推送范围获得授权后，才登记并入库。改颜色、换字体、换名字和模型自评均不替代这一步。
