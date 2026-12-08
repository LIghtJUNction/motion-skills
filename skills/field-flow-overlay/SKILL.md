---
name: field-flow-overlay
description: Reveal an otherwise invisible product state using meaningful scalar fields, calibrated response surfaces, or directional traces over a stable spatial domain. Use for continuous transport, distribution, simulation, or spatial state demonstrations with a stated model or measured field. Select each visual channel only when it carries real information; adapt the geometry, intervention, camera, and rhythm to the product instead of adding generic fluid or heat effects.
---

# Field Flow Overlay

Separate three things the viewer needs to understand: where the system is, what state it is in, and how something moves through it. Assign each a different visual channel and derive them from one declared clock.

## Define the representation

1. Name the product phenomenon, its spatial domain, and the question the scene answers. If the information is a discrete graph or UI workflow, prefer a graph or interface demonstration unless a field is justified.
2. Define the scalar `s(x, y, t)` and its units. Use it for a restrained color field, contours, or calibrated surface displacement when the quantity supports that encoding. State whether it is measured, computed, or illustrative.
3. Define the vector `v(x, y, t)` and its units. Use it for movement, short trails, or sparse arrows. Do not invent a velocity field merely to make a static metric look active.
4. Define solid boundaries, inputs, outputs, and any intervention. Make changes to those boundaries legible before showing the resulting motion.
5. Select the minimum useful layers. Omit either scalar color or tracers when it adds no information.

## Couple meaning to motion

Render boundary geometry quietly but clearly. Place the state field inside its valid domain. Draw directional traces with stable identities above it and place labels outside the busiest regions.

Use the same model time for the geometry, field, particles, graph, and numerical readouts. Fix the scalar range across the entire comparison or explain a range change visibly. Keep the color legend, sign convention, and units present when needed to interpret the claim. A warm/cool palette is one option, not a required look.

Read [references/implementation.md](references/implementation.md) for deterministic stepping, field semantics, coordinate rules, and helper signatures.

For a supplied field expressed through a changing surface, read [surface response](references/surface-response.md). Preserve driver timing, field-derived geometry, stable reference coordinates, and explicit camera ownership.

## Direct attention

- Establish the domain before activating a local change. Preserve motion briefly after the intervention ends if the residual behavior matters.
- Tie a highlight to the actual intervention or result; let older trails fade quietly.
- Keep boundary motion, particle direction, and scalar change distinguishable. Motion blur must not hide the causal boundary.
- Keep evidence readable at delivery size. A design starting point is 0.4–1.5 s of visible trail history and 1–2 s for a stable result; adapt both to the phenomenon's speed and information density.
- Keep scientific claims proportional to their basis. Label an illustrative or simplified model in the delivered shot and avoid measured-looking precision it does not support.

## Composition contract

| Input | Required meaning |
| --- | --- |
| `clock` | One display-to-model-time map, model step, and any disclosed compression |
| `domain` | Bounds, coordinates, unit scale, solids, sources, sinks, and clipping mask |
| `scalar` | Data/function, unit, valid range, missing-data policy, and fixed normalization |
| `vector` | Data/function, distance/time unit, integration method, and particle seed |
| `evidence` | Measured, simulated, or illustrative classification with the claim it supports |
| `entryState` | Boundary state, field time, particle identities, focal identity, and palette roles |

Return the final model time, boundary state, scalar range, particle state/cache reference, and focal anchor as `exitState`. Keep those identities if the next shot turns a field region into a detail view. When composing with synchronized comparison, share time, geometry scale, scalar range, and legend semantics. A camera move belongs outside the interval in which the audience must compare values.

## Resources

- [Neutral field reference](assets/templates/reference.svg): independent geometry and placeholder slots; create a product-specific composition.
- [Implementation notes](references/implementation.md): integration, masking, labeling, paired color/height encodings, and performance decisions.
- [Surface response](references/surface-response.md): calibrated geometry, driver timing and material correspondence; includes an original neutral surface study.
- [Pure helpers](scripts/field-flow.mjs): seeded tracers, scalar normalization, midpoint stepping, and deterministic caches without package imports.

## Acceptance

- Explain the meaning, units, and evidence behind every displayed channel: color, geometry, direction, and any driver marker.
- Confirm that a tracked particle follows the supplied vector field and respects the domain policy.
- Verify that a scalar value maps to the same color at every time and in every compared scene.
- Inspect the instant before, during, and after an intervention and the final state.
- Distinguish the visualization from validation of the underlying model.
- Check trails, labels, and boundaries at delivery size; reduce layers before adding glow or blur.
