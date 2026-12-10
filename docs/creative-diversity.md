# Creative diversity regression

This regression detects structural reuse across three neutral motion studies and supplies a separate visual review gate. It complements [deterministic rendering and geometry checks](../tools/check-motion.mjs). The fixed studies exercise the detector; a new film still needs its own brief, complete playback and a recorded judgment of what it communicates.

For audience expectations and surprisingness, use the director's [surprise-design method](../skills/motion-skills/references/surprise-design.md) and [first-view study protocol](../skills/motion-skills/references/surprise-study.md). Its dependency-free evaluator reports human-response rates, uncertainty and missing outcomes separately from the structural detector below. A successful detector regression supplies software evidence; audience response remains pending until observed.

## What is evaluated

The fixed positive controls use three original geometric briefs. They describe relationships between forms, their movement and their readable resting states.

| Study | Relationship to examine | Evidence constraint |
| --- | --- | --- |
| Shape assembly | Follow stable elements as a dispersed form becomes an organized composition. | Authored geometry; no product behavior or measurement is implied. |
| Contour flow | Follow continuity and changes of density through a flowing line field. | Designed line motion; no physical field measurement is implied. |
| Layered focus | Use depth, separation and framing to establish a readable focal layer. | A geometric depth study; no application interface is represented. |

The [briefs](../tests/creativity/briefs), [candidate sources](../tests/creativity/candidates) and [renderer](../tests/creativity/renderer.mjs) are separate files. The candidates are fixed detector fixtures. Recompose imagery, timing and relationships for a new commission. The README's [style gallery](../README.md#style-previews) provides separate editable SVG composition studies.

Evaluate all three pairs: assembly–flow, assembly–layers and flow–layers. Every pair must satisfy the applicable gate. An average across the three pairs could hide two studies that share the same construction.

## Run the checks

Install the repository's existing Node dependency with `npm ci`, then run:

```bash
# Retain the existing deterministic rendering and geometry checks.
npm run check:motion

# Check that deliberate reuse and cosmetic changes are rejected.
npm run test:creativity

# Evaluate the three fixed candidates and write review evidence.
npm run check:creativity

# Evaluate a newly authored set using the same candidate contract.
node tools/check-creativity.mjs \
  --candidates /absolute/path/to/candidates \
  --output dist/creativity

# Apply a completed visual review to those exact candidates.
node tools/check-creativity.mjs \
  --candidates /absolute/path/to/candidates \
  --output dist/creativity \
  --review /absolute/path/to/review.json
```

Use [review-template.json](../tests/creativity/review-template.json) to record the visual review. Copy the reported `candidateDigest` and `rendererDigest` into the review only after opening the corresponding evidence. The candidate digest binds the candidate JSON, repository's neutral briefs, renderer, detection policy and current skill files. A change to any of those covered inputs invalidates the old review. External private briefs are outside this digest: retain their exact versions and hashes with the review evidence, and require a fresh review when they change. The separate renderer digest identifies that component. Empty scores and missing reviewer information remain incomplete; they are never converted to a pass.

The automatic result and human review status are separate. A run without `--review` can pass its structural checks while retaining a pending human review. Use both gates when assessing a set under this geometric regression protocol. For films outside the harness, compare actual playback along the dimensions the brief depends on, such as graphic language, character performance, pacing, type or sound.

Generated evidence includes a standalone HTML viewer with synchronized playback, timeline scrubbing and a neutral-view switch, a vector contact sheet, and a machine-readable pair comparison. Inspect playback for temporal judgments and use the contact sheet for settled compositions. Generated evidence stays under the output directory.

## Automatic comparison

The renderer produces the visible candidate and a neutral diagnostic view from the same scene data. The diagnostic view removes text and substitutes common colors and stroke styling. Product names, text wording, font choices and color changes therefore do not contribute creative difference points.

The automatic scope is the supplied declarative scene candidates rendered by this harness. It does not decode an arbitrary finished MP4 or infer the semantics of an unrelated renderer. Text-dependent storytelling still needs visual review because the neutral view deliberately suppresses glyphs.

### Candidate contract

Put exactly three JSON files in the candidate directory, with distinct `product` values `shape-assembly`, `contour-flow` and `layered-focus`. The existing `product` field is retained as the stable study identifier for schema compatibility. The renderer validates the entire set before comparison. Candidate sources remain editable; no screenshot or free-text score is accepted as a substitute for geometry.

| Field | Meaning |
| --- | --- |
| `schemaVersion`, `product`, `title`, `duration` | Version 1, study identifier, display title and positive duration in seconds. |
| `palette`, `fontFamily` | Normal-view appearance; excluded from structural distance. Palette has opaque hex `background`, `foreground` and `accent`. |
| `shots` | Ordered nonempty list with unique `id`, exact adjacent `start`/`end` seconds, `purpose`, camera and elements. |
| `shot.beat` | One of `question`, `obstacle`, `action`, `mechanism`, `proof`, `resolution`, `invitation`; annotation for review. |
| `shot.camera.from`, `shot.camera.to` | Observation center `x`/`y`, positive `zoom`, `rotation` in radians; linearly interpolated and applied to the actual drawing. |
| `shot.elements` | Unique IDs per shot; `rect`, `ellipse`, `line`, `polyline` or `text`, with normalized geometry. |
| `element.keyframes` | Optional ordered partial states at local progress `at`, starting at 0 and ending at 1. Animate `x`, `y`, `scale`, `opacity` by linear interpolation. |

The canvas uses a normalized 1 × 1 space. Rectangle and ellipse `x`/`y` identify their bounding box origin, with `w`/`h` as size. A line ends at `(x + w, y + h)`; polyline points are relative to `(x, y)`. Text uses a baseline position. `fill`, `ink` and `lineWidth` describe geometry appearance; neutral rendering fixes stroke width, removes text and substitutes white geometry on black. `sampleScene` supplies the same resolved states to Canvas and SVG.

| Dimension | Automatic evidence | Visual reviewer checks |
| --- | --- | --- |
| Narrative | The declared ordered sequence of shot functions. | Whether visible actions establish a different product argument and causal mechanism. |
| Composition | Where rendered geometry occupies the frame and how that distribution changes. | Whether focus, scale, grouping and negative space help the viewer understand this product. |
| Visual language | The rendered geometry's structural features. | Whether shapes and relationships carry product meaning beyond decorative changes. |
| Camera | Numeric camera trajectories actually applied by the renderer. | Whether framing and movement reveal relevant information at the useful moment. |
| Rhythm | Relative shot timing and the motion visible over the normalized timeline. | Whether action, reading holds, pauses and emphasis suit the explanation. |

Declared narrative beats are annotations, not an interpretation of the finished film. Their distance is reported for review and does not count toward automatic acceptance. A reviewer checks that the annotations match the visible events. Even a relabeled narrative combined with decorative particles must clear three measured dimensions to pass the structural gate.

Temporal comparisons use relative time so that uniformly slowing or accelerating the same sequence does not create a new rhythm. Sequence comparison is accompanied by a reuse check so that reordering familiar material or replacing only the opening cannot hide a substantially reused body.

Distances and thresholds are engineering checks for this fixture set. They are not originality probabilities, aesthetic scores or population estimates. Keep thresholds in the implementation, report the actual per-pair results, and change a threshold only with an explicit failure case and corresponding regression.

### Reproducible measurement policy

The [metric implementation](../tools/creative-metrics.mjs) samples 72 evenly spaced relative times at 160 × 90 pixels. The same candidates feed both normal rendering and neutral rendering. Repeated timestamps and arbitrary frame order produce the same geometry. The low diagnostic resolution measures broad structures; fine detail, brief flashes, text and sound require review of the complete output.

| Dimension | Distance computation | Material-difference threshold |
| --- | --- | --- |
| Narrative | Normalized edit distance between ordered editorial beats, collapsing adjacent repetitions. | 0.30, reported only; never an automatic passing vote. |
| Composition | Frame-averaged distance between 8 × 4 occupancy distributions, with foreground-area difference. | 0.22 |
| Visual language | Frame-averaged component-size and aspect distributions, component count, largest component, edge density and orientation. | 0.16 |
| Camera | Applied observation-center, log zoom and wrapped rotation differences over relative time. | 0.12 |
| Rhythm | Distance between 12-bin motion-change and cut-position distributions; weights 0.65 and 0.35. | 0.25 |

Every pair must clear **three of the four measured dimensions**, including composition or visual language. Each shot is also compared with every shot in the other candidate at five relative positions. If matching structures cover at least 65% of both timelines at distance below 0.10, the pair fails regardless of order. Weighting by duration prevents a brief new opening from concealing a reused body.

Input validity is checked separately from diversity. Shot boundaries must be exactly contiguous from zero to the declared duration. Both neutral geometry and the normal-color non-text rendering must remain visible in at least 70% of sampled frames, with at least 0.4% foreground coverage. In the normal rendering, a pixel needs a maximum channel difference of 24/255 from the background to count toward this coarse visibility check. This rejects black-on-black and near-invisible candidates without rewarding a palette change. It is not a typography contrast certification.

Read the generated per-pair report for the current candidates' distances and outcomes. A shared camera treatment can be intentional; it contributes no artificial difference. The declared narrative annotations supply context and never replace measured evidence.

## Visual review procedure

Watch each complete candidate at normal speed and intended display size. Inspect the diagnostic view alongside the designed view, then compare the three pairs. A contact sheet can support a judgment about composition; camera and rhythm require watching motion or scrubbing the actual timeline.

Before scoring differences, apply these brief gates independently to every film. The existing `products` and `productSpecific` JSON keys remain for compatibility; the neutral fixtures use them for study identity and fit to the geometric brief. Real commissions must still establish fit to the actual product.

| Gate | Pass condition | Fail examples |
| --- | --- | --- |
| `accurate` | The visible mechanism agrees with the brief, and illustrative or simulated material is identified. | Invented performance numbers, fabricated telemetry, or a picture presented as proof of an unverified feature. |
| `readable` | The viewer can follow the focal object, read essential information and understand action outcomes. | A blank or nearly empty film; flash frames; unresolved overlaps; excessive jitter; a result shown too briefly to understand. |
| `productSpecific` | Key actions and relationships serve the supplied brief; for a commission, they depend on its actual product mechanism. | A name swap preserves the argument; random particles supply the main difference; unrelated cards replace the requested relationship. |

Each gate must be `true`, with a written explanation in `notes`. A failed gate rejects the set even when structural distances are large. Variety produced by random noise is not a useful communication result.

### Five dimensions, scored from 0 to 4

Scores describe meaningful differences within a pair. A shared technique can be well executed and still receive a low difference score. Do not award points for a different logo, headline, palette or typeface.

| Score | Narrative | Composition | Visual language | Camera | Rhythm |
| --- | --- | --- | --- | --- | --- |
| **0** | The same argument and event sequence survives a product-name swap. | The same hierarchy, locations and scene layouts recur. | The same graphic relationships and transformations recur. | The same framing and movement recur. | The same cut, action and hold pattern recurs, including uniform speed changes. |
| **1** | Wording or a local beat changes; the central argument remains interchangeable. | A few objects move or resize within the same layout. | Decorative geometry or surface treatment changes without a new relationship. | A small pan, crop or zoom changes without altering what is revealed. | An isolated pause, cut or speed change leaves the dominant pattern intact. |
| **2** | Some actions and their order change, while the larger explanation retains a shared scaffold. | Several shots reorganize focus or grouping, while major layouts remain similar. | A distinct device appears, but substantial shared graphic logic remains. | Some framing decisions reveal different details, alongside repeated moves. | Different sections develop a useful cadence, alongside substantial shared timing. |
| **3** | The product mechanism determines a distinct argument, causal sequence and outcome. | Major shots use a different spatial organization that explains the product. | Shapes, connections and transformations form a coherent, product-relevant vocabulary. | Purposeful framing and movement establish a materially different viewing path. | Actions, reading holds and pauses form a distinct cadence that serves comprehension. |
| **4** | The film develops an independent point of view whose key events depend on this product. | The spatial system remains distinctive and legible through both transitions and settled states. | The visual vocabulary explains the mechanism consistently across the whole film. | The viewing path builds understanding across shots with clear orientation and continuity. | The full sequence controls emphasis, anticipation and recovery with a distinctive, readable progression. |

For each dimension, record at least one timestamp from **both** films and explain the visible difference. Timestamps are seconds within the corresponding candidate. Name the relevant objects or actions in the reason; statements such as “looks different” or “score 4” do not supply evidence. Cite matching moments even when assigning a low score.

### Pair acceptance

A reviewed pair passes when:

- Its five scores are integers from 0 to 4.
- Its narrative score is at least **3**.
- At least **two other dimensions** score at least **3**.
- Its total is at least **15 out of 20**.
- Every dimension has timestamped evidence and a substantive reason.

This rule permits deliberate continuity in one dimension. For example, two films can both keep the camera static and earn `camera: 0`, while strong differences in narrative, composition, visual language and rhythm reach the total. Explain that shared decision in the camera evidence; do not inflate its score to make the set pass.

All three pairs and each study's brief gates must pass. Keep the individual scores visible. Do not replace them with an aggregate collection score.

## Required regression cases

These transformations exercise the failure modes that the detector is intended to catch. Keep the unmodified, independently composed set as a positive control.

| Transformation | Required result | Failure being guarded against |
| --- | --- | --- |
| Copy one candidate under another product name | Reject the copied pair. | Names substituted for product-specific direction. |
| Change only palette, typeface, text or labels | Reject the reused structure. | Cosmetic variation counted as innovation. |
| Uniformly rescale the complete timeline | Reject the reused rhythm and construction. | Playback speed counted as a new editorial decision. |
| Reorder the same shots | Report the changed order and reject substantial reuse. | A permutation hiding the same material. |
| Replace only the opening or ending | Reject a substantially reused body. | One distinct shot masking a copied film. |
| Add small decorative shapes or jitter | Keep the reused pair rejected. | Incidental noise dominating the metric. |
| Combine decorative particles with a rewritten narrative label sequence | Reject when fewer than three measured dimensions change. | Unverified story labels supplying a missing passing vote. |
| Make one film distinct and leave the other two identical | Reject the repeated pair. | Collection averaging concealing pairwise reuse. |
| Omit a product, duplicate its identity or provide malformed timing | Reject the input. | Missing evidence or invalid data becoming a passing distance. |
| Hide all geometry with transparency or near-background colors | Reject the input. | An informative neutral diagram masking an invisible ordinary film. |
| Reuse a visual review after its evaluated source changes | Reject the stale review. | A previous judgment approving a different candidate or renderer. |

An implemented check should have a corresponding regression when its behavior is claimed in release documentation. If a transformation exposes a gap, fix the check or narrow the stated coverage. Do not report a passing detector self-test as evidence that an unseen film was inspected.

## Use this for a skill change

Fixed neutral fixtures protect the comparison code against regressions. Testing the director's current behavior requires new outputs. When a change could affect creative choices, supply relevant briefs without supplying baseline storyboards as answers. Create a fresh set of candidate sources, retain its generation context and identify the skill revision used. Keep commissioned product material outside the public fixture set; the compatibility identifiers can label comparison slots while the private briefs record the real subjects.

Run the structural comparison on that new set, inspect the generated evidence and complete a new visual review. Keep the report, candidate sources, reviewer record and skill revision together in the change's acceptance evidence. Rendered media belongs in build artifacts or an authorized release destination; keep binary videos and screenshots out of Git history.

The evaluation digest records the skill files present during the check. A generation trace records how the candidate was created. Preserve both when evaluating a skill change; a fresh digest alone does not document fresh authorship.

Passing this protocol establishes acceptance for the three reviewed candidates under the documented criteria. The neutral fixture suite alone establishes no claim about a newly directed product film. Broader generalization needs additional briefs and independent reviewers. The detector does not replace a final viewing of exported media, audio review, factual verification or the existing deterministic rendering checks.

## Reviewer self-check

| Question | Evidence needed before acceptance |
| --- | --- |
| Does the change address a meaningful reuse failure? | The product question, the repeated construction being prevented and a relevant failing control. |
| Can another reviewer reproduce the judgment? | Exact candidate and renderer identity, commands, full evidence, timestamps and reasons. |
| Do measured results support the stated effect? | Per-pair distances and outcomes for the positive control and the claimed negative controls. |
| Is evaluation complete for the stated scope? | All three candidates, all three pairs, five dimensions and completed brief gates. |
| Could a superficial transformation satisfy the method? | Cosmetic, timing, label and reuse controls; an explicit account of remaining limitations. |

## 中文使用要点

先运行 `npm run test:creativity` 验证检测器，再用 `npm run check:creativity` 检查三份中性几何候选。自动检查通过后，仍需完整观看运动，按五个维度给三对候选分别评分，并用 `--review` 提交与当前源码绑定的评审。只改颜色、字体、名称、文案或整体速度均不计作创意差异。固定研究用于检测器回归；验收实际视频时，需要它自己的需求、重新创作的候选和对应评审。`product`、`products`、`productSpecific` 字段为兼容既有格式保留，在中性研究中分别表示研究标识、研究集合与是否符合研究需求。
