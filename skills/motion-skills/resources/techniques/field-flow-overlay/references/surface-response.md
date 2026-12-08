# Show a spatial response through surface geometry

## Choose the representation

Use this extension when surface displacement, curvature, or another explicitly mapped geometric quantity helps explain a product's spatial state. Supply observations, a stated model, or an explicitly illustrative field. Label the evidence class in the delivered scene whenever the viewer could mistake an illustration for measured behavior.

Keep the calibrated domain and shared clock. Add geometry only when it answers a distinct question. Prefer a flat field or chart when perspective hides the relevant values. Choose a point-form treatment when the communication goal is correspondence between shapes rather than a field response.

## Specify inputs and units

Provide a reference surface, stable vertex or sample IDs, valid domain, boundary conditions, field samples, timestamps, and missing-data policy. If a visible driver is meaningful, supply its identity, trajectory, intervention interval, and evidence. An attractive moving marker is insufficient evidence of a causal relationship.

Declare domain distance units and scalar units separately. Store surface coordinates in a documented world basis, with handedness and up axis stated. Parameter coordinates such as `u,v` are dimensionless unless defined otherwise. Convert world positions to screen pixels through one camera; keep screen-space captions outside that transform.

For a scalar displacement field on a fixed reference surface, a useful encoding is:

```text
r(u,v,tau) = r0(u,v) + gain * (s(u,v,tau) - referenceValue) * n0(u,v)
```

Here `n0` is the reference unit normal. Use a fixed `gain` in world-distance units per scalar unit. When `s` already measures distance, use a dimensionless gain and disclose any visual exaggeration. This encoding does not solve material behavior. Check its range against local curvature and neighboring samples. For folding, separation, changing topology, or large deformation, use supplied time-dependent geometry or a suitable model; do not force those states into a normal-offset formula.

## Preserve the response timeline

Schedule shots in presentation seconds and define the map from presentation time to model time `tau`. Sample the driver, surface, dependent readouts, and transport field at that same `tau`. A shared clock preserves their actual relationship; it does not require their maxima or onsets to coincide.

Keep observed or modeled delay, persistence, overshoot, and recovery. Do not shift a response peak toward a moving driver simply to make the connection look obvious. If the driver stops while the response continues, retain the residual behavior or choose an explicit later settled state. Mark gaps across every dependent layer instead of smoothing over missing evidence.

Evaluate or cache state independently of export frame rate. Bound interpolation to intervals where it is defensible. Preserve discrete interventions and discontinuities. Repeated seeks must reproduce geometry and values. The bundled helper remains two-dimensional; supply the surface renderer and geometry cache separately.

## Separate geometry, material, and transport

Render stable boundary landmarks so a viewer can tell surface response from object rotation or camera movement. Keep the driver more legible than decorative detail, and protect the response silhouette from dense traces.

Use geometric displacement for its declared quantity. Use color or contours for another value only when their scale and units are clear. A specular highlight describes lighting; it must not silently become a magnitude legend. Derive normals from the displayed geometry, and keep exposure sufficiently stable to inspect the response.

Attach texture coordinates to the declared surface representation. Advect visible material marks only when a supplied surface velocity or material correspondence supports that motion. State whether marks track material or remain fixed spatial probes. A scrolling texture does not establish transport. Render purely decorative shading subordinate to evidence and avoid giving it measurement-like readouts.

## Direct attention and hand off state

Let one owner control the camera. Hold it while comparing an onset, lag, or local response. If moving into a detail view, carry the same focal ID, world anchor, model time mapping, and geometry state through the move. Resolve near-surface clipping, self-occlusion, and hidden driver positions deliberately; a labeled inset can be clearer than a forced transparent surface.

Choose the product's actual geometry, intervention, viewpoints, and argument before choosing materials. Compare materially different explanations and reject cosmetic substitutions. Neither an orbit, a centered object, a wave, nor a dramatic close-up is compulsory. The [neutral surface study](../assets/templates/surface-response.svg) explains driver, reference, and response roles; rebuild its arrangement for each production. In the study, the upper marker is the driver, the dashed mesh is the reference, and the solid mesh shows response.

As adjustable starting points, allow 0.5–1.2 s to orient to a local change and 1.0–2.5 s to inspect its relevant result. Select observation duration from the phenomenon rather than these presentation ranges. Preserve genuine motion at the ending when the phenomenon has no settled state; identify that state before handing off.

Yield model time, surface/cache state, driver state, field normalization, focal ID, camera state, and pending response behavior. For reduced motion, show selected settled or explicitly sampled states with stable registration and calibrated values; omit travel and decorative material motion.

## Check the result

Inspect consecutive frames around intervention onset, a delayed response, maximum deformation, camera handoff, and the chosen ending. Verify sampled geometry against the input values, test the sign and fixed gain, preserve landmark identities, and check missing-data handling. Compare an exact cached state when assessing numerical values. Review at delivery size with shading temporarily simplified: the relationship should remain readable. Rework any scene whose meaning depends only on a name, palette, or spectacular material treatment.
