# Photograph a moving water surface

Fill the frame with water when the brief says “只展示水”. Pick one feature to follow, such as a glint breaking across two crests or sunlight gathering on a submerged surface. Keep the horizon, fixtures, titles and props out of view. Let the change in light reveal the shape.

Use this method for unbroken ripples and small swells. A single height per horizontal position cannot describe an overturning crest, entrained air, a pouring stream or separate drops. For those, use inspected footage or a free-surface simulation with the required topology. For evidence of an actual place or event, use verified footage and identify any reconstruction.

## Make a short proof

Run from the resolved `scientific-macro-cinema` package root. The [launcher](../scripts/render-water.sh) needs Bash, a C++17 compiler with OpenMP, single-precision FFTW 3 with headers, FFmpeg with libx264 and ffprobe. The optional [synthesized ambience](../scripts/water_ambience.py) needs Python 3, NumPy and SciPy. Choose an existing output directory and a fresh filename.

```bash
bash scripts/render-water.sh all /tmp/water-proof.mp4 --proof
bash scripts/render-water.sh shoal /tmp/shallows.mp4
bash scripts/render-water.sh all /tmp/water-study.mp4 --sound
```

The proof renders one second per view at 640 × 360 with one shutter sample. The production setting renders six seconds per view at 1920 × 1080, 30 fps, four shutter samples. Use a single view when it carries the study. The three views are separate lighting setups. They do not depict a continuous camera move or the passage of a day.

| View | Question for the shot | Look for |
| --- | --- | --- |
| `silver` | Which face of the wave catches the sky? | A near ridge hides part of a distant reflection. Fine ripples interrupt the broad streak. |
| `shoal` | Where does transmitted light go? | Sunlight concentrates into moving bands on a fixed bed. The camera sees those bands through the same moving interface. |
| `amber` | When does a glint appear sharp? | The narrow reflection breaks into separate glints as the facets turn. Its blur varies with distance to the focus plane. |

## Build a different shot

1. **Establish scale and time.** Edit `settings` in the [renderer](../scripts/water.cpp). Use metres with Y up and Z forward. Set the patch width larger than the visible footprint. Set mean depth, dominant wavelength, target RMS slope, short-wave gain, direction in radians and model seconds per display second. Start at a speed of 1 for real time. The studies use 0.33, 0.42 and 0.29 respectively. For reduced motion, lower the slope, fix the lens and keep one angle.
2. **Keep the waves continuous.** Seed the directional spectrum once. At model time `1.8 + speed × displaySeconds`, advance each mode with `ω² = (9.81 k + 0.000072 k³) tanh(k depth)`, where `k = 2π / wavelength`. Recover height and a displacement potential by inverse FFT. Derive normals after sharpening the crests. A detail layer with an unrelated clock will slide over the ridges.
3. **Place the surrounding light.** Keep the sky fixed in world space. Compute the viewing angle at the displaced surface. Use dielectric Fresnel reflection with air and water indices 1 and 1.333. A flat face viewed straight down reflects about 2% at the interface. At a grazing angle reflection dominates. Inspect this change before grading.
4. **Trace both paths in shallow water.** Refract incoming sunlight through each cell and deposit its transmitted flux on the bed. Follow the refracted camera ray to that bed, sampling the same light map. Attenuate each color channel with distance through the water. A stationary patch on the bed should appear to bend as waves pass. Keep its coordinates fixed.
5. **Set the lens last.** In `camera`, fix translation and focus for a control shot. Move the focal plane only to separate a particular ridge. The low cameras resolve nearer crests first and integrate three vertical samples per pixel. Average light during a 180° shutter before tone mapping. Inspect the narrowest highlight at final size.
6. **Keep sound local to the scene.** Use silence or a continuous low water bed. The optional track models wash, sloshes and bubble resonances. It has no measured synchronization to individual crests. For a visible impact, align a separate sound to the contact event. Check the mix in mono and at low volume.

The renderer uses an authored spectrum, a first-order displacement, an analytic sky, an approximate deep-water return, a flat shallow receiver and a depth-dependent disk filter. The shallow extinction coefficients are artistic choices. Treat the result as a rendered study. Avoid claims of field capture, measured water composition or a calibrated fluid simulation.

## Inspect failures before extending the take

| Symptom | Isolate and correct |
| --- | --- |
| Water reads like polished metal | Check the reflected environment, low-angle exposure and transmitted contribution. Turn off defocus to examine slope detail. |
| Bright seams crawl along a crest | Inspect consecutive frames at 1:1. Compare one and four shutter samples, then increase spatial sampling across the narrow reflection. Check the encoded copy for clipping. |
| Light looks painted onto the water | Freeze the surface. Move the camera alone and track a feature on the receiver. Then freeze the camera and let the wave move. Rebuild both ray paths if they move together as one texture. |
| Obvious repetition or jumping | Increase the world patch and grid resolution together. Keep the seed fixed, advance physical time and compare a direct seek with sequential output. |
| Heavy blur hides the subject | Cut the aperture radius and place focus on the moving crest. Check the nearest occlusion for foreground color bleeding into the background. |

For a precise seek, compile outside the package. Use `VIEW WIDTH HEIGHT FPS FIRST COUNT SAMPLES`. Frames are zero-based, dimensions are landscape or square, and standard output is a stream of binary PPM images. Keep the same build and seed for comparisons. The self-check covers Fresnel limits, refraction, dispersion, flux on a flat and rippled bed, and a repeat seek.

```bash
g++ -std=c++17 -O3 -fopenmp -fno-math-errno scripts/water.cpp -lfftw3f -o /tmp/water
/tmp/water --check
/tmp/water amber 1920 1080 30 75 1 4 > /tmp/crest.ppm
```

Inspect the decoded frames across each cut and play the full export at normal speed. Keep model tests, frame inspection, playback and listening results separate. The [MIT wave notes](https://web.mit.edu/fluids-modules/waves/www/material/chap-3.pdf) cover dispersion. [Physically Based Rendering](https://pbr-book.org/3ed-2018/Reflection_Models/Specular_Reflection_and_Transmission) describes the optical boundary.
