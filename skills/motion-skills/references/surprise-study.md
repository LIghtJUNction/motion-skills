# Evaluate surprise with audience evidence

## Contents

- Choose the evidence question
- Lock a first-view comparison
- Collect the response
- Run the portable evaluator
- Read the result
- Estimate contextual prediction rarity
- Revise without contaminating the evaluation
- Statistical references

## Choose the evidence question

Use [surprise design](surprise-design.md) for the creative decisions. Use this protocol when audience statistics would help choose between fixed versions. Prepare the study or analyze already supplied observations within the user's authorization; contacting participants and publishing their data require the corresponding authorization. Continue creative work when participants are unavailable, with audience validation recorded as pending.

Keep the question narrow: does this candidate improve a predeclared response for these viewers, compared with this credible baseline? A single pair supports a conclusion about that pair. Evaluating the skill across subjects requires separately sampled briefs and fresh productions; repeating observations of one film does not add new subjects.

The portable [evaluator](../scripts/surprise-evaluation.mjs) deliberately supports one topic, two versions and one observation per viewer. It uses Node's standard library and sends no data to a service. Keep raw responses, recruitment records and reference-derived observations in a private project directory outside the repository and its published outputs.

## Lock a first-view comparison

Create an ordinary but competent baseline and a candidate for the same audience and communication goal. Preserve factual content, intended viewing conditions and relevant constraints. When changing several production choices together, describe the comparison as an entire-version comparison; attributing the result to one effect requires a separate controlled comparison.

Before recruiting, record the exact version identifiers, primary question, response wording, comprehension rubric, rating thresholds, audience eligibility, assignment procedure, fixed sample size and minimum worthwhile improvement. Date and preserve that protocol with the private project records. Set `preregistered: true` only after actually recording it before seeing responses. The JSON flag is a declaration, not a verification service.

Assign eligible viewers randomly to one version using a pre-generated balanced random allocation. Alternating A/B assignments is predictable and is not randomization. Screen familiarity before assignment: a first view means the person has not seen any version of the same premise or reveal. Keep the assignment record even if a viewer quits or a protocol deviation is discovered later.

Show each person only one version for the primary surprise measure. Showing both versions to the same person reveals the content during the first viewing. A separate paired comparison can help judge editing, clarity or preference, with randomized order and ties allowed; retain that outcome outside this first-view analysis. Likewise, use separate people for the prefix-prediction panel below, since asking for a prediction can change subsequent viewing.

Choose the fixed sample size from the worthwhile effect and desired uncertainty. The template's 50 per arm is an editable planning example, not a power calculation. The helper withholds confirmatory status below 20 per arm as an engineering guard against tiny samples. Reaching that floor does not establish sufficient power. Preserve the planned stopping rule; inspecting results repeatedly and stopping at a favorable interval changes its interpretation.

## Collect the response

Ask neutral questions after playback without announcing which version is expected to win. Use the same wording and scale anchors in both arms:

| Measure | Example wording and anchors | Record |
| --- | --- | --- |
| Surprise | How unexpected was what happened? 1 = entirely expected, 3 = moderately unexpected, 5 = very unexpected. | Integer 1–5, or `null`. |
| Comprehension | Ask the viewer to explain the relevant change or relationship in their own words, using a prewritten scoring rule. | `correct`, `incorrect`, or `null` while unscored/missing. |
| Value | Was the discovery worth watching? 1 = not worthwhile, 3 = moderately worthwhile, 5 = very worthwhile. | Integer 1–5, or `null`. |

Ask comprehension questions after playback so they do not spoil the reveal. Score them without knowing the viewer's assigned version where practical. For abstract work, predefine a neutral task that checks whether the central perceptual change was noticed and followed; allow multiple sensible descriptions. If the work has no appropriate correctness criterion, use a separate descriptive study and leave this combined endpoint inapplicable. Never invent a factual quiz just to obtain a passing score.

Retain free-text reasons and relevant timestamps in private review notes. Distinguish startle, confusion, familiarity and sustained discovery when reading these answers. Completion, likes and replay counts may supply other information, but do not identify the reason for watching on their own.

Define the optional primary endpoint `meaningful-surprise` as all three conditions together: surprise at or above the chosen threshold, comprehension correct, and value at or above its chosen threshold. The template uses 4 for both ratings. This is a project-defined binary endpoint, not a validated psychological scale or a weighted artistic score. Preserve the component distributions and separate taste review; the joint endpoint can improve while one component worsens.

## Run the portable evaluator

From the installed motion-skills package, create an empty plan in the private project directory:

```bash
node scripts/surprise-evaluation.mjs --template > /absolute/private-project/surprise-study.json
node scripts/surprise-evaluation.mjs /absolute/private-project/surprise-study.json
```

In the repository, use `node skills/motion-skills/scripts/surprise-evaluation.mjs` or `npm run evaluate:surprise -- /absolute/private-project/surprise-study.json`. Save its JSON output privately when needed. The helper emits no fabricated viewers. A valid report exits 0, including an inconclusive report; malformed input exits 1. Exit status is a technical result, not an acceptance decision.

Edit the template's protocol and exact version identifiers before collecting data. The input contract is:

| Field | Required value |
| --- | --- |
| `schemaVersion` | `1`. |
| `study.id`, `audience`, `question` | Nonempty study identity, recruitment audience and primary question. |
| `study.design` | `randomized-first-exposure` or `observational-first-exposure`. |
| `study.provenance` | `human` or `synthetic`; model-generated opinions are not human observations. |
| `study.preregistered` | Whether the actual protocol was recorded before responses. |
| `study.plannedPerArm` | Positive integer fixed assignment count for each arm. |
| `study.minimumLift` | Absolute proportion difference, from 0 to 1. `0.10` means ten percentage points. |
| `study.endpoint` | `name: "meaningful-surprise"`, `surpriseAtLeast` and `valueAtLeast` as integers 1–5. |
| `variants.baseline`, `variants.candidate` | Distinct `id` values and the exact `version` of each video. |
| `responses` | All assigned viewers, including incomplete observations. Initially `[]`. |

Each response contains an anonymous `viewerId`, `variantId`, exact `version`, `source` matching the study provenance, `firstExposure` boolean, and the three outcome fields `surprise`, `value`, `comprehension`. Use `null` for a missing outcome; missing fields are invalid. Use one stable viewer ID across the study. Duplicate viewers, unknown variants, mixed row provenance, wrong versions and invalid ratings are rejected.

If repeated exposure is discovered, retain the row with `firstExposure: false`. The report exposes that deviation and withholds confirmatory support. The helper validates recorded fields; it cannot discover omitted assignments, genuine identity reuse, undisclosed prior exposure or dishonest provenance declarations.

## Read the result

The report separates assigned counts, complete responses, missing rows, repeated exposure, rating histograms and comprehension. Every outcome uses the assigned denominator. Inspect the components and the reasons before the status:

| Status | Meaning |
| --- | --- |
| `plan` | No viewers have been entered. Audience evidence is pending. |
| `pilot` | Data are descriptive because one or more confirmatory conditions are unmet; inspect `reasons`. Synthetic fixtures always stay here. |
| `inconclusive` | The declared complete fixed-sample protocol qualifies, but the interval does not establish the planned improvement. This does not establish equality. |
| `candidate-supported` | Under the declared protocol, the joint endpoint's difference interval is entirely above the predeclared worthwhile margin. This is support for that endpoint and those versions. |

Support requires human provenance, declared randomized first exposure and preregistration, at least 20 planned people per arm, exactly the planned assignment count in each arm, complete outcomes and no repeated exposure. The lower bound of `comparison.newcombe95` must be strictly greater than `minimumLift`. Under-enrolment and overrun both remain descriptive. Protocol declarations appear in `declaredProtocol`, with their independent verification explicitly unperformed.

For complete outcomes, the helper reports approximate 95% Wilson intervals for arm rates and the Newcombe method-10 interval for candidate minus baseline. These use independent binary observations at a fixed sample size. They express sampling uncertainty under that design, not a 95% probability that a particular film is good. Recruitment bias and inaccurate protocol declarations remain outside the calculation.

Missing outcomes receive explicit bounds. A known failed criterion establishes a failed joint endpoint; all three criteria satisfied establish success; the remaining cases are unknown. For `s` known successes, `u` unknown endpoints and `n` assigned people, the possible observed joint rate is `[s/n, (s+u)/n]`. The difference bounds subtract the opposite arm's extremes. These are missing-data bounds, not confidence intervals. Any raw missing outcome withholds the joint Wilson/Newcombe interval and confirmatory status; complete individual components can retain their own descriptive intervals.

`candidate-supported` approves no publication and supplies no owner or aesthetic acceptance. Check whether a comprehension decline, factual issue, distressing movement or weak visual finish matters to the actual brief. Preserve separate creative, visual, playback, sound and owner-review records. Report observed strengths and unresolved issues together.

## Estimate contextual prediction rarity

With a separate consenting panel from the relevant audience, show only the context before the reveal and ask what comes next. Predeclare outcome categories, including a suitable alternative/unknown category, and how open answers will be coded. Count each person once. Do not add categories after seeing the outcome merely to make the revealed category look rarer.

The optional `predictionPanel` object requires `source` (`human` or `synthetic`), `independent: true`, a nonempty `context`, a `categories` map from at least two predeclared names to nonnegative integer counts, and an `observedCategory` present in that map. At least one prediction is required. Record recruitment, category definitions and the independent panel's identity privately; the helper does not audit them.

For observed-category count `k`, total predictions `N` and category count `K`, the helper uses a symmetric Dirichlet smoothing choice of `alpha = 0.5`:

```text
estimatedProbability = (k + 0.5) / (N + 0.5 * K)
surprisalBits = -log2(estimatedProbability)
```

`estimatedProbability` is the smoothed share of elicited categorical predictions, not an elicited subjective probability or the event's real-world probability. This yields finite values for unpredicted categories. Zero observations mean zero occurrences in this panel, not impossibility. Report `N`, `K`, the count, the smoothing choice, source and context with the result. The plug-in value depends on category granularity and sample size; it is a diagnostic estimate with no uncertainty interval in this helper. It is neither a directly measured feeling nor a Bayesian prior-to-posterior belief-change measure.

The prediction result never contributes a passing vote to the audience comparison. Keep synthetic model predictions separate and labeled. For an empty panel, omit it and leave expectation evidence pending. Reference-corpus counts belong in separate local diagnostics because a corpus occurrence is a different observation from a person's prediction.

## Revise without contaminating the evaluation

Use pilots to find concrete weaknesses in the setup, reveal, resolution and payoff. Log the chosen change with its observed reason. Freeze a selected pair and use fresh viewers for its confirmatory evaluation. Preserve previous results; do not remove unfavorable viewers, retune the endpoint after inspection or pool reused audiences from successive revisions.

The helper supports one pair at a time. Multiple videos per person, many candidates selected from the same audience, cross-topic claims and sequential stopping need a separately specified statistical design. Do not treat frames, shots, clicks or repeated model runs as additional independent people.

Apply [the reference boundary](private-reference-boundary.md) to all study materials. Keep private film versions, responses, prediction labels tied to references, raw text and their derived reports outside public Git, Releases and CI. Public regression tests use explicitly fictional inputs and exercise the computation; passing them supplies software evidence only.

## Statistical references

- [Newcombe (1998), Interval estimation for the difference between independent proportions](https://pubmed.ncbi.nlm.nih.gov/9595617/): independent-binomial difference intervals, including the combined Wilson method used here. Tests compare four numeric cases from method 10 in the paper's Table II.
- [NIST, confidence limits for a proportion](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm): binomial interval methods and their assumptions.
- [Shannon (1948), A Mathematical Theory of Communication](https://web.mit.edu/6.441/spring05/reading/shannon1948.pdf): contextual information measures; the smoothing choice and creative endpoint above are implementation decisions.
