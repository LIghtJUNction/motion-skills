# Registered inspection windows

Use a local window to inspect another representation of a mapped entity while retaining the surroundings that locate it. The window controls visibility; it does not establish the accuracy of its content. Choose this treatment only when the relationship between detail and context answers the viewer's question.

## Establish correspondence

Supply persistent entity IDs, both representations, valid data bounds, their correspondence transform and the evidence classification. Declare a registration error budget in output pixels and check relevant landmarks. If correspondence is unavailable, use a separate detail panel with an explicit locator. An illustrative overlay must not imply measured geometry, resolution or confidence.

Map both representations into the same world coordinates before applying the shared camera and viewport. Incompatible perspectives need an appropriate correspondence model; screen translation alone cannot correct them. The alternate representation stays registered to the world while the window moves across it.

## Separate window, focus and annotation

Declare the window's coordinate mode:

- **World anchored:** center and extent use map units. In the planar camera convention, `radiusPx = radiusWorld * camera.scale`; use the actual projection for a perspective scene.
- **Viewport anchored:** extent uses output pixels. Derive its center from a projected target or an explicit inspection path. Its world-space coverage changes during zoom.

Store `lensCenter` separately from `focusId`. Moving the window does not necessarily change the selected entity. The atlas owns the global camera, the window owns visibility, and selection owns semantic focus. An inspector consumes that focus and its projected anchor; moving the inspector to avoid a collision must not silently select another entity.

Reuse [layered-mask-reveal](../../layered-mask-reveal/REFERENCE.md) for coverage, alpha and edge composition, and [subject-registered-overlays](../../subject-registered-overlays/REFERENCE.md) for feature anchors, leaders and occlusion handling. Keep the camera convention and handoff fields from [camera and handoff](camera.md).

## Stage and verify

Establish sufficient context, expose the relevant region, then protect a readable inspection interval. Derive the route, window shape and extent from the product relationship. Keep one authoritative label per entity. A cell-pattern edge needs stable coordinates; decorative noise must not compete with the evidence.

Check landmark registration before travel, during movement, at selection and at exit. Inspect edge clipping, label association and the smallest required detail at delivery size. Return window mode and extent, representation transforms, focus, inspector state and camera ownership. A moving exit carries motion state; a settled exit requires an actual hold. Reduced motion can use stationary windows and direct selection changes while retaining the same evidence order.
