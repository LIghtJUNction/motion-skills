# Reveal a new form through an opening shell

Use a shell handoff when opening, unwrapping or exposing a meaningful inner state carries the film. Keep a stable point of attention while a changing material establishes the next state. Pair this method with [repeated material sound](../../motion-sound-design/references/repeated-material-actions.md).

## Choose the invariant and the change

Keep a small set of invariants: focal position, a recognizable silhouette or a declared parent–child relationship. Change the property the viewer should compare: rigidity, surface response, thickness, internal structure or opening mechanism. A fixed camera often makes those changes easier to read.

Choose the container and release action from the subject. A rigid enclosure can separate, a flexible wrapper can peel, and a folded sheet can unfold. Use a sphere only when its uninterrupted curvature helps explain the material study. Omit this treatment for a workflow whose important information is a sequence of interface decisions, or for a product whose useful behavior has no enclosing or revealing relationship.

For folded packaging, compose [Paper Fold Engineering](../../paper-fold-engineering/REFERENCE.md): use its crease graph, panel hierarchy, hinge pivots and contact checks. Keep the focal handoff and shared sound events from this reference, while constructing the wrapper as panels. The hemisphere, cavity and annular-rim instructions below apply to rigid shells.

## Author four phases

| Phase | Picture | Sound relationship |
| --- | --- | --- |
| Preparation | Establish the surface, tension and a readable seam or moving edge | Optional friction, strain or quiet; leave space for the main event |
| Release | Separate the surfaces and expose the first useful inner state | Give one selected audible anchor the main emphasis |
| Handoff | Move the released parts away while the new form takes the focal position | Let material resonance or residual motion continue across the handoff |
| Rest | Make the resulting material and shape readable before another action | Reduce motion-driven texture and preserve a deliberate low-density interval |

Author phase durations individually. A regular cycle is useful when comparison is the message; unequal durations can express different material responses or a larger progression. Keep release times in the production events and derive preparation, clearance and settling from relative durations. Sound and geometry must read those same events.

## Construct an actual shell

For a spherical study, build the outside, inside and cut rim as separate surfaces. Let the outer radius be `R`, the shell thickness be `h`, and the inner radius be `r = R - h`, with `0 < h < R`. A sphere clipped only on its outside leaves an open mesh with no visible thickness. Close the cut with an annular surface and shade the inward-facing wall deliberately.

Use a single normalized cut normal `n` and complementary half-spaces. For an equatorial cut through center `c`, assign the two parts by the sign of `dot(p - c, n)`. Translate them in opposite directions along `n`; rotate each around a declared local pivot to reveal its interior. Apply the same object transform to the exterior, inner wall and rim of each half.

Place the next form inside the available cavity before release. Its extent must fit within `r`, accounting for any offset or deformation. Preserve that form's identity, material coordinates and pose as it becomes the next subject. Delay growth until the moving shell has enough clearance, or explicitly use an editorial cut. At a handoff, render each surface once: avoid both the inner core and its new full-size replacement occupying the same space.

For a planar circular cross-section offset by `d` from the center, the outer intersection radius is `sqrt(R*R - d*d)` when `abs(d) < R`. The cavity intersects the plane only when `abs(d) < r`, with radius `sqrt(r*r - d*d)`; otherwise the cut section is a filled disk. Account for this before reusing an equatorial ring at an off-center cut. Other shapes need their own cross-section construction.

## Decide whether the transition is continuous or edited

A continuous opening preserves positions, shape and ownership across every frame. An intentional hard cut may jump from a tense closed state to a clearly open state while preserving the subject's center, orientation and release cause. Inspect the last frame before and first frame after that cut. Keep this choice explicit; never describe a hidden geometry replacement as a verified continuous simulation.

A background change can reinforce the release if it serves the comparison. Tie it to the selected event or authored cut. Avoid a long background dissolve that competes with a crisp release. Camera movement, color changes and sound accents are optional; choose each for a visible or audible purpose.

## Make materials readable

Change more than base color. Compare roughness, highlight shape, reflection contrast, texture scale and internal treatment. Use stable, model-bound texture coordinates and deterministic detail so noise does not crawl between frames. Large light sources can describe curvature; an uncontrolled bright reflection can hide the seam or make every material look alike.

Keep the cut rim and inner wall visible long enough to establish thickness. Differentiate the inside when it supports the reveal, while retaining coherent lighting and scale. The material names in an authored study describe an artistic direction; they do not certify a simulated material or identify the reference's shader settings.

## Hand off and end

Keep only the active shell, the incoming form and any still-visible departing parts. Do not build unlimited nested geometry for a finite sequence. Evaluate the state from absolute time, including the outgoing parts, so direct seeking and out-of-order rendering match normal playback.

For a finite film, finish on a readable state and preserve the last sound decay. For a loop, match pose, material, scale, lighting and background across the seam, then check the audio seam independently. See the sound reference for tails crossing a loop boundary. A close first/last-frame match does not inspect the soundtrack.

## Inspect the mechanism

- View the preparation, last closed frame, first release frame, maximum overlap and settled state at delivery size; inspect the exposed rim for a rigid shell or the creases and edges for folded packaging.
- For rigid shells, check interior clearance, complementary halves and correct face orientation. For folded wrappers, check hinge continuity, panel intersections and thickness. In both cases, give the incoming form a single rendering owner.
- Seek directly to each release and compare with sequential rendering; stable texture coordinates and IDs must agree.
- Compare material response at matched framing and lighting. Recoloring alone does not demonstrate a material change.
- Inspect both continuous and edited boundaries according to the chosen treatment; do not require continuity at an intentional cut.
- Audition each release and the complete encoded passage using the sound reference. Keep listening status separate from frame and timing checks.

The [neutral shell study](../assets/templates/shell-reveal.svg) shows enclosure, exposed thickness and focal handoff without prescribing a palette or subject.
