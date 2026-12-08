# Local pixel fields and moving text lenses

Use a bounded visual field when a specific wording change, resolving state or focus event deserves attention. Keep the surrounding sentence and final typography stable. Choose pixel coverage or local displacement as the primary operation for a passage; combining both is optional and requires a communication reason.

## Choose the operation from the message

| Operation | Useful relationship | Keep stable |
| --- | --- | --- |
| Pixel resolve | A provisional state becomes a confirmed state, or one meaningful token changes | Unchanged wording, baseline and reserved slot width |
| Local displacement | A focus region passes across text, temporarily changing its sampled appearance | Layout, words outside the field and the final sharp pose |
| Persistent subject with moving paragraphs | Chapters inspect different aspects of one recognisable subject | Subject identity, reading hierarchy and the declared camera |

Omit decorative processing on emergency text, continuous captions, dense reading tasks or controls that require immediate recognition. Keep authoritative information visible as soon as it is available. A product demonstration may expose a temporary visual state; a live status label must not imply that work is unfinished after the real operation has completed.

Design the composition and event for the actual subject. Do not turn the three operations into a required sequence. A fixed metallic sculpture, saturated color cycle, cursor symbol, center alignment or number of chapters is not part of this method.

## Start with the complete readable layout

Shape the outgoing and incoming text with the final font, language, size, wrapping and baseline. Await font loading before capture. Preserve whole shaping units: an isolated code point may be only part of a ligature, combining sequence or connected script. Reserve a slot sized for both states when its surrounding context must stay fixed; choose an explicit reflow when that reservation would harm layout.

Keep one semantic text representation in an interface. An effect canvas is a decorative layer with `aria-hidden="true"`, no focus and no pointer interception. Make the final copy available to assistive technology at the real state change. An overlay can reproduce the appearance of text; it does not provide selectable, searchable or accessible text by itself.

Capture only the needed visual layer. Use a transparent layer for text-only effects and pad it by the maximum displacement plus its filtering support. Refresh the capture after a font, copy, viewport, line-break or device-pixel-ratio change. Keep background color and compositing order explicit.

## Separate spatial coverage from time

Store a stable threshold for each cell of a text-local grid. Progress moves a front through these thresholds; it does not create a fresh random image on every frame. Put temporary accent blocks near the moving front, then remove them completely. Choose the grid size in layout pixels so a change in rendering resolution does not change the designed grain.

For multiple lines, assign an explicit event to each reading unit. Start the next line when the reading order calls for it; a single rectangular sweep is not automatically script-aware. Follow the script's actual direction, and keep complete glyphs available during the reading hold. Shared event progress may also drive a local pointer or token color when it explains a verified interaction. Do not infer a hover or click trigger from a recorded cursor alone.

Declare three timing states:

1. **Before:** render the exact outgoing state, including a transparent state when the text is entering.
2. **Transition:** move coverage or displacement inside the authored region; keep the surrounding content fixed.
3. **Reading:** render the exact incoming state for a replacement, or the original sharp state after a lens passage. Set displacement and accent coverage to zero and measure the reading interval from here.

Choose the transition and hold from the copy and event. Do not inherit a reference's duration, color order or noise intensity. Reduced motion should expose the correct final text directly or use a brief opacity change without displacement or pixel noise.

## Use the WebGL helper

[local-text-field.mjs](../scripts/local-text-field.mjs) implements a deterministic screen-image operation without package imports. It provides a moving pixel-coverage front and a compact local displacement field; it does not simulate glass thickness, refractive index or light transport. Use a material renderer when the claim depends on actual optical behavior.

```js
import { createTextFieldRenderer } from '../scripts/local-text-field.mjs';

const field = createTextFieldRenderer(effectCanvas, {
  layoutSize: [960, 540],
});
field.setSources(outgoingTextCanvas, incomingTextCanvas);
field.draw({
  mode: 'resolve',
  progress: eventProgress,
  region: [160, 180, 640, 140],
  cellSize: [8, 8],
  direction: 'left',
  seed: 17,
  accent: [0.12, 0.28, 0.86],
  edgeWidth: 0.08,
});
// Reuse the renderer during the passage; call field.dispose() when finished.
```

The values illustrate units and call shape, not a layout to reuse. Author the region and copy first. Both source canvases must match the effect canvas's backing width and height; their content must already use the chosen layout-to-backing scale. Upload changed sources with `setSources`, not on every unchanged animation frame. Resize and recapture deliberately before continuing. Canvas, OffscreenCanvas and HTML image elements are supported; draw ImageBitmap into a canvas first so alpha and upload orientation remain explicit.

| Parameter | Contract |
| --- | --- |
| `layoutSize` | Width and height of the authored layout, in pixels; origin at top left, x right and y down |
| `region` | `[x, y, width, height]` in layout pixels; pixels outside retain the outgoing source |
| `progress` | Event-local fraction from 0 to 1, evaluated from absolute time or a verified input |
| `cellSize` | Positive x/y cell dimensions in layout pixels, independent of backing resolution |
| `seed` | Persistent unsigned 32-bit integer, from 0 to 4294967295, identifying cell thresholds |
| `direction` | Physical front travel: `left`, `right`, `up` or `down`; choose for the reading order |
| `accent` | Temporary RGB color with components from 0 to 1; no accent remains at the endpoints |
| `edgeWidth` | Threshold-band width from 0 to 0.25 progress units; 0 disables accent tint |
| `center`, `radius` | Local lens center and positive elliptical radii in layout pixels |
| `strength` | Maximum x/y displacement scale in layout pixels; keep padding and legibility adequate |

For `refract`, pass one shaped source to `setSources` and drive `center` from the selected path. At progress 0 and 1 the output returns to the source; within the passage, the displacement tapers to zero at the lens boundary. Its temporal envelope and compact spatial support prevent a permanent distorted reading state. Region clipping remains a separate boundary: keep the lens away from that boundary or provide sufficient space for a smooth exit.

The renderer owns its WebGL2 canvas and uses a consistent premultiplied-alpha path. Missing WebGL2 or an invalid source/parameter must be handled as an explicit capability failure. Keep the semantic text visible if the effect cannot run. Do not advertise hardware acceleration merely because a WebGL API exists; capture the actual renderer when recording a proof.

## Own resize, composition and failure handling

`layoutSize` is fixed for a renderer instance. When only backing resolution or DPR changes, resize the canvas, recapture both sources at the new backing size and call `setSources` again. When the logical width or height changes, dispose the renderer and recreate it with the new `layoutSize`. The module does not capture DOM, shape text or maintain a semantic node; those remain caller responsibilities.

Each `draw` replaces the complete effect canvas, including the unchanged outgoing source outside `region`. Successive calls are not additive masks. For several simultaneous reading units, use independent tightly bounded effect canvases or a caller-owned compositor that combines their outputs. Keep one layout clock and avoid a full-viewport renderer per small label.

On context loss, capture failure or a thrown validation error, expose the clear semantic text immediately. Recreate the renderer and re-upload the current sources before restarting an optional effect. Do not leave a hidden DOM label waiting for an unavailable canvas. A user selecting or searching text can also request the clear DOM representation directly.

## Compose scrolling without double transforms

Give each layer one coordinate owner:

| Layer | Space and responsibility |
| --- | --- |
| Persistent 3D or rendered subject | World/model state and its one camera; scrolling changes it only through a declared mapping |
| Document text | Browser layout and one document-to-viewport transform |
| Decorative overlay | Current viewport bounds mapped into the text texture's layout coordinates |
| Pointer/input | Client coordinates converted through the current bounds and any inverse CSS transform |

For an axis-aligned, untransformed canvas, map `localX = (clientX - rect.left) * layoutWidth / rect.width` and likewise for y. `getBoundingClientRect()` already includes scrolling; do not subtract scroll a second time. For rotated or skewed layers use the inverse composed transform. Re-evaluate bounds after reflow. Keep a pinned subject from covering active reading text, and preserve heading/paragraph relationships at narrow widths.

## Inspect the operation, then the reading

- Compare the first and final frames against the same renderer's unmodified source. Check exact endpoint coverage, no accent residue and no second set of strokes. For a DOM handoff, inspect actual font rasterization and metrics separately.
- Inspect consecutive frames at the front, the lens boundary and the largest displacement. Look for clipped accents, doubled letters, unstable noise and unplanned word formation.
- Render the same timestamp after unrelated timestamps. The result must not depend on playback history.
- Check outside-region pixels and unchanged sentence context. A local effect must not shake the whole paragraph.
- Inspect light and dark backgrounds, multiple cell sizes, a changed viewport and supported scripts. Review the final encoding at the intended viewing size.
- Review the complete readable hold at normal speed. Numeric endpoint checks do not determine whether the audience can read the message.

Use the [neutral field diagram](../assets/templates/local-text-fields.svg) to understand bounded coverage and restoration. It prescribes no film sequence. See [localized-warp.md](localized-warp.md) for padding and crisp handoff, and [timing.md](timing.md) for semantic slots and reading intervals.

A [runnable neutral study](../assets/text-field-study.html) demonstrates a token replacement and a separate lens passage. Serve the package through a local HTTP server, open the study, and use its play/pause and seek controls. Its two layouts and copy are diagnostic examples, not production templates.

## Implementation references

- [WebGL2 specification](https://registry.khronos.org/webgl/specs/2.0/) defines the rendering API; check the actual runtime's context and shader support.
- [Canvas texture upload](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/texImage2D) describes supported image sources and upload forms.
- [WebGL alpha conventions](https://registry.khronos.org/webgl/specs/1.0/#PREMULTIPLIED_ALPHA) describe premultiplication across canvas and texture uploads. Inspect the actual composite at transparent glyph edges.
