# 潮汐天穹 · Tidal Vault

水面先映出一条蝠鲼。镜头升高，才看清它在空中游。翼尖擦过水面，圆形波纹留在原地，光点跟着它穿过拱门。最后一个圆来自日食。

This 24-second study tests the director's [surreal geometry workflow](../../skills/motion-skills/references/surreal-geometry.md). Three shots follow one continuous trajectory. The first follows a reflection, the second passes under a wing, and the third lets the animal swim away into the light.

## Run

From this directory on a little-endian Linux machine, use GNU Make, Bash and a C++17 compiler with OpenMP. The film uses Embree 4 development headers and library, FFmpeg with libx264 and AAC, and Python 3.10+ with NumPy and SciPy. The independent model export uses Blender 4.3 and its bundled Python.

| Target | Result under `../../dist/tidal-vault/` |
| --- | --- |
| `make check` | Check the swimming cycle, surface entries and sampled camera clearances without rendering. |
| `make preview` | Inspect a contact sheet sampled once a second. |
| `make film` | Render 720 frames directly into a 1920 × 1080, 30 fps MP4 with an original stereo score. |
| `make study` | Build the editable hero model and a 96-frame, 24 fps loop in a separate Blender studio. |

Use `make film OMP_NUM_THREADS=4` to set the OpenMP thread count. The model and geometry checks can run without Embree. To inspect a single shot after building the preview, pipe the renderer's RGB24 output to FFmpeg. Arguments are width, height, frames per second, zero-based first frame, frame count and samples per pixel.

```bash
../../dist/tidal-vault/render 1280 720 30 218 1 4 | \
  ffmpeg -f rawvideo -pixel_format rgb24 -video_size 1280x720 -i pipe:0 \
  -frames:v 1 ../../dist/tidal-vault/contact.png
```

## Change the shot

- **Shape** — [manta.h](manta.h) integrates bend angles along each wing and attaches trim to the deformed surface. Edit the paint in undeformed coordinates. The same topology drives every pose.
- **Flight** — [world.h](world.h) defines the Y-up flight path, banks, school, stonework and procedural sky. [camera.h](camera.h) holds the camera paths and cuts at 10 and 15 seconds. One unit represents a metre.
- **Contact** — The [entry sampler](../../skills/motion-skills/scripts/surface-events.h) locates each tip crossing. [film.cpp](film.cpp) uses those world positions for expanding rings and falling spray. Its `--contacts` mode sends time and screen pan to [score.py](score.py). The test doubles the sampling rate to catch unstable timings.
- **Light** — Embree traces triangle hits, sun visibility and a reflected ray from the water. The sky and distant ridges are procedural environment textures. Waves perturb the reflecting normal. The wake, spray and bioluminescence are authored effects. Camera checks sample the geometry and do not guarantee continuous collision clearance.
- **Model** — [model.cpp](model.cpp) samples 32 phases of a four-second stroke. [export_blend.py](export_blend.py) welds coincident poles, corrects winding and builds a cyclic shape-key animation with five materials. The Blender file has its own studio, camera and lights. Use the C++ renderer for the full film.
