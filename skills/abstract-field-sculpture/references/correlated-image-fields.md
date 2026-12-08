# Correlated image fields

Use image displacement when a designed surface, contour or texture should stretch, shear or overflow while retaining a recognizable feature. State the visible cause, the feature viewers follow and the resulting change. Omit the effect when it hides the subject or supplies motion without a useful consequence. Author the source image for the current brief; choose its composition, material and rhythm independently of this study.

## Separate three operations

| Operation | Sampling relationship | What to inspect |
| --- | --- | --- |
| Displacement | Sample one image through a changing coordinate map. | Coherent regions, meaningful gaps and deliberate boundary behavior. |
| Spatial echo | Combine translated or transformed samples at the same time. | Intentional repetition and controlled accumulated brightness. |
| Temporal echo | Combine source states evaluated at declared earlier times. | A visible relation to the subject's past movement and a complete tail. |

Name the operation actually implemented. Repeated copies of a current frame do not supply a temporal history. Keep echo weights explicit; normalize their sum when the treatment should preserve overall exposure. Choose clamp, wrap or a designed overscan region for samples outside the source bounds.

## Correlate the displacement

Derive adjacent band offsets from a continuous seeded field or interpolated control values. Set correlation length in source pixels or normalized image units; state which. Scale displacement into output pixels explicitly when resolution changes. Independently randomized rows can obscure the intended flow; use abrupt boundaries only when the break itself carries meaning.

Protect a recognizable contour, opening or landmark through the strongest deformation. This may follow from a bounded field or a local mask; an untouched label is optional. Keep coarse displacement, repeated samples and fine texture separately adjustable so a noisy layer can be removed without rebuilding the event.

## Evaluate explicit times

```text
stateAt(seconds, seed) -> sourceState
bandOffset(y01, seconds, seed) -> { dxPx, dyPx }
sampleAt(u01, v01, seconds) -> color
echoTimes(seconds, delaysSeconds) -> sampleTimes
```

Declare the origin, axes, pixel scale and event clock. Evaluate a requested timestamp independently of browser playback order. For stateful simulations, use an explicit cache or fixed-step replay with a documented initial state. Define samples before the start and beyond the final state; do not leave history buffers uninitialized.

Use p5.js for authored scene control and WebGL for dense image sampling when that route fits the effect. Keep time, source content and displacement parameters separately editable.

## Review the actual result

Inspect repeated timestamps for reproducibility and consecutive frames for shimmer, broken correspondence and accidental seams. Check the busiest state at delivery size. Compare the effect with its weakest echo or texture removed, then watch the complete join at normal speed. Record frame review separately from playback and owner acceptance. For reduced motion, retain the corresponding stable states with gentle transitions.

The [neutral vector study](../assets/templates/correlated-bands.svg) illustrates registration and correlated bands. Its arrangement and colors are explanatory choices, not a production template or prescribed shot order.
