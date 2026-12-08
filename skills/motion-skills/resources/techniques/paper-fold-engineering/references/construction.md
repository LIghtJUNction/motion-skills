# Construction and timing

## Input contract

Accept `fold-plan` as a face-and-crease drawing with an intended final form, or `hinged-mesh` as equivalent authored geometry. The plan may be created during production; inspect it before declaring the asset available.

Record the length unit, face IDs, each face's local vertices, hinge endpoints, mountain/valley convention, attachment type and final angles. Use seconds for time and radians internally for angles. Choose one world scale; a unit may represent one paper width when the scene is explicitly illustrative.

A connected sheet requires compatible shared edges. A scene assembled from separate cut pieces requires an assembly graph. Do not impose a single-sheet claim on an arbitrary polygon model.

## Rigid fold implementation

For a tree of connected faces, place the pivot of each child at the hinge in its parent's local space. Compose its transform as `parent * hingeFrame * rotation(angle) * inverse(hingeFrame) * restChild`. Define `restChild` in the parent frame and keep that convention consistent through the hierarchy.

Keep angle animation independent of camera motion. For a fold interval with start `s` and duration `d > 0`, calculate normalized progress `u = clamp((t-s)/d, 0, 1)`. Interpolate from the initial angle to the target with a monotone curve unless a deliberate overshoot has enough physical clearance. Sample by absolute time for deterministic renders.

A closed chain of faces cannot generally be animated by rotating every hinge independently. Solve its closure constraints, design a compatible single degree of freedom, or use an openly staged cut-piece construction. Check edge agreement and collisions at intermediate poses, not only the endpoints.

## Material and framing

| Component | Production decision |
| --- | --- |
| Surface | Matte color, restrained fiber or grain, and stable face-local markings |
| Edges | Thickness appropriate to the modeled sheet and shot scale |
| Crease | A readable hinge direction through geometry and lighting; avoid heavy decorative outlines on every edge |
| Light | Broad illumination that preserves the difference between front face, reverse face and cavity |
| Camera | Orthographic for explaining shape relationships; perspective when depth or entry into the structure is the subject |
| Type | Still reading area with sufficient contrast; keep essential text away from folded or self-occluded surfaces |

These are choices, not a mandatory palette. Confirm the proposed material against the product's tone. A rough craft surface and a precision-cut technical construction should have different edge treatment and pacing.

## Timing and composition

Use one seconds-based clock for hinges, assembly contacts and captions. An optional starting range of 0.4–1.8 seconds for a single uncomplicated fold is a design parameter; tune it to the visible travel and the viewer's need to inspect. Final pose readability governs the hold, not an arbitrary beat grid.

When another skill supplies annotation or light, retain one owner for topology and hinge state. An annotation follows a face-local anchor; it never drifts independently to imply a different seam. A transition may preserve a face silhouette or crease direction while changing the scene, but the next construction needs its own logic.

## Verification and lower-motion form

Sample the beginning, maximum self-occlusion, closest approach between faces and settled result. Inspect both silhouette and underside. Use a wireframe or face-ID pass to isolate a construction error before changing lighting.

For reduced motion, present only the constructions necessary to understand the transformation, with stable scale and camera. Keep the relationship between flat areas and final faces visible. A static diagram with clearly separated views is appropriate when continuous folding offers no additional information.
