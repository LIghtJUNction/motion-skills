# 控件与实景联动 · Let a control change the scene

Give a visible control one consequence in the picture. A fader might lift a pool of light behind a paper sculpture. Its position, the illuminated folds and the moving shadow let viewers read the same change at three scales. Use a clean cut if the result is easier to understand without the control. For a real product demo, show verified behavior and distinguish an imagined effect from a feature.

## Build the shot from the back forward

1. Pick two lighting states with the same camera and crop. Match scale, horizon and light direction before animating. Clear any baked-in copy of the object that will move. Keep background motion alive through the hold.
2. Cut out each depth separately. Start with a rough custom mask to exclude unrelated areas. Refine the silhouette with a key, hand matte or roto, preserving open spaces between fine structures. Check it against both a light and a dark backing. Track the matte if the shot moves.
3. Put the moving source, including its soft light, behind the silhouettes. Place a middle layer where it cuts across the path and a nearer one where it overlaps both. Fit the moving object's first position just behind an edge. Match exposure on the receiving surfaces with a local grade. Leave the darkest occluder intact.
4. Isolate the control from its recording or draw it in an original design. Register its endpoints in panel coordinates. Nest the panel behind a near edge to give it a place in the image. Keep the active part of the rail visible. Use a separate hand matte above the control. If a device is in view, corner-pin the assembled screen once to its tracked glass. Restore the bezel, reflections and moving fingers on top.
5. Scrub from rest to first movement, peak, hold and return. A brief pause needs two equal values at different times. Freeze only the driven change. For a recorded drag, follow the actual stops and reversal. Leave the result clear long enough to read after release.

## 在剪映里做一次昼夜切换

把白天和夜晚两段背景对齐，先检查地平线和透视。中景、近景分别抠像，再用自定义蒙版清掉轮廓外的残留。让远处的光源从轮廓后面升起，给前景单独调色，保留暗部层次。

导入自己的控件录屏，裁掉无关区域。亮线条配纯黑底时可以试滤色。需要保留深色面板时，改用透明素材或单独的蒙版。把面板放在两层景物之间，让边缘被遮住，露出滑块的完整行程。

在滑块起动、到顶、离开顶点和回落时打标记。按同一组标记调整夜景不透明度和光源位置。到顶后复制位置关键帧，拉开两帧的时间间隔，背景仍照常播放。打开曲线面板，先试三次方缓入缓出。想走弧线时，让纵向先减速，横向再收住。最后关掉控件层检查一次，避免拼接处露出重影。

## Drive the layers

In a timeline editor, precompose the cutouts and background states separately. Place matching keys on the control, background blend and moving source. Copy the key times first, then set each layer's range. Check an intermediate frame on both passes. Different easing curves can make a perfectly aligned pair of endpoints slip in between.

In Canvas 2D, [scene-control.mjs](../scripts/scene-control.mjs) accepts the current frame of each layer. Use two opaque plates at identical pixel dimensions. Supply transparent foreground images in far-to-near order and an optional full-size hand cutout. The insert has its own dimensions. Its top-left corner moves from `from` to `to` in plate pixels. The context should have ordinary source-over drawing settings without effects.

```js
import { drawControlledScene, readControl } from './scripts/scene-control.mjs';

export function paint(ctx, layers, finger) {
  const value = readControl(finger, [36, 460], [36, 300]);
  drawControlledScene(ctx, {
    ...layers, value, controlAfter: 1,
    from: [80, 420], to: [80, 110],
    control(c, u) {
      c.fillStyle = '#fff';
      c.fillRect(32, 460 - 160 * u, 8, 160 * u);
    }
  });
}
```

`controlAfter: 1` places the panel after the first cutout and before all nearer ones. Omit it to draw above every cutout or use zero to put the panel behind them all. The hand always draws last.

Use one coordinate system for `finger`, `empty` and `full`. The helper projects onto the rail and clamps overshoot. Track the thumb center or subtract the initial finger offset to avoid a jump on contact. For an authored gesture, pass a sampled value directly. For example, use [motionTrack](../../motion-skills/scripts/motion-track.mjs) from the director with `[[0,0],[0.8,1],[1.1,1],[2,0]]` in seconds. The equal keys hold the peak through 1.1 s. Change these sample times to fit the gesture.

`value` in [0,1] sets the alternate plate's opacity and feeds the control callback. The insert's `travel` and `opacity` default to that value. Set `opacity: 1` for a solid object emerging entirely by occlusion. Set `travel: 1 - value` for opposite motion. For an arcing path, set `travel: [value, 1 - (1 - value) ** 3]` to let the rise settle before the lateral motion stops. Use the same progress on both axes for straight travel.

The helper uses the canvas's own blend space. Prepare any color-managed lighting changes and mattes upstream. With `reducedMotion: true` the moving insert is omitted. Keep the control still or replace it with a quiet state change.

## Check the illusion

- At the hardest crossing, inspect adjacent frames at delivery size. Light should pass through a gap and disappear behind its rim. Check for doubled edges, matte chatter and light leaking onto the nearest surface.
- Compare the same control value on the way up and down. The insert must meet the same landmark unless the brief calls for lag. Check that the hand never slips underneath the control.
- Play once muted and hide the control on a second pass. The action should read on the first pass and the scene should still hold together on the second. If a sound helps, place its attack on contact or a visible detent.
