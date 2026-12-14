# Live-action music videos · 实拍 MV

Use inspected, cleared **production footage** and an authorized soundtrack. A private style reference gives no permission to reuse its picture, performance, lyrics or recording. If only the song is available, design or source the missing shots within the brief before declaring footage ready. For an unchanged picture with replacement sound, use the scoring workflow.

## Find the cut in the performance

Listen through once without pictures. Mark a few phrase entries, breaths, held vowels, instrumental replies and the audible tail on the recording's clock. Give each significant change a visual cause. A held note can carry a moving shot past several beats. Save a hard cut for a change in intent, scale or direction. For a different medium, recast the action in real gestures, camera distance, light and physical locations.

Scrub the plates with sound muted. Log usable handles, subject direction, motion peaks, bright edges, faces and empty regions **through time**. Choose an action that changes meaning on a return. For example, a musician may lower a brass instrument and reveal who has been listening. An unrelated mechanical subject may need only the clean cut from a locked wheel to its first free turn. Avoid implying that unrelated people share a real event.

Try a plain cut first. If a gesture reads in distinct poses, try [stepped montage](stepped-montage.md). Replace a pose with a shot of its consequence while keeping the same interval. Keep the simplest treatment that carries the idea.

| Evidence in the plates | Treatment | Reason to cut away |
| --- | --- | --- |
| A curved reflective surface stays readable | Register a moving reflection to its contour. Preserve glints, rim and occluders. | The reflection slips with a blink, focus change or turn. |
| A dark figure separates from a bright field | Let a second moving place show inside the figure. Retain a clean edge and readable gesture. | Background shadows leak through or the pose disappears. |
| Two actions share a direction or rhythm | Align their motion in adjacent panels. Let one action cross the join and take over the frame. | Each panel demands a separate reading task. |
| Color carries an emotional change | Bring one observed color back as the action resolves. Keep exposure stable. | The change obscures skin, product color or factual detail. |

## Build a moving exposure

Decode each shot by its own timestamps. Normalize rotation, crop and color into a common display space. For synchronized clips, the [runtime](runtime.md) accepts a second video and a visibility mask. Use separate decoding for independent timelines. Track in final canvas coordinates. Warp the insert with the surface while preserving its internal movement. Reset tracking and temporal masks at every cut.

For an eye reflection, check the pupil or iris ellipse on open frames, intersect it with the visible lid opening and protect lashes and catchlights. For a silhouette, intersect the soft luminance key with a tracked subject region. Use a hand-shaped or segmented mask where tones overlap. Inspect the matte alone. Feather inside the boundary, smooth in subject coordinates and fade out on lost confidence. Reacquire locally before bringing it back.

[exposure.py](../scripts/exposure.py) takes two registered H × W × 3 uint8 sRGB arrays and normalized H × W masks. It needs NumPy. Convert other transfer functions explicitly. With the technique's `scripts` directory on the Python path, this function composites one dark-subject frame. Measure the two linear luminance thresholds on the shot and hold them steady through it.

```python
from exposure import dark_key, expose

def composite(plate, scene, region, foreground, low, high, mix, confidence, reveal):
    inside = region * dark_key(plate, low, high)
    return expose(plate, scene, inside, protect=foreground,
                  amount=mix * confidence, color=reveal)
```

For a dark oval with a lighter rim, try [tracked reflections](tracked-reflections.md) to align the insert from sparse keys, estimate the moving boundary and hide the reflection on lost tracking. With an existing per-frame track and a registered insert, use the measured center and semiaxes in final pixels and a clockwise angle in radians. The helper draws an inward feather.

```python
from exposure import aperture

opening = aperture(plate, center_xy, radii_xy, angle=rotation)
glints = 1 - dark_key(plate, highlight_start, highlight_peak)
frame = expose(plate, reflection, opening * visible_surface,
               protect=glints, amount=mix * confidence)
```

Mask weights, mix, confidence and reveal range from zero to one. The mix sets transparency, confidence gates it, and reveal restores saturation only in the insert. Keep the base intact outside the mask. To hand off to a full shot, continue the same insert timestamp and match a moving edge through the cut. Remove the overlap if two trajectories fight.

## Direct the words and texture

Listen for a moment when the singer changes their mind. Find the glance, action or pause that carries that shift. Try the passage without decorative type or compositing first. Respect text-free directions and leave instrumental breaks clear. When using cleared lyrics, set the line against the union of moving subject masks over its whole hold. Test the actual glyph bounds at phone size. For expressive lettering, shape the whole line once and reveal ink within those bounds so the line never recenters as words arrive. Map performed syllables to grapheme clusters, keep the phrase readable through a hold, and clear it on a breath. Check the silent cut for distracting motion.

Grade before adding grain. Trial a difficult passage with and without restrained, temporally changing grain under the same delivery budget. Inspect gradients, thin strokes and shadow motion on the encoded copy. Reduce grain before sacrificing contour detail. Keep a clean version where texture adds no meaning.

## Keep a locked song intact

When the brief locks the recording, cut the picture against its full duration including the release. For a zero-start MP4 picture and compatible zero-start AAC track, use the selected audio rate for the movie timescale to avoid millisecond rounding of the last packet. Run from this technique's root with FFmpeg, ffprobe and Python 3.10+.

```bash
rate=$(ffprobe -v error -select_streams a:0 -show_entries stream=sample_rate \
  -of default=nw=1:nk=1 music.m4a)
ffmpeg -n -i picture.mp4 -i music.m4a -map 0:v:0 -map 1:a:0 \
  -c copy -movie_timescale "$rate" -movflags +faststart edit.mp4
python3 scripts/check_audio_copy.py music.m4a edit.mp4
```

For a different track, change both selectors and pass its zero-based audio index via `--index`. Avoid `-shortest`, fades, normalization and forced timestamp shifts. Preserve decoder priming. Resolve offsets or incompatible codecs before claiming an exact copy. [The checker](../scripts/check_audio_copy.py) compares AAC configuration, packet digests, timing and trim metadata in memory. A mismatch needs investigation. A pass covers only the selected audio stream.

Watch the encoded cut at speed and step through occlusions, color changes and joins. Check first and final picture timestamps separately, listen for sync on an early and a late action, and play through the tail. Check a phone-scale export again after compression.

## Example brief

> 用 motion skills 做一支实拍 MV，保留原曲。用排练室现有的素材表现演奏者发现听众的瞬间。先看直切，再试一次跟着铜管转动的倒影。听众出现时让画面停留，给最后一个音留出余韵。
