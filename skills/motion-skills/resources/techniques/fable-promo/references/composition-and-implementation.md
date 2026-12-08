# Composition and implementation

## Give each mechanism a job

The film owns the timeline, landmark positions and narrative. Optional child skills own only the operation assigned to them. Load the selected child's instructions and respect its evidence requirements.

| Mechanism | Useful role in this style | Required product connection |
| --- | --- | --- |
| `cinematic-point-cloud` | Carry recognizable form through stable point identities | An authored product-specific contour or surface |
| `semantic-atlas-camera` | Reveal component relationships while returning to cut landmarks | A meaningful map with stable positions |
| `causal-scan-trace` | Show an operation constructing the invariant or an output | A process trace or explicit model |
| `spatial-interface-motion` | Expose real layer relationships within a held composition | Actual interface or content hierarchy |
| `reactive-icon-field` | Connect one semantic event to nearby material response | Defined input and feedback events |
| `field-flow-overlay` | Reveal a field that forms or changes the focal structure | Defined scalar or vector data, with simulation labeled |
| `soft-type-reveals` | Resolve the message into a readable final pose | Final concise copy and sufficient sharp hold |
| `synchronized-comparison` | Compare different material outcomes on a common clock | Paired observations or a declared simulation |
| `cursor-led-ui-demo` | Prove one action inside the registered visual system | Real capture or explicitly illustrative UI model |

This table is a mapping, not a suggested shot order. A film can use one, several, or custom mechanisms. Do not insert effects to demonstrate every package in the catalog.

## Optional helper

Import `scripts/match-cut.mjs` as a plain JavaScript module. It has no dependencies and does not render a scene.

`shotAt(time, shots)` accepts a finite time in seconds and a nonempty, contiguous, caller-authored array of `{id, start, end, ...}` objects. IDs are unique and intervals are positive. It returns `{shot, index, localTime, progress}` for `start <= time < end`, or `null` outside the sequence. Cuts belong to the incoming shot. Clamp intentionally in the calling renderer if a final held frame is needed beyond the edit.

`registerLandmarks(source, target)` accepts equal arrays of at least two corresponding `[x, y]` points in consistent units. It returns `{matrix, scale, rotation, rms}` for a least-squares translation, uniform scale and rotation. `matrix` follows Canvas2D's `[a, b, c, d, e, f]` order. `rotation` is in radians and `rms` uses the input coordinate units. Degenerate or nonfinite inputs are rejected.

`transformPoint(point, matrix)` applies the returned affine transform to a point. Keep landmark order stable. A low residual measures geometric correspondence only; it does not certify that the two shots communicate the same idea.

Author actual schedules and landmarks in the product's source, not in the reusable package. The module contains no default shot lengths, colors, geometry, copy or soundtrack. It remains usable with Canvas, browser compositing, 3D renders or an offline editor.

## Export contract

Use the existing scene export interface when helpful: `render(ctx, seconds, width, height)`. Keep normalized landmark definitions separate from output pixels and share one clock across all child mechanisms. Render deterministically from time where practical so cut-frame inspection matches the exported film.

Use H.264 with an 8-bit 4:2:0 pixel format and AAC when producing a broadly playable MP4. Derive export frame rate, duration and aspect ratio from the task. Store generated media in ignored outputs or an authorized media destination; keep only editable code, vectors and documentation in Git.
