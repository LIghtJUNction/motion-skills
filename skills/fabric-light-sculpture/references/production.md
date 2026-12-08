# Constraints, shading and timing

## Input and units

A `cloth-layout` defines a surface outline, rest shape, pinned or sliding attachments, force direction, collisions and intended framing. A `cloth-model` is an implementation of that layout. Author and inspect either before marking the routing asset available.

Use seconds, radians and a declared world length unit. Declare the up axis and gravity direction. Store attachment points in the support's local coordinates so that moving a support moves the attached cloth consistently.

A mesh needs enough subdivisions for the folds the camera will resolve. Topology density, collision distance and material thickness must be evaluated together; tiny wrinkles cannot be represented by a very coarse mesh merely by increasing bump intensity.

## Two implementation paths

**Simulated cloth:** Set the rest mesh, material model, gravity, anchors and collisions; choose a stable fixed simulation step and cache states for rendering. Document the solver and settings when a claim depends on them. Ensure a different export frame rate samples the same simulation rather than changing the simulation itself.

**Authored deformation:** Define the surface `P(u,v,t)` from absolute time. Multiply displacement by a smooth attachment weight that equals zero at pinned boundaries. Design wave direction, phase and amplitude from the force and geometry; avoid a uniform vertical sine applied indiscriminately to every panel.

An authored path can look coherent without solving mechanics. Preserve that evidence status. If cloth wraps around an object, account for collision or explicitly construct collision-free poses; a pleasing silhouette does not resolve hidden penetrations.

## Surface coordinates and lighting

| Quantity | Own it in |
| --- | --- |
| Print, weave and stains | Rest-material coordinates |
| Attachments | Support-local coordinates |
| Deformation | Cloth-local or world space, explicitly declared |
| Light direction | World space or a named moving rig |
| Camera | Its own world transform |

Use front/back shading appropriate to a thin surface. Increase transmission where the chosen material and light justify it, while retaining the main fold silhouette. Treat overlapping layers consistently: they should not abruptly become brighter than one exposed layer without an intentional lighting explanation.

An analytic artist-controlled thickness mask is an illustrative shading device. Label it as such rather than presenting its brightness as a measurement. Keep exposure stable during comparison shots so that changes come from geometry or lighting rather than automatic exposure.

## Direction and composition

Start with the attachment map, then choose the camera. A low angle can reveal suspended volume; an oblique close-up can reveal a crease; a side view can explain slack and tension. Keep at least one useful attachment or stable surface landmark in view when deformation needs explanation.

Motion amplitude is relative to panel size. Use a small fraction of the panel span as an initial study, then adjust for the brief and collision clearance. Set the oscillation period from the required mood and reading load. These are art-direction parameters, not universal cloth properties.

Separate a light sweep from fabric movement when the viewer needs to compare translucency or pattern. Avoid a full-screen brightness pulse as a substitute for detailed material response.

## Handoff and review

Record the last cached simulation state or exact authored time, attachments, cloth transform, camera and light setup. A following shot can change framing while preserving the drape. A cut to a different drape should be a deliberate new state.

Inspect maximum displacement, self-overlap, anchor edges and the final hold. For reduced motion, use stable drapes and modest lighting differences. Review final-size playback for flickering normals, temporal aliasing, texture sliding and unwanted exposure pumping.
