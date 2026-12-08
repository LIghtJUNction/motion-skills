# Marks, motion and timing

## Material model

Treat the image as three independently owned layers: a stable ground, authored mark masks and optional deposited dust. The ground can be dark, light or colored according to the brief. Chalk character comes from broken coverage and dry edges; a black background alone does not create the treatment.

Choose a coherent scale for texture. Begin with pigment gaps of roughly 0.5–2 delivered pixels and a contour of 2–6 delivered pixels, then tune at the smallest required output. These are starting values, not fixed style rules. Remove detail that aliases or competes with text.

Use a stationary scalar field `g(u, v)` for grain in a mark's local coordinates. Multiply mark coverage by bounded grain opacity. Sample the same local point consistently after transforms. Keep the board grain on a separate field in board coordinates. Texture should reveal the mark's material without changing its meaning.

## State and units

| State | Unit or space | Owner |
| --- | --- | --- |
| Paths and fill boundaries | Declared drawing units | Subject |
| Joint pivot and local pose | Drawing units and radians | Articulation |
| Written path fraction | 0–1 along path length | Drawing event |
| Pigment coverage | 0–1 | Material |
| Erasure coverage | 0–1 in board or subject space, declared | Revision event |
| Timeline | Seconds | Scene clock |
| Projection | Delivered pixels | Camera |

For a path of length `L`, reveal its ordered prefix through `p * L`, where `p` is drawing progress. Length-based reveal avoids variable speed caused solely by uneven path vertices. A stroke may pause at a meaningful junction; those pauses come from the explanation.

Do not use the reveal fraction as a joint angle. A completed subject may remain fully drawn while its skeleton moves. If an articulated limb bends, deform its pigment coordinates with the same segment or mesh so the material does not swim.

## Production sequence

1. Build a clean silhouette or diagram without texture. Verify action, reading order and contact geometry.
2. Assign which paths appear, move, remain or erase. Choose the causal event for each transition.
3. Test the largest pose change with a simple fill. Repair gaps, joint overlaps and merged silhouettes.
4. Add stable pigment and board layers at output resolution. Keep semantic highlights stronger than dust.
5. Add deliberate drawing exposures only if the brief benefits from them. A starting cadence of 8–16 drawing changes per second can suggest handmade motion; presentation may still run at 24–60 frames per second. Use continuous motion when held exposures impair comprehension.
6. Set reading holds from actual copy and audience testing. Let texture continue only if it stays below the motion of the focal action.

A sequence may begin with an existing drawing, an erased residue, a close detail or a completed state. The sequence follows the product question and has no universal opening.

## Composition and transitions

Keep one major moving contour in the focal region. Offset supporting marks instead of drawing every object simultaneously. Reserve clear ground around small values and critical labels. Make line direction, spacing and contrast carry hierarchy before using extra colors.

Choose transitions that preserve information. A contour can become a connector when the underlying relation changes; an eraser may remove an invalid state; a cut may move between independent explanations. Each choice must have a reason in the product story.

Pass the final subject pose and surviving path ranges to the next shot. When a view zooms in, resample texture at a coherent scale or deliberately reveal larger pigment structure; avoid switching to unrelated noise.

## Failure checks

Inspect output-size frames on light and dark grounds for weak edges and mask fringes. Inspect consecutive frames around articulation, erasure and held exposures for boiling, detached grain or sudden silhouette changes. Check any included captions at full opacity in their final pose. If chalk softness destroys a critical detail, simplify the mark or use a clean inset.

For reduced motion, disable edge boil and use held explanatory stages. Preserve the important path order, causal event and final state. If a still composition already communicates the idea, omit animation.
