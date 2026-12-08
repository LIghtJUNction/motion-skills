# Coverage helper

Import the named functions from `scripts/coverage.mjs`. Values and coordinates must be finite. No renderer, time easing, material solver or asset is bundled.

| Function | Contract |
| --- | --- |
| `revealAlpha(contentAlpha, aperture, gate)` | Multiplies three coverages in [0,1]. Result is underlayer alpha before foreground occlusion. |
| `halfPlaneCoverage([x,y], {normal, offset, feather})` | Opens the side whose signed distance along the normalized normal is at most offset. Offset and feather use local coordinate units. Feather defaults to zero; otherwise it spans that width centered on the boundary. |
| `projectPoint([x,y], [a,b,c,d,e,f])` | Applies the Canvas/SVG affine convention: x'=a*x+c*y+e, y'=b*x+d*y+f. |
| `unprojectPoint(point, transform)` | Recovers local coordinates; rejects a singular or numerically degenerate transform. |

Evaluate coverage in subject coordinates, then project. To inspect a pixel in screen space, unproject it before sampling aperture and gate. Offset is a distance along the unit normal, so multiplying both normal components by a positive constant does not change the boundary. A negative normal reverses the open side.

Define your own aperture function and progress-to-offset mapping from the subject. A hard boundary includes points exactly on the line. Fractional edges need consistent alpha treatment: scale premultiplied RGB with the same mask factor. A bending cover still needs a separate depth/foreground pass; this helper does not calculate its occlusion or shadows.
