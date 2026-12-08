---
name: causal-scan-trace
description: Explain a product transformation by holding a local probe in place while input and accumulated output move through a shared coordinate system. Use for scan, filter, aggregation, parsing, or inspection demonstrations where each local operation has a defensible visible result. Adapt the geometry and pacing to the actual product; do not use a scientific-looking trace as decorative proof.
---

# Causal Scan Trace

Make the relationship between an operation and its result visible at one stable point. Keep the probe and output head aligned while the surrounding domain moves. Design the scene around the supplied mechanism, not around the reference layout.

## Establish the meaning

1. Name the product-specific input, operation, and output in plain language. State what changes when the input reaches the probe.
2. Identify the evidence as measured data, a stated model, or an illustrative animation. Use an on-screen label when a viewer might mistake a model or illustration for measurement.
3. Define the domain unit, output unit, operation width, sampling rule, and timeline. If a local operation cannot explain the output, choose another motion treatment.
4. Decide which anchor helps the audience: a fixed probe with a scrolling domain, or a travelling probe over a fixed domain. Use one consistently. Prefer a fixed probe when repeated local operations are the main idea.

## Build one coupled state

Drive the input position, active overlap, output head, accumulated trace, chapter state, and captions from the same domain position. For a fixed probe, map a domain coordinate `u` to `x = anchor + scale * (u - position)`.

Compute the result from the actual operation or supplied data. Do not separately keyframe a convincing-looking output. Preserve steps, pauses, missing observations, and failures. Easing may shape a title arrival; it must not silently change a measured result or time axis.

When several outputs explain the same operation, derive them from one evaluated state. Give each channel an explicit unit, scale and display transform while retaining the shared domain position and output identity.

Read [references/implementation.md](references/implementation.md) for coordinate mapping, continuous and discrete traces, multiple derived outputs, timing, and the helper API.

## Make the cause readable

- Link the active input region and the current output with alignment, a shared accent, or one quiet connector. Keep older output less prominent.
- Let the viewer see the local operation before adding another moving element. Keep the camera still during the shortest causal explanation.
- Use a compact chapter rail only when the input genuinely changes category or operating mode. Keep the operation's identity stable across that change.
- Allocate holds to understanding and reading. A useful design starting point is a 0.5–1.0 s initial orientation and a 1–2 s result hold; adjust to the actual material rather than repeating a timing formula.
- Choose palette, typography, and orientation from the product and delivery format. A waveform, black background, equation, or horizontal layout is optional.

## Composition contract

| Input | Required meaning |
| --- | --- |
| `clock` | Shared display-to-domain mapping, including any disclosed time compression |
| `domain` and `units` | Bounds, sample order, input unit, output unit, and missing-data rule |
| `operation` | Window/state, result evaluator or recorded samples, and evidence classification |
| `focalId` and `anchor` | Stable identity and normalized position of the probe/output head |
| `entryState` | Current domain position, visible history, palette roles, and surrounding shot state |

Return the final domain position, last output value, visible history, focal identity, and anchor as `exitState`. Preserve them when the next shot opens the result into a detail view or compares it with another run. Compose with a comparison skill only when the compared clocks and units agree. Hand typography a settled result rather than animating every layer at once.

## Resources

- [Neutral reference](assets/templates/reference.svg): geometric roles and content slots, not a scene to copy unchanged.
- [Implementation notes](references/implementation.md): formulas, timing, failure modes, and module signatures.
- [Pure helpers](scripts/scan-trace.mjs): deterministic state/geometry calculation with no package imports or rendering dependency.

## Acceptance

- At any inspected frame, explain why the current output has that value.
- Confirm that input, probe and every output use the same domain position. Check each output's declared scale and transform independently when its units differ.
- Check a boundary, a discontinuity, a mode change, and the final frame.
- Keep unsupported or illustrative claims visibly distinguishable from measurements.
- Inspect at the delivery size; preserve a readable causal anchor and sufficient contrast.
- End at a deliberate state without an initial reset flash or a fabricated output tail.
