# Stage an impossible event in a modeled world

Choose one physical expectation to break. Keep enough familiar behavior for the viewer to notice. A shadow can arrive before its owner, for example, if the ground, lighting direction and other shadows establish normal timing. Decide which evidence will still agree when the camera moves.

## Build the view that can disprove the illusion

1. Block the subject and its surroundings in world units. Name the up axis, clock in seconds, point of contact and closest camera position. Preserve the subject's proportions across views.
2. Render a neutral pose, the most deformed pose and the closest pass. Move the camera sideways. Check the far edge, hidden side, thickness and changing occlusion. Model the surfaces the move exposes. Reserve background projection for distant scenery with negligible parallax.
3. Give a flexible object stable vertices or material coordinates. Advance local bend angles along the span, then integrate the direction of each fixed-length segment. Add a phase delay toward the tip. Sample trim, particles and contact points from that same deformed surface, after the world transform.
4. Make light reveal the deformation. Follow one painted mark and one highlight over adjacent frames. The mark should remain on its patch while the highlight travels. Inspect bright edges before and after bloom. Use [reflective object staging](reflective-object-staging.md) for material and view checks.

## Make secondary motion follow the event

For crossings, measure the signed gap between a named moving point and the surface. Interpolate between the last positive sample and the first nonpositive sample. Store the time and position. Age every response from that time even when rendering shots out of order. A ripple stays at its entry point. A trail uses the earlier positions of the moving point. A droplet starts with velocity and accelerates under gravity.

The optional C++17 helper [surface-events.h](../scripts/surface-events.h) accepts any point type with vector addition, subtraction and scalar multiplication. For a Y-up scene, a two-second pass over a moving plane might use the following call.

```cpp
motion::surfaceEntries(240, 1.f / 120.f, worldPointAt,
    [] (auto p, float t) { return p.y - platformHeight(t); },
    [&] (auto p, float t) { hits.push_back({p, t}); });
```

An initial submerged state produces no impact. A sample exactly on the surface counts once until the point rises again. Two crossings between samples can escape detection. Halve the interval and compare event counts, times and locations before relying on the result. Check the whole contact patch separately for unwanted penetration. This is a sampled trigger for authored effects, not a fluid solver.

## Inspect the reveal

Compare the approach, closest pass and departure in the encoded film. Pause on either side of each contact and cut. Check that reflections change with the camera, the subject clears scenery, and the intended discovery survives at phone size. If an optical effect hides the silhouette, reduce it before adding more light.

Reopen any editable model in a clean session. Check its pose range, seam, materials and external dependencies. State whether it contains the complete film or a separate study of the subject. Keep scene-specific assets and render instructions with the production.
