# Identity, geometry and API

## Selection before motion

Represent candidates as an ordered array of `{id, label}` records. Require unique IDs and a chosen ID present in that array. Keep presentation data keyed by the same IDs. A renderer may add glyphs, material samples or explanatory geometry without changing the identity contract.

Treat preview and commitment separately. The nearest candidate can provide a temporary label during travel. Commit the declared chosen ID only when the track reaches its final index. After commitment, every dependent view consumes that ID rather than recomputing a new choice from screen position.

## Helper

Import `createSelectionReel` from `../scripts/selection-reel.mjs`. It returns a pure function `sample(seconds)`. Repeated, backward and out-of-order samples have the same result; no animation state accumulates.

```js
const sample = createSelectionReel({
  items: [{id: 'first', label: 'First'}, {id: 'second', label: 'Second'}],
  selectedId: 'second',
  fromIndex: 0,
  axis: 'y',
  origin: [240, 320],
  destination: [720, 320],
  pitch: 96,
  visibleRadius: 2.5,
  targetScale: 1.8,
  timing: {start: 0.5, settle: 2.5, transfer: 3.3, end: 4.1},
  reducedMotion: false,
});
const state = sample(3.6);
```

Coordinates and pitch use the caller's drawing units; angles are not part of this helper. `axis` is `x` or `y`. `visibleRadius` is a positive distance in candidate slots. All four times are seconds, ordered `start < settle <= transfer < end`. `fromIndex` is an integer index. `targetScale` is a positive dimensionless multiplier relative to the token's aperture size. The helper does not wrap candidates or model an endless reel.

| Returned field | Meaning |
| --- | --- |
| `phase` | `explore`, `settled`, `transfer` or `used`. |
| `position` | Continuous candidate index; exactly the chosen index after settling. |
| `preview` | `{id, label, opacity}` for the nearest candidate; opacity drops between candidates. |
| `selectedId` | `null` during exploration, then the committed stable ID. |
| `items` | Candidate `{id, label, x, y, scale, opacity, visible}` poses. The chosen one becomes invisible when transfer owns it. |
| `hero` | `null` before transfer, then `{id, label, x, y, scale, progress}` for the same chosen candidate. |

Draw each visible `items` record once. Draw `hero` once when present, using the same content renderer. Use `preview.opacity` only for the preview label, never as evidence of selection. Start a destination explanation from `phase === 'used'` or a later authored event.

## Continuity

The track uses a quintic easing curve with zero first and second derivatives at its endpoints. Each reel item occupies `origin + axis * (index - position) * pitch`. A candidate exactly at the aperture has scale and opacity equal to one.

At `transfer`, the chosen item is removed from the reel and `hero` starts at `origin`, scale one. The transfer uses the same quintic curve to reach `destination` and `targetScale`. The destination pose remains exact after `end`. This contract prevents a changed parent transform from moving an otherwise identical icon at handoff.

The helper returns only a straight transfer path. If a curved path serves the subject, derive it in the project and match its endpoint positions and velocities. Do not claim that the straight helper offers path controls or physical inertia.

## Timing and interruption limits

The configuration represents one predetermined choice. For a real interactive selector, supply the application's actual chosen ID and construct a new transition from the currently displayed pose when a user interrupts. This helper does not accept live input, arbitrate concurrent events or decide which candidate is correct.

The helper does not infer reading time or force every intermediate label to be readable. If viewers must inspect every choice, add separately timed stops or use a simultaneous comparison. A rapid sweep should communicate the existence of alternatives, followed by a clear final choice.

## Reduced motion and delivery

In reduced-motion mode the chosen candidate is visible at the aperture from the beginning and becomes committed at `settle`. At `transfer`, ownership switches directly to the destination. Add a restrained editorial fade if required; retain the fixed poses and same final state.

Clip only reel candidates. Keep enough space for glyph overshoot, accents and any blur kernel. Render the selected content sharply, inspect a small encoded preview, and adjust stroke size and spacing for the actual output. Neighbor scale and opacity are focus cues, not claims about candidate importance or quality.
