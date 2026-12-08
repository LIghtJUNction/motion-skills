# Scale relay and bounded color compositing

Connect different views through a deliberate change in scale, then let a resolved image carry the result. Use this treatment when the larger context, a close detail and an actionable product view contribute different parts of one story. Choose the actual relationships from the brief; the three roles are possibilities, not a compulsory sequence.

Read this alongside [graphic passages](graphic-relay.md) and [the shot score](shot-score.md). This reference adds same-frame color partitions, scale handoffs and their review contract. It does not provide a storyboard, source footage or a general-purpose glitch preset.

## Author the unprocessed edit first

1. Inspect each usable range and identify its visible change. Distinguish a real continuous action from an editorial association between different subjects.
2. Choose the order by what each view adds. Keep independently captured views on their own source clocks. A shared direction or contour does not establish shared object, location or time.
3. Record the outgoing and incoming focal position, screen occupancy, dominant motion and identity. Carry only the relationship the viewer needs across the cut. A sudden change of scale can be clear when direction or attention stays coherent.
4. Vary shot duration according to recognition, action and reading load. Let some cuts pass without an accent. Do not build a periodic sequence of equal shots and flashes.
5. Establish the final useful state. A quiet product view can resolve a dense passage; determine its hold from what must be recognized. A small subject needs a purposeful silhouette, sufficient contrast and a mobile-size check.

Omit the scale relay when uninterrupted cause and effect, exact chronology or dense instructions are the main content. Use a clear cut when a simulated zoom would falsely imply continuous travel. Use context-detail-handoff only when the exact same fragment really moves from context to detail.

## Transform one frame, once

A color partition changes a bounded area of the current image. It does not insert a different shot inside a rectangle. Render or decode one authoritative plate for presentation time `t`, apply its crop and camera once, then derive both the clean and treated regions from that same plate and timestamp.

For display-referred color `C`, region mask `M`, event envelope `a`, and declared color transform `G`:

`output = (1 - a*M) * C + a*M * G(C)`

Keep `M` and `a` in `[0, 1]`. The unmodified image must return exactly when `a = 0`. This is a compositing relationship, not a prescribed color space or rendering implementation. Declare where the output transform and grading occur; do not mix scene-linear and display-referred plates accidentally.

- Choose channel remapping, split tone or a deliberately graded inversion from the picture. Preserve the subject's contour and interior structure across every region edge. Avoid pasting unrelated noise over the object.
- Keep a screen-space partition fixed while the underlying camera moves. Use subject tracking only when the region explains an actual feature; share its transform with subject-registered-overlays in that case.
- Keep the original sampling coordinates, source time and resolution on both sides. An independent camera, crop, random seed or playback clock produces a displaced duplicate instead of a color partition.
- Use one event envelope for region onset, treatment strength and release. Make selected interventions brief, with recognizable unprocessed views between them. Do not make every cut trigger the same effect.
- Choose region coverage and color strength from the composition. Avoid repetitive large-area brightness alternation. Preserve real UI state colors, material evidence and any essential reading layer.

Use a node compositor, an NLE adjustment layer with a shared-source matte, or an offscreen WebGL pass. When geometry, optical depth or material behavior matters, author it in a suitable 3D or simulation tool before compositing. The color pass cannot supply those missing mechanisms. Scripts may build native scenes and drive export.

## Keep type and texture subordinate

If a word is itself part of the graphic event, reveal a short authored phrase through a word-shaped or rectangular matte. Compute the matte from the actual shaped text bounds; let any small registration marks follow the complete phrase bounds. Count reading time only after the important words are fully revealed. Do not add a recurring explanatory sentence to rescue an unclear image.

Place type against the actual rendered plate, including its brightest specular state. A nominally dark scene may still hide light letterforms. For a product-interface resolve, establish the intact captured view, then crop toward the decisive controls when a small display needs it; preserve their source layout and make illustrative data explicit.

Fine grain or a dot pattern can unite different surfaces. Apply it at the final output scale, keep its contrast subordinate, and inspect the encoded result for crawling, moiré and lost thin strokes. Reduce or remove the texture for smaller deliveries. It is optional and supplies no evidence of photographic origin.

## Record only decisions that affect the result

| Field | Agreement |
| --- | --- |
| Relation | Contribution of each view; literal continuity or editorial association |
| Source | Source ID, exact frame/PTS basis, in/out and presentation-to-source map |
| Handoff | Focal position, occupancy, dominant direction, identity change and cut frame |
| Partition | Screen or source coordinates, bounds, coverage, shared plate and color transform |
| Event | Onset, strength envelope, release and any linked sound cue |
| Reading | Actual text bounds, fully revealed interval and smallest delivery size |
| Resolve | Intended final view, useful hold and last visible state |

Keep these notes outside the picture. Read the [neutral partition study](../assets/templates/scale-relay.svg) for the same-frame relationship; recompose every production from its own subject.

### Read the neutral study

The SVG uses generic slots. Set the top `TITLE` to the compositing relationship and the top `CAPTION` to the study's purpose. The two `ITEM` slots identify the clean and treated states. Their lower `CAPTION` slots describe, respectively, shared source ownership and contour continuity. The final `CAPTION` below the divider holds the compositing relationship or one concise review criterion. Keep these as diagram annotations; they do not prescribe on-screen copy for a film.

## Review the encoded passage

- Compare each selected frame with the color pass disabled. The underlying view must retain a useful role and clear focal hierarchy.
- Inspect consecutive frames before, during and after each partition event. Check continuous contours, stable mask edges, exact source timing and complete release.
- Inspect both sides of every scale cut. Confirm the intended anchor survives while unsupported identity claims do not.
- Review the complete encoded passage muted, then with sound when an audio track is delivered. Keep frame inspection, playback review and heard audio review distinct.
- Check text and texture at the smallest delivery size. Inspect the final hold through the last encoded frame, including any loop boundary used for a preview.
- Compare the strongest and weakest shot. Remove or redesign a view whose only function is to repeat the treatment.

For reduced motion, remove partition bursts and scale travel, use stable cuts or held crops, and preserve the same content and readable hold.
