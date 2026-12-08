# Graphic passages and short transitions

Organize an experimental graphic film into passages with recognizable local rules. A passage can develop typography, finite geometry, a reflective surface or an image collage. Give each one a purpose and a readable focal hierarchy before deciding how it hands attention to another passage. For an abstract study, state the visual question instead of inventing a product claim.

## Compose at two time scales

Use the shared presentation clock for both sustained passages and short accents. A passage needs enough time to recognize its visual rule; an accent changes that rule or redirects attention. Keep their durations independent. Several short accents inside one passage need not introduce new subjects or restart the music.

| Decision | Sustained passage | Short transition |
| --- | --- | --- |
| Main job | Establish and develop a visual relationship | Move attention to the next relationship |
| Focal policy | One recognizable subject, area or hierarchy | A declared outgoing and incoming focal area |
| Motion | A coherent cause, camera or compositional progression | One dominant change of scale, direction, sampling or coverage |
| Text | Protect essential reading time | Carry no required message in an isolated insert |
| Sound | Allow a phrase or texture to continue | Accent selected changes; leave others unaccented |

Determine the passage lengths from the actual movement, sound and reading load. Very short inserts can be useful punctuation, but repeating a one-frame brightness alternation is not a pacing system. Prefer a directional smear, occlusion or clean cut when it performs the same handoff with less visual disruption. Provide a calmer edit for reduced-motion delivery.

## Declare what survives the cut

Record the outgoing focal position, approximate screen extent, dominant direction, luminance distribution and the relationship the next view inherits. Choose only the properties that help the viewer follow the edit. Different passages may use different subjects; a repeated focal position or contour family establishes an editorial connection without claiming object continuity.

For a change of visual language, let one passage own the outgoing image and the next own the incoming image. Assign the compositor ownership of the boundary. Do not combine two active cameras, two competing title animations and a full-screen distortion on the same handoff by default.

Compare at least two possible edits: for example, preserve focal location while changing material, or preserve travel direction while changing scale. Select the one that serves the current subject. Do not reuse a fixed typography–geometry–metal sequence.

### Change representation around a persistent form

When views represent one object, carry its opening, contour or stable landmarks into each representation. Declare the correspondence in object space and keep camera time separate from material selection. A surface, contour network and sampled point set change how the form is drawn; a palette swap alone changes only color. Choose cuts from a visible new reading, vary their durations, and retain a clear incoming state after dense transitions. Inspect registration before, during and after the change at the intended small viewing size.

## Transform the current image

Render the outgoing composition into a clean offscreen surface. Apply a short sampling treatment to that image, then resolve to a fresh incoming frame. Keep essential captions in a separate reading layer. Avoid repeatedly sampling the already distorted output unless recursive feedback is explicitly intended and bounded.

| Operation | Construction | Main controls | Failure to inspect |
| --- | --- | --- | --- |
| Directional strip stretch | Divide the image into bands; stretch a narrow source interval along one axis | Axis, band count, source focus, retained fraction, amount envelope | Visible seams, unreadable captions, border sampling |
| Tile relay | Copy chosen regions into a finite layout, optionally mirroring selected tiles | Crop, grid, reveal order, transform and source time | Unmotivated kaleidoscope, identical motion competing across tiles |
| Layout nesting | Scale a complete outgoing layout into a defined region of the next layout | Source snapshot, destination bounds, parent transform, focal correspondence | Tiny essential copy, accidental double transforms |
| Focal scale cut | Change distance or framing while retaining a recognizable contour or area | Screen extent, crop, direction, focus owner | An unrecognizable jump or a false continuous-morph claim |

Use one operation per boundary unless a second operation has a distinct role. Hold a resolved incoming image after the transition. A material can evolve within a passage while its framing remains steady; a camera jump is a separate editorial decision.

The package's [slice relay helper](../scripts/slice-relay.mjs) implements the directional strip operation for Canvas2D sources. It does not generate geometry, infer cuts, supply a camera or implement tile mirroring. Read its exports and the calling contract below before use.

## Call the strip helper

Call `drawSliceRelay(context, snapshot, options)` with an image, a loaded video frame or an offscreen canvas. Snapshot moving sources at the intended presentation time when the transition must hold one source image. Never read the destination canvas back into itself.

```js
import {drawSliceRelay} from '../scripts/slice-relay.mjs';

drawSliceRelay(context, snapshot, {
  width: 1280,
  height: 720,
  amount: 0.65,
  axis: 'x',
  bands: 9,
  focus: 0.4,
  minSourceFraction: 0.04,
});
```

The import above is relative to this reference directory; resolve it from the actual calling module. These are demonstration settings. Author the amount envelope and the selected picture from the shared edit plan.

| Option | Contract |
| --- | --- |
| `amount` | Required finite value from 0 to 1; zero draws the full source once |
| `width`, `height` | Positive destination extent in caller coordinates; default to intrinsic source size |
| `axis` | `x` makes horizontal bands stretch horizontally; `y` makes vertical bands stretch vertically |
| `bands` | Positive integer, default 8; bands beyond available destination coordinate units are coalesced |
| `focus` | Source sampling anchor from start edge 0 to end edge 1, default 0.5 |
| `minSourceFraction` | Retained along-axis fraction at amount 1, greater than 0 and at most 1, default 0.03 |

The retained fraction is `1 - amount + amount * minSourceFraction`. Source bounds remain inside the image. Band offsets are deterministic and shared destination edges are rounded in caller coordinates; an existing scale or rotation can still place them between device pixels. Inspect the chosen transform and output renderer for sampling seams.

`sliceRelayPlan({sourceWidth, sourceHeight, ...options})` returns the source/destination rectangles `{sx, sy, sw, sh, dx, dy, dw, dh}`. It requires positive source dimensions. `drawSliceRelay` reads intrinsic image dimensions before video dimensions and canvas dimensions, and rejects an unloaded source or direct destination-canvas alias.

The renderer preserves the caller's transform, clip, alpha, blend mode and current path. It never clears or fills the destination. Clear or prepare a background once per output frame when replacement is intended. Return the amount to zero, or hand over to a fresh complete incoming image, to finish the treatment. The helper does not choose timing, brightness flashes, audio cues or scene order.

Inspect the [neutral strip study](../assets/templates/slice-relay.svg), then run `node --test scripts/slice-relay.test.mjs` from the package root to check the sampler's endpoint, coverage and parameter contract. Those checks do not inspect playback or creative quality.

## Build the sound relationship

Let music continue across ordinary image cuts. Mark only selected state changes, scale jumps or passage boundaries as candidate accents. A beat can happen without a cut; a cut can happen between beats. Record both cases when studying a reference.

When a measured pulse is useful, retain its origin and uncertainty. Choose beat groups for the new subject rather than cutting on every subdivision. For speech, measure the chosen performance and let its important word or syllable determine the visual event. Do not infer words or stress from amplitude peaks.

Use [motion sound design](../../motion-sound-design/REFERENCE.md) for voice, source selection, audible anchors and mixing. Keep passage timing, visual events and sound cues on the same plan.

## Review the actual edit

- Inspect the frames immediately before, during and after each short transition, then review at playback speed. A contact sheet does not establish how an insert feels in motion.
- Inspect the unprocessed source and the resolved incoming view at the final viewing size. Each must have a clear focus and independent purpose.
- Inspect the final encoded delivery for strip seams, cropped type, stale source frames and unintended changes in image coverage.
- Compare passages by composition, spatial scale, movement and information role. Recoloring the same arrangement does not make another passage.
- Retain actual listening as a separate review. Do not label a measured candidate as a confirmed musical accent or voice stress.

Omit this treatment for a continuous action whose causal sequence must remain visible, or for dense instructions that require sustained reading. A clean cut or one uninterrupted view can serve those briefs better.
