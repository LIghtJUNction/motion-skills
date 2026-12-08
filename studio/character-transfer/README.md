# Character transfer study

A twelve-second, deterministic Canvas film tests one original robot in two different physical tasks. The first shot transfers a planted pot between greenhouse pedestals. The second places the same robot on a gently moving maintenance platform while both hands turn a valve fixed to the room. Fluid begins moving after the valve opens.

The film uses one shared robot drawing, constant limb lengths, solved elbows and knees, explicit support anchors, a captured rigid pot attachment, world-space valve grips, contact shadows, and foreground layers. The original character has a warm-white shell, dark faceplate, orange anatomical-left ear (screen-right in the frontal view), orange chest badge, and short offset antenna. These identifying parts remain the same in both shots.

This is an authored demonstration of two action sequences. It is not a generator for arbitrary characters, environments, or actions. The reusable contact calculations live in the skill; this folder supplies concrete staging, geometry, poses, timing, and rendering.

## Render

From the repository root:

```sh
node tools/render.mjs --scene studio/character-transfer/scene.mjs --duration 12 --fps 30 --width 1280 --height 720 --output dist/character-transfer/character-performance.mp4
```

The renderer accepts `render(ctx, seconds, width, height, plan)`. Every frame is evaluated directly from time; sequential playback is unnecessary. The image contains no captions, dashboard, or flashing effects. It has no audio track.

## Action timing

| Global time | Action | Contact rule |
| --- | --- | --- |
| 0.65–1.30 s | Reach for pot | Hands approach; pot remains on source pedestal. |
| 1.30–1.65 s | Establish grip | Both palms reach fixed pot anchors before lifting. |
| 1.65–2.25 s | Lift | Captured rigid attachment carries the pot; both wrists follow its anchors. |
| 2.25–3.45 s | Carry across | Pot clears both pedestals; feet remain planted. |
| 3.45–4.25 s | Lower | Pot approaches the destination support. |
| 4.25–4.45 s | Transfer support | Destination supports the pot while hands remain attached. |
| 4.45–5.10 s | Release | Pot stays at destination while hands retract. |
| 6.65–7.25 s | Reach for valve | The feet follow the moving platform; hands approach a fixed-world target. |
| 7.25–7.65 s | Establish grip | Both palms reach opposing wheel anchors. |
| 7.65–9.80 s | Turn | Hands follow the rigid rotating wheel; the platform continues moving. |
| After wheel rotation passes 0.25 radians | Start flow | Flow intensity depends on valve opening, not an independent decorative timer. |
| 9.80–10.35 s | Hold open | Wheel stays open; flow continues. |
| 10.35–11.60 s | Release | Hands leave the stationary open wheel and finish in a clear open pose. |

## Inspection interface

`sampleScene(seconds)` returns actual solved `arms[i].end`, `legs[i].end`, and `actualFeet[i]` separately from the requested `hands`, `ankles`, and `feet` targets. It also returns the body pose, moving support pose, pot pose, wheel angle, action name, grip state, and flow intensity.

`inspectContacts(fps)` measures only the locked contact intervals. Foot measurements compare solved sole positions against anchors in the moving support's local coordinates. Hand measurements compare solved wrist endpoints against the pot or wheel anchors. The units are design pixels in a 1440 × 900 drawing coordinate system; the render scales uniformly to the requested output size.

These measurements cover endpoint placement and slip. Visual review must still inspect silhouettes, finger overlap, depth order, lighting, release readability, and normal-speed action. They are not measurements of three-dimensional collision, joint torque, or real-world biomechanics.

## Review evidence

The [review record](review.json) identifies the encoded candidate, passing contact and routing tests, inspected frame sequences, and remaining review limits. Normal-speed playback has not been reviewed; the film is delivered as an authored motion study.
