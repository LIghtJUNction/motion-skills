# Tracked reflections · 倒影跟踪

Use this for a dark oval with a distinct lighter surround, such as a moving glass lens. Decide what the reflection lets us see before its subject enters the frame. If the viewer cannot read the reflected action at delivery size, cut to a closer view.

[reflection.py](../scripts/reflection.py) fits the center and semiaxes near sparse manual guides. It samples luminance across the rim, discounts inconsistent edges and checks the fit at intermediate angles. It returns a confidence weight based on how much of the rim agrees. Each frame starts from the guide, so one miss cannot drag later frames off target.

## Mark the shot

- Mark centers and **radii** in final output pixels after scaling and cropping. Pixel centers start at (0, 0) in the top left. Key clockwise rotation in radians, unwrapped across turns. A circle alone cannot reveal its rotation.
- Use a separate key map for each shot. Keys use zero-based output frame numbers. Interpolation stops at a `None` key and outside a marked interval. For a blink, key the last visible frame, one hidden frame and the first visible frame after it.
- For foreground objects, prepare a synchronized grayscale visibility clip. White allows the effect and black preserves the plate. Keep both sides of the rim visible to the tracker wherever unobstructed. A mask cropped to just the dark interior erases the edge evidence. For a clean shot, omit the mask.
- Pick `search` in pixels from the expected guide error, between one pixel and half the smaller radius. Use extra keys for faster movement. Set `contrast` from a visible dark-to-light rise in linear luminance across two pixels. Weak, one-sided or out-of-range fits leave the plate untouched.

## Render a local test

Save the following Python as `work/shot.py`. The example follows a small inspection lens for a single shot. Replace its coordinates and timing with your measurements. Prepare the insert in its intended viewing direction. The sampler follows the keyed rotation and preserves its own internal motion.

```python
import numpy as np
from reflection import Oval, guide_at, reflect, track_rim

SHOTS = {0: {0: Oval(190, 182, 76, 58, -0.18),
             47: Oval(430, 155, 92, 67, 0.24)}}

def process_frame(frame, index, time, context):
    h, w = context["height"], context["width"]
    plate = np.frombuffer(frame, np.uint8).reshape(h, w, 3)
    insert = np.frombuffer(context["insert"], np.uint8).reshape(h, w, 3)
    visible = None
    if "visibility" in context:
        gray = np.frombuffer(context["visibility"], np.uint8).reshape(h, w)
        visible = gray.astype(np.float32) / 255
    guide = guide_at(SHOTS.get(context["shot_index"], {}), index)
    fit, confidence = track_rim(plate, guide, search=7, contrast=0.13, visible=visible)
    return reflect(plate, insert, fit, visible=visible, amount=0.68 * confidence,
                   highlights=(0.22, 0.62), curvature=0.35).tobytes()
```

Run with Python 3.10+, NumPy, FFmpeg and ffprobe from the technique root. Align the inputs to the same clock before rendering. The [runtime](runtime.md) applies the same start and duration to all clips.

```bash
python3 -B scripts/render-video.py work/plate.mp4 --insert work/scene.mp4 \
  --visibility work/clear.mkv --recipe work/shot.py --output work/study.mp4 \
  --width 640 --height 360 --fps 24 --duration 2 --audio omit
```

The insert fills the oval by a center crop. Set `curvature` to zero for a flat aperture or increase it toward one for an illustrative bow. This is a radial warp. It cannot recover the surrounding scene or determine optical surface shape. The two `highlights` values mark where linear luminance begins and finishes protecting the original glints. For a small reflection, soften fine detail in the insert before downsampling to prevent shimmer.

## Review the handoff

Watch the encoded edge through a turn, a partial cover and the first frame after a full obstruction. Check a fixed landmark in the insert against the moving rim. Compare glints and passing objects against the untouched plate. Look for accidental pulsing as confidence changes. Correct the guide or mask where needed. To isolate a loss of tracking, inspect `fit` and `confidence` locally.

A rolling wheel might need a separate angle key for its markings. A deforming silhouette needs a shaped matte. For multiple competing rims, a weak boundary or an object that leaves view, use a reviewed external track, a manual composite or a clean cut. For a locked recording, finish picture first and [verify the final audio](live-action-mv.md#keep-a-locked-song-intact).
