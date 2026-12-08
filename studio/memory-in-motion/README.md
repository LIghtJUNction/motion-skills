# MEMORY / IN MOTION

A 40-second Motion Skills film about RAM, VRAM and swap. A cut-corner data page changes slots, becomes an image, moves into layered storage and returns through a delayed trail.

## Rebuild

The complete source archive supplied with the media release contains the two OFL font inputs expected in `assets/`. Place those font files beside the included license notices. The repository root provides the Canvas dependency. Python needs NumPy and SciPy; video encoding uses FFmpeg.

```bash
npm install
python3 -m pip install numpy scipy
node studio/memory-in-motion/make-plan.mjs
python3 studio/memory-in-motion/audio/compose_score.py
node studio/memory-in-motion/render.mjs
```

The film is 1920 × 1080, 60 fps and 40 seconds. Its 144 BPM original synthesized score and picture share `plan.json` events. Scene and geometry code are deterministic and seekable.

## Direction

RAM uses page exchanges and opening space. VRAM uses continuous and sampled image representations. Swap uses storage layers, retrieval and time echoes. The edit is illustrative, with no measured hardware capacity, bandwidth or latency claims. It does not depict a fixed RAM → VRAM → swap route.

Production combines Motion Skills, Fable Promo, Representation Flow, Palette-led Montage, Soft Type Reveals, Motion Sound Design and Motion Soundtrack. Encoded frames, transitions, stream properties and audio levels were checked; full-speed perceptual playback and full-mix listening remain pending. The user subsequently authorized publication of this existing film.
