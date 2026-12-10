# Coverage helper

Import the named functions from `scripts/coverage.mjs`. Values and coordinates must be finite. No renderer, time easing, material solver or asset is bundled.

| Function | Contract |
| --- | --- |
| `revealAlpha(contentAlpha, aperture, gate)` | Multiplies three coverages in [0,1]. Result is underlayer alpha before foreground occlusion. |
| `halfPlaneCoverage([x,y], {normal, offset, feather})` | Opens the side whose signed distance along the normalized normal is at most offset. Offset and feather use local coordinate units. Feather defaults to zero; otherwise it spans that width centered on the boundary. |
| `rotatingSweep({pivot, phase, startAngle, halfAngle, feather, opposed})` | Build a sampler `(x,y) => coverage` for a radial sector. Supply a local `[x,y]` pivot, phase in cycles and half-angle in radians. |
| `longestClearHold(peaks, {loop})` | Pass a nonempty array of per-frame maximum effect coverages in [0,1]. Return the earliest longest zero run as `{startFrame, frames}` (zero-based) or `null` when every frame is affected. |
| `projectPoint([x,y], [a,b,c,d,e,f])` | Applies the Canvas/SVG affine convention: x'=a*x+c*y+e, y'=b*x+d*y+f. |
| `unprojectPoint(point, transform)` | Recovers local coordinates; rejects a singular or numerically degenerate transform. |

Evaluate coverage in subject coordinates, then project. To inspect a pixel in screen space, unproject it before sampling aperture and gate. Offset is a distance along the unit normal, so multiplying both normal components by a positive constant does not change the boundary. A negative normal reverses the open side.

Define your own aperture function and progress-to-offset mapping from the subject. A hard boundary includes points exactly on the line. Fractional edges need consistent alpha treatment: scale premultiplied RGB with the same mask factor. A bending cover still needs a separate depth/foreground pass; this helper does not calculate its occlusion or shadows.

## Sweep coordinates and reading holds

One phase unit advances a full turn, or a half turn with `opposed: true` for two identical opposite sectors. Negative phases wrap. The axis starts along +x and rotates toward +y, clockwise on a y-down canvas. Add `startAngle` in radians to offset it. The pivot itself returns zero. Cover the singular point with the actual hub or an aperture when visible.

Choose `0 < halfAngle < π/2`. The full angular feather is centered on each edge and may span at most `2 * min(halfAngle, π/2 - halfAngle)`. Its footprint widens with radius. Start angle and feather default to zero and opposed defaults to false. For fine edges, average subpixel samples before export.

By default, a hold ends at the edit boundary. With `loop: true`, join clear tail and head runs up to one cycle. Index wrapped frames modulo the input length. Include even partial effect coverage in the peak for each frame. See [light sweeps](light-sweep.md) for sampling and reading checks.
