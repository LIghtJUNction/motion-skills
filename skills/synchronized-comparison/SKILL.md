---
name: synchronized-comparison
description: Build evidence-led comparisons and parameter-linked scientific panels with one shared input, matched scales, coupled formulas and geometry, and readable focus changes. Use for measured benchmarks, controlled simulations, mathematical transformations, categorical comparisons, and before/after demonstrations. Choose the structure from the actual question; never invent results or reuse a fixed grid or race layout for every product.
---

# Synchronized Comparison

Make the evidence produce the motion. Let the viewer inspect what differs, when it differs, and whether the difference persists.

## Establish the claim

1. Write one question that the supplied data can answer. Record the workload or scenario, environment, unit, common start, stopping rule, and data origin.
2. Label each sequence **measured**, **simulated**, or **illustrative**. A simulation shows the model's behavior; an invented trace demonstrates a mechanism. Neither establishes measured product performance.
3. Choose a comparison that fits the question: equal time for evolving states, equal completed work for speed, matched input for resource use, or before/during/after for an intervention. State any unmatched conditions.
4. For fixed categorical data, record category identity, population, metric, sort/tie rules and missing values. The presentation reveal is not an evidence clock.
5. Choose the visual form from the evidence. Paired traces, aligned recordings, a shared field, and a difference plot answer different questions. Do not default to two terminal panes or a winner card.

Read [references/evidence-and-timing.md](references/evidence-and-timing.md) before binding data or editing time.

## Build the sequence

1. Establish equal legibility, stable lane identity, shared units, and one visual normalization. Keep each participant's color or position consistent.
2. For evolving evidence, map every lane from one presentation clock to one evidence clock. Preserve the original sample times. Apply any speed change equally and label it. Keep discontinuities in counts and discrete states.
3. Bind diagrams, traces, readouts, and outcomes to the same evidence state. Animate decoration separately; never ease a measurement toward a more attractive value.
4. For a finish-time comparison, hold a completed lane's verified final state while unfinished lanes continue on the same clock. Dim secondary content and reveal its result without hiding the evidence or implying all lanes stopped.
5. For an intervention, mark its active interval and retain the later observation. Show a representative endpoint as well as any peak difference; do not present a transient peak as a lasting benefit.
6. Hold the comparison long enough to read its units and qualification. Cut or reframe only after the relevant result becomes legible. Let product content decide whether the next shot is an explanation, workflow, or action.

For a fixed categorical chart, compute the complete final layout before revealing it. Keep the zero baseline, category positions, signs and scales fixed; mask or emphasize verified values instead of treating temporary animated heights as observations. Read the categorical reveal rules in [evidence-and-timing.md](references/evidence-and-timing.md).

For image or video before/after demonstrations, use the [registered treatment comparison](references/evidence-and-timing.md#compare-two-treatments-of-the-same-image). Share source time, crop and framing while the reveal mask changes. Scope the conclusion to the treatment actually shown.

## Compare responses to one parameter

Use [parameter-linked panels](references/parameter-linked-panels.md) when several mathematical or simulated responses share one input. Declare each response law, coordinate convention and invariant. Compute one input and one result per panel per frame, then derive its formula readouts, geometry and annotations from that result.

Keep camera orientation and world scale matched across comparable cells. Retain stable panel identities and use opacity to direct attention while every cell continues to evaluate. Choose geometry, grid density, layout and reading time for the subject and final viewing size. Check matrix-to-basis correspondence and the declared pivot before polishing linework. A reduced-motion version uses shared scrubbing or labeled sampled states.

For a spring-response comparison, declare whether damping, frequency or initial conditions are being varied. Hold the other conditions and observation interval equal when attributing a difference to one parameter. The [time-sampled spring method](../elastic-character-performance/references/closed-form-motion.md) can supply a declared analytical model. Compare the resulting position, velocity and settling behavior; damping labels alone do not guarantee a bounce count, and a plotted model is not a physical measurement.

## Motion and composition

- Keep the evidence viewport stable during the interval being compared. Reserve camera movement for establishing context or the later handoff.
- Use tabular digits and fixed unit positions to prevent counter jitter. Distinguish instantaneous, rolling, and whole-run metrics visibly.
- Treat **0.18–0.40 s** result reveals and **1.5–3 s** result holds as tunable starting ranges, not captured timings or mandatory pacing. Extend holds for dense qualifications.
- Keep sound optional. A completion cue may mark a verified event; avoid per-sample sound that changes perceived speed.
- Use [the neutral reference](assets/templates/reference.svg) to inspect equal area, shared alignment, and readable labels. Redesign its layout, palette, content, and duration for the product.

## Composition handoff

Pass a small shot contract to the orchestrator:

| Field | Required meaning |
| --- | --- |
| `clock` | Presentation seconds, evidence seconds, shared mapping, and any speed annotation. |
| `units` | Metric units, sampling cadence, axis ranges, and scale/field normalization. |
| `focalObject` | The exact observable outcome or intervention being explained. |
| `entry` / `exit` | Verified state and screen anchor at each cut; preserve lane identity. |
| `readingHold` | Interval for reading the result, units, and qualification. |
| `evidence` | Measured/simulated/illustrative, provenance pointer, conditions, and limits. |

Combine a workflow demonstration before this shot when the input needs explanation. Use typography afterward only for a supported conclusion. Give this skill ownership of the evidence clock; another skill may not retime one lane independently.

## Helpers and acceptance

Use the dependency-free helpers in [scripts/comparison.mjs](scripts/comparison.mjs), documented in [references/helper-api.md](references/helper-api.md). They map one clock, sample discrete observations, and animate completion decoration; they do not manufacture measurements.

Use [scripts/parameter-grid.mjs](scripts/parameter-grid.mjs) for periodic authored models and independent focus opacity. It evaluates every panel from the same immutable input; response laws and mathematical correctness belong to the scene. The [neutral panel study](assets/templates/parameter-grid.svg) illustrates shared input and matched views without prescribing a scene.

Verify the first shared state, each intervention boundary, every completion frame, and the final hold. Reject unmatched time maps, clipped units, unsupported ratios, hidden failures, unexplained baseline changes, and decorative numbers that diverge from the data. Export a mute-readable sequence with its evidence labels intact.
