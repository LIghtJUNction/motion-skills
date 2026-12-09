# Evidence and timing

## Choose the comparison rule

| Question | Alignment | What the result may claim |
| --- | --- | --- |
| How long does the same work take? | Same start condition and completed-work definition. | Completion time under the stated conditions. |
| What state exists at a given time? | Same elapsed time and observation window. | State difference at that time. |
| How much resource does a workload consume? | Same workload, measurement boundary, and unit. | Measured resource use within that boundary. |
| What does an intervention change? | Matched initial state, shared clock, explicit intervention interval. | Difference during and after the stated intervention. |

Establish correctness or task success before celebrating speed. Failed, incomplete, and timed-out runs remain visible and distinctly labeled. Do not quietly remove unsuccessful runs from a summary. If conditions are unequal, make the limitation visible rather than suggesting a controlled benchmark.

## Keep one clock

Define a presentation time `p` and evidence time `e`. Use one mapping for every lane:

`e = evidenceStart + (p - clipStart) * rate`

Before `clipStart`, show the initial explanatory state. Use `rate = 1` for real time. A faster rate shortens viewing time but does not change recorded elapsed times. Mark a jump or omitted interval on every lane together. Do not compress the slower lane or stretch the faster one separately.

Separate these events:

- Recording begins: context and labels may already be visible.
- Work begins: the common measurement start.
- Output first appears: a latency observation, not necessarily the work start.
- Work completes: the stopping criterion is satisfied.
- Result becomes readable: a presentation reveal after completion.

Keep time-to-first-output, active processing time, end-to-end latency, and whole-run rate distinct. Never infer one from another without the necessary measurements.

## Bind data rather than keyframing it

Store observations as ordered timestamp/value pairs. Counts and categorical transitions use the last observation at or before the current evidence time. A display may carry the last value while a small stale indicator explains the sampling cadence. Do not interpolate a missing observation as if it were measured.

For continuous quantities, interpolate only when the data model supports it and disclose the interpolation where it matters. Keep a source-resolution trace or discrete points available for inspection. Draw the chart, current-value label, field color, and difference annotation from the same sample selection.

Use identical axis bounds, transforms, units, clipping, and color normalization for comparable fields. Show clipping explicitly. Avoid a separately auto-scaled chart on each side. Treat motion of illustrative particles as a visual explanation of a declared model, not evidence of physical accuracy.

## Compare two treatments of the same image

Use a split, wipe or toggle when the audience needs to inspect a visible treatment difference. Decode one underlying source frame at the shared evidence time and derive both views from it. Keep crop, orientation, stabilization, resampling and displayed scale identical unless one of those is the stated treatment.

Define baseline image `A(x, y, e)`, treated image `B(x, y, e)`, and reveal mask `M(x, y, p)` with values from zero to one. Composite `C = (1 - M) * A + M * B` in the chosen common output space. The mask changes the visible treatment; it does not translate, stretch or retime either image. A soft boundary is an editorial blend, so inspect fully revealed regions when judging the treatment.

For color work, record the input interpretation, baseline processing and common output viewing conditions. Avoid a mismatched or intentionally degraded baseline. Separate an aesthetic preference from claims about recovered detail, color accuracy or performance. For moving material, inspect common landmarks on consecutive frames to catch one-frame offsets and independent stabilization drift.

Establish enough context to identify both treatments, pause where the relevant detail is visible, then hold the complete selected result. Adapt labels and holds to the viewing size. Use a stable pair or deliberate toggle for reduced motion. Keep private comparison sources, maps and previews out of public skills and Releases; reproduce the general method with separately authorized production inputs.

## Design three different comparison rhythms

**Completion:** establish the common start; let both traces evolve; hold each final state at its true completion; retain an overlapping result hold. Keep the completed lane quiet while the other continues. Use symmetric visual treatment for successful completion on all sides.

**Intervention:** establish a readable baseline; mark the active interval; continue observing after it ends. A large early difference may decay. Show the late state and the observation horizon, and label a peak as a peak.

**Resource tradeoff:** align time or completed work, then show the resource curve and useful work together. A lower memory trace alone does not establish better performance if the task is incomplete. Keep units near readouts and scope the conclusion to the observed workload.

These are reasoning patterns, not reusable storyboards. Choose shot length, orientation, number of views, annotation placement, and transition from the actual evidence and audience.

## Preserve reading and motion integrity

Fade only decorative overlays; measurements change at sample boundaries. If a final result overlay hides useful detail, use a margin label or callout instead. Keep its value stable after completion unless the measurement itself is defined to continue.

For narrow outputs, stack synchronized lanes or show one shared difference chart with context. Do not shrink labels into illegibility to preserve a desktop split. Keep both lanes at the same legibility and expose their shared clock in either arrangement.

Frame-check immediately before and after common start, input changes, sample gaps, intervention stop, completion, and final cut. Verify units and conditions at the smallest delivery size. Listen separately only if audio is part of the deliverable; a mute version must still communicate all outcomes.

## Reveal a fixed categorical comparison

Separate the reveal clock from the evidence clock. A sorted list of measurements is not automatically a time series; the order in which bars appear describes the presentation, not when observations occurred. State the metric, units, population, sort key, tie rule and treatment of missing categories before animating.

Calculate the complete final chart before its reveal. Keep category identity, zero baseline, sign and axis range fixed throughout the shot. Reveal subsets with a mask or emphasis while retaining their actual heights. If bars grow as a decorative transition, make the transition status apparent and hold the verified final values before making a numerical claim. Do not treat a bar's temporary animated height as a measurement or imply that omitted categories have zero values.

Use a reading cue only when it clarifies the active category. Keep it outside labels and endpoints; an icon or moving marker carries no measurement unless its mapping is explicitly defined. Reset or re-register it when the metric, order or chart changes.

Check the first category, a tie, a missing value, the zero crossing for signed data, and the final fully revealed state. Give the viewer time to inspect all relevant categories, labels and qualifications. Choose the reveal direction and pacing from the comparison question; do not reuse the same sweep, ornament or chart framing for unrelated datasets.
