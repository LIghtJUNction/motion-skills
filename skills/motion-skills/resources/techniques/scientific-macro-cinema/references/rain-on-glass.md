# Film rain on glass

Use a wet window when the viewer should feel sheltered or discover something beyond the glass. Establish one bright feature in the distance. Follow it in a bead, across the wet pane and finally in the clear view. A moving plate lets the same feature travel through each droplet. Keep the window fixed relative to the lens.

## Choose the view

- **Station window** — Track a passing carriage light inside a pinned drop. Let it meet a moving bead. Keep the focus close and omit the blade.
- **Driver's view** — Start with an indistinct light. Sweep the water away and pull focus as the blade returns. Let the next few impacts land before cutting.
- **Coastal storm** — Use a moving sea plate or reserve open water below the rocks for procedural waves. Place a beacon on an actual fixture and check the reflection as its beam crosses the camera. Leave a quiet interval between lightning and thunder. Pick the cue times for this view.

For a water surface without glass, use [water surface production](water-surface.md). For a wave hitting the lens, detached spray, or a camera moving around a curved windshield, use a free-surface or geometry-based shot with the appropriate depth and occlusion. For reduced motion, hold focus, lower rain density and omit the sweep and flashes.

## Render a short test

Run [the launcher](../scripts/render-rain.py) from this technique's package root with Python 3, G++ with C++17 and OpenMP, FFmpeg with libx264, and ffprobe. [Sound](../scripts/rain_ambience.py) additionally needs NumPy and SciPy. Use locally available, authorized material and fresh output paths. No plate is bundled.

```bash
python3 scripts/render-rain.py station.mp4 beads.mp4 --seconds 3 --width 640 --rain 0.65
python3 scripts/render-rain.py road.mp4 clear.mp4 --seconds 5 --wipe 1.2 --rack 1.65 --sound
python3 scripts/render-rain.py coast.mp4 storm.mp4 --seconds 8 --width 1920 \
  --beacon 0.62 0.41 --waterline 0.71 --wipe 1.8 --flash 4.2 --bolt 0.34 0.67 \
  --distance 515 --seed 83 --sound
```

Provide a still or a video. The launcher fills a 16:9 frame, crops centrally and holds the last frame if the source ends early. Use a still only when a stationary background is credible. Inspect the crop and retarget coordinates before rendering. Input audio is dropped. The default MP4 is silent. Use `--sound` to add synthesized stereo rain, matching blade sounds and delayed thunder. For a separate 48 kHz WAV pass the same duration, seed, wipe, flash and distance to `python3 scripts/rain_ambience.py mix.wav`.

| Control | Direction |
| --- | --- |
| `--seconds`, `--fps`, `--width` | Choose 1–60 seconds and 12–60 integer fps with a whole frame count. Widths are 640, 960, 1280 and 1920. Defaults are 6 seconds, 24 fps and 960 pixels. |
| `--rain`, `--seed` | Set visual impact density from 0 to 2. Use 0 as a dry control and 1 as a starting point. Hold the seed fixed when changing focus or lighting. |
| `--wipe T`, `--rack T` | Use seconds from frame zero. The optional blade goes out for 0.66 s, pauses 0.10 s and returns for 0.72 s. Focus pulls from glass to distance over 1.42 s starting at the wipe time or at an independent rack cue. Omit both to keep the glass sharp. |
| `--beacon X Y`, `--waterline Y` | Measure fractional positions in the cropped view from the top left. The optional beacon rotates. Add the waterline only over unobstructed open water. The default adds glints over the source. For a still, add `--waves` to render open water below a waterline strictly inside the frame. Keep piers, boats and the shoreline above it. |
| `--flash T`, `--bolt X Y`, `--distance M` | The flash relights the view. The optional bolt ends at the nominated point. Use metres for the sound delay, approximately M / 343 seconds. Allow time for the arrival and tail. Omit both visual cues for a flash-free take. |

When `--waves` is enabled, a fixed set of directional waves advances at gravity-wave frequencies. Trace from near to far so a close crest can hide a distant glint. Use the same slopes for sky, beacon and bolt reflections. The shader models a dark, distant sea. It does not preserve objects below the waterline.

## Check the mechanism

The [renderer](../scripts/rain.cpp) advances beads on a flat pane at 96 steps per second. A varying pinning threshold delays sliding. Contact combines approximate volumes. Fast beads stretch and shed a fading track. A swept arc clears the same state that shades the glass. The separate rain bed follows overall conditions and does not synchronize individual taps to every bead.

1. Inspect a lit bead at delivery size. Its surface slope should invert a recognizable patch of the current scene. A blurred duplicate of the whole frame inside every bead loses this detail. Use water index 1.333 and linear light. Keep a sharp copy of the environment for refraction while defocusing the distance.
2. Follow one merge through adjacent frames. A bead should gather smaller neighbours, accelerate and leave a narrowing wake. For an abrupt reset, check simulation time and seed. Render from frame zero before trimming a later interval.
3. Inspect both directions of the blade. Compare the wet side, cleared side and first returning drops. Tie contact, swept area, shutter blur and sound to one sweep clock. Avoid clearing the entire frame at once.
4. Check small bright lamps during the focus pull. Limit the specular energy subtracted by the foreground before blurring it. A black ring surrounding a point source signals an error in compositing.
5. Inspect the final MP4 with sound, including mono playback. Treat the height field, two-plane aperture, off-frame illumination and weather as visual approximations. Keep long-exposure streaks, distant clouds and breaking waves in a moving plate when their motion matters.
