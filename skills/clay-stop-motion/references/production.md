# Pose and material construction

## Inputs and coordinates

A `pose-design` contains the intended silhouettes, material operation and contact map; a `clay-model` contains geometry and stable surface coordinates. Either can be authored from the brief. Inspect the work before marking the routing asset available.

Use seconds for exposure timing, radians for rotation and one declared length unit. Store contacts in support-local space and material marks in piece-local space. Keep the camera transform separate.

Each piece needs an ID, rest shape or replacement shapes, material finish, contact constraints and the operation that changes it. A cut additionally needs a surface or depth parameter and an interior material definition. Removed material must have a destination or an explicit editorial cut.

## Exposure clock

Use an exposure schedule with times `e0 < e1 < ...`, each selecting a pose. At time `t`, choose the last pose whose start is no later than `t`. This gives identical poses when the same time is rendered in a different order or at another export frame rate.

As a tunable starting point, 8–15 pose changes per second can suggest a handled cadence during short actions. A reading hold may last much longer. Do not force constant spacing: weight transfer, contact and a discovery beat may require different exposure lengths.

If an export frame interval skips a necessary pose, lengthen that exposure or raise the export rate. Do not add motion blur that erases the intended held silhouettes. Decide separately whether the camera updates continuously or follows the same exposure schedule.

## Shape operations

| Operation | Continuity to preserve |
| --- | --- |
| Compression | Contact surface, recognizable mass distribution and a plausible lateral response |
| Bending | Attached endpoints and coherent surface marks through the bend |
| Replacement | Shared anchor, approximate scale and clear intentional change between designed shapes |
| Cutting | Cut plane, material remaining behind it, exposed interior and the detached piece |
| Assembly | Part identity, attachment location and the final joined silhouette |

Volume preservation is useful for an incompressible illustrative deformation; it is not a universal clay law or a measured product property. If subtraction, stretching or replacement changes apparent mass, make that operation clear.

For an interior pattern, evaluate it in the volume's stable local coordinates before extracting a slice. Painting an unrelated symbol on each new cut face produces discontinuity. A deliberately animated interior is valid when presented as a graphic metaphor with its own rule.

## Tactile rendering

Use a broad key light, contact shadow and limited specular response to reveal handling marks. Set bump and edge irregularity relative to the modeled object size. Keep displacement below the scale that damages the intended silhouette unless damage itself is the subject.

Place chips and scraps only when an operation creates them. Keep them attached to or resting on a support until a force or editorial cut changes their state. Local material variation should remain temporally stable; a fresh random texture per frame looks like noise rather than clay.

## Framing and evaluation

Choose a camera distance that shows both the changing silhouette and the contact responsible for it. A macro cross section may need a still frame; a character interaction may need space for anticipation and response. Neither is a compulsory format.

Check the strongest deformation, the first contact, the material separation and the final hold. Play the exported clip at intended speed and at delivery size. For reduced motion, use discrete settled states with brief dissolves; preserve material identity without requiring rapid pose changes.
