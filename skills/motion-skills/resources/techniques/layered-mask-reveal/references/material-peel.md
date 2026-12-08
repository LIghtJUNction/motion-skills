# Flexible foreground reveal

Use this treatment when exposing a hidden layer helps explain the subject and a flexible boundary makes that change easier to follow. Choose a rigid mask or a simple cut when deformation adds no meaning.

## Separate coverage from material shape

Keep three identities: the content being revealed, its allowed opening or aperture, and the foreground still covering it. Define all transforms in named local spaces and declare one camera owner. Derive visible content from its own alpha, aperture coverage and the uncovered fraction after the foreground is composited. A curled flap can cover an already opened region, so aperture area alone does not determine the visible result.

Represent the cut or separation boundary once. Feed the same boundary and progress into both the visibility mask and the foreground deformation. Anchor the attached region; move the free edge along a product-specific path. Preserve edge continuity when a fold crosses itself or turns back. Use a mesh, displacement, layered cutout or keyed shape according to the needed fidelity; no particular physics solver is required.

## Keep depth cues consistent

Give the foreground a readable silhouette before adding wrinkles, shading or blur. Keep the material thickness, edge orientation and contact shadow consistent with its position relative to the revealed surface. A shadow belongs to its caster and receiving surface; it must not create false transparent openings or cover essential content after the reveal has resolved.

Do not expose content through a fold that should still cover it. Inspect the mask and material passes separately when gaps, double edges or detached shadows appear. Keep motion blur from leaking hidden content across a closed edge.

## Direct the reveal

Explain what the opening means and where attention should land. The path, deformation amount, reveal order and final state should depend on the actual content and audience. A peel may expose one diagnostic detail, a hierarchy, or a relationship; it need not uncover a centered rectangle or end in a logo.

If an interaction drives the motion, bind the visible affordance, boundary and result to the same event state. For a staged illustration, describe it as an illustration. Do not imply recorded input response, material measurements or physical accuracy without evidence.

Hold the exposed information at readable size. Settle or remove the free edge when continued motion competes with that information. For reduced motion, replace broad material travel with stable partial-to-full views or a restrained dissolve while preserving the same visibility order.

## Composition contract and checks

Consume content identity and transform, aperture/boundary identity and transform, foreground mesh or shape, shared progress, camera ownership, evidence class, and intended final coverage. Yield the resolved content state, remaining foreground coverage, free-edge pose and next shot's retained anchor.

Inspect the first opening, the largest fold, a self-overlap, the last obscured detail and the settled handoff. Verify closed regions conceal content, revealed regions show the intended layer, the edge and mask agree, and no unwanted seam flashes between them. Judge silhouette and reading time at delivery size; record playback and audio checks separately from still inspection.
