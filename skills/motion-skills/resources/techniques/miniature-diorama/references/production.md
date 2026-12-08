# World, scale and camera

## Semantic layout

Start with a list of regions, objects and relationships. Give every prominent element a role in the explanation. Use a miniature to expose arrangement, sequence, access or hierarchy; do not turn an unrelated service into a decorative city by default.

Choose whether distances have physical meaning. A real reconstruction needs coherent units and evidence. A symbolic model may compress distances for clarity, but should retain its declared adjacency and avoid metric claims. Treat arrows, paths and links as part of the model rather than background ornament.

## State and projection

| State | Unit or space | Owner |
| --- | --- | --- |
| Ground and object geometry | Declared world units | World model |
| Object identity and adjacency | Stable IDs | Semantic model |
| Local events | World state at time in seconds | Scene clock |
| Camera pose | World units and radians | Camera |
| Orthographic scale or focal length | Declared renderer units | Camera |
| Labels and feature anchors | World coordinates, projected to pixels | Annotation |

A schematic isometric projection can map a world point with `screenX = s * (x - y) * cos(30 degrees)` and `screenY = s * ((x + y) * sin(30 degrees) - z)`, where `s` converts world units to pixels. This is an optional projection model. A renderer's own orthographic camera is also valid; specify its orientation and scale explicitly.

Use consistent depth ordering. Sort overlapping flat layers using a declared depth key or use a depth buffer for 3D geometry. Keep transparent effects and annotations in deliberate passes so a nearer region does not reveal impossible background detail.

## Scale hierarchy

Plan large silhouettes first. Add medium structures that show the key relationships, then a limited amount of small material detail. Check the miniature at its final on-screen size before adding finer geometry.

A useful starting hierarchy is a dominant region, a few clearly separated secondary masses and sparse small accents. These are relative roles, not object-count requirements. The product may instead call for an evenly distributed network or a simple sectional block.

Use depth of field carefully. Strong miniature blur can remove the very relationships the scene should explain. Keep all essential regions readable, and soften only context that can safely recede.

## Local motion

Choose events from the underlying process. Use consistent world positions and a shared clock so a moving object follows its actual route. When visualizing a sequence, preserve arrival and handoff states; avoid teleporting between regions without an editorial reason.

Ambient motion may supply scale cues, such as a slow surface ripple or small moving detail. Keep amplitude and contrast below the primary event. A starting local transition of 0.5–1.5 seconds may help inspection, but tune it to the process and delivery context. Real-time measurements retain their actual time mapping or a declared speed change.

## Camera and transitions

Use one camera path with a deliberate focal landmark. A full orbit is optional and can hide important topology; test the worst occlusion before committing to travel. A steady oblique view with local action often preserves more context.

At shot boundaries, pass the world state, active object, camera pose and retained landmark. A closer shot should preserve the relevant positions and facing direction. Reframe for portrait output rather than cropping away relationships essential to the explanation.

## Checks and reduced motion

Inspect shadows, tiny details, region boundaries and active routes at delivery resolution. Step through the largest local event to catch clipping, depth sorting and identity changes. Check that lighting emphasizes the intended region without making inactive regions look disconnected.

For reduced motion, select held world states with persistent object positions and restrained highlights. Keep the semantic relation visible without camera travel. Omit miniaturization if it demands unreadably small geometry.
