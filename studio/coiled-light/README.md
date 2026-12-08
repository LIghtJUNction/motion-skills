# Coiled Light

A 36-second Motion Skills film about composing shape, surface, light and sound into one material identity. The sculpture has three interleaved folded leaves, a recessed illuminated cavity and mineral grains attached to persistent surface coordinates.

The material passages have no recurring technique labels. Typography appears only in the final brand composition.

The geometry is an authored abstraction. Its deformation is controlled parametrically; no physical growth or fluid simulation is claimed.

## Production

| Stage | Actual implementation |
| --- | --- |
| Surface | A continuous parameterized mesh with a rounded fold, physical edge thickness, tapered ends and an unfolding outer margin |
| Coating | Geometry Nodes instances, persistent grain IDs, deformed surface normals and a controlled coating arrival |
| Photography | Cycles, area lights, a physical scene scale and a focus target on the material |
| Camera | Micro-detail, scale reveal, an oblique material inspection, unfolding and an asymmetric wordmark composition |
| Sound | Original Csound orchestra: air, harmonic texture, low pulses and struck mineral modes, retained as four stereo stems |
| Finishing | Space Grotesk typography, shared reading intervals, FFmpeg H.264/AAC encoding |

`plan.json` supplies the shot boundaries, semantic events, output contract and text intervals. Both the scene and score read that file. Music also contains its own authored notes and rests; a plan is a clock, not a composition generator.

The production was rendered with Blender 5.3.0, Cycles and an RTX 4060 Laptop GPU through OptiX. The final picture uses 1920 × 1080, 24 fps and 48 maximum path samples with adaptive sampling and denoising. Sampling settings are part of the reproduction record, not an aesthetic score.

## Reproduce

Install Blender with Cycles, FFmpeg, Csound 6.18 or later, and Python with NumPy, SciPy and fontTools. Blender supplies its own Python and NumPy. An OptiX device is the default explicit render choice; use `--device CPU` when that is the intended route.

```bash
python3 studio/coiled-light/render.py --output dist/coiled-light --device OPTIX
python3 studio/coiled-light/soundtrack.py --output dist/coiled-light/audio --csound csound
python3 studio/coiled-light/compose.py \
  --video dist/coiled-light/coiled-light-picture.mp4 \
  --audio dist/coiled-light/audio/coiled-light-score.wav \
  --output dist/coiled-light/motion-skills-coiled-light.mp4
```

The finishing tool downloads Space Grotesk from the Google Fonts repository only when the requested font directory lacks it. Pass `--font-dir` to reuse prepared files. Its SIL Open Font License is retained in [the shared font license](../showreel/SpaceGrotesk-OFL.txt).

To inspect the encoded film against its declared contract:

```bash
node skills/motion-skills/scripts/inspect-delivery.mjs \
  --video dist/coiled-light/motion-skills-coiled-light.mp4 \
  --plan studio/coiled-light/plan.json \
  --out dist/coiled-light/inspection
```

Generated frames, the editable geometry snapshot, audio stems and encoded media belong in `dist/` or the chosen delivery location. They are excluded from Git history. The scene source reconstructs the animated geometry; the saved `.blend` contains the editable scene state at its saved frame.

## Reusable methods

- [Coiled surfaces and attached microcrystals](../../skills/scientific-macro-cinema/references/coiled-microcrystal-surfaces.md): geometry, attachment, light and focus relationships.
- [Production tool selection](../../skills/motion-skills/references/tool-selection.md): inspect capabilities, call suitable tools and judge difficult rendered evidence.
- [Scientific Macro Cinema](../../skills/scientific-macro-cinema/SKILL.md): optical appearance and scale.
- [Motion Sound Design](../../skills/motion-sound-design/SKILL.md): foreground, cues, stems and separate listening review.

The film's colors, sculptural subject and shot order belong to this production. Reuse the construction methods while designing a new subject and argument for another brief.

## Review record

The four Csound stems and master were rendered successfully. The master measured −16.04 LUFS and −1.91 dBTP; a separate AAC 320 kbit/s check measured −16.06 LUFS and −1.89 dBTP. The last 0.1 seconds measured −77.75 dBFS RMS, preserving the complete tail. Final-film measurements belong in the delivery record after muxing.

Encoded-frame inspection, normal-speed playback and heard audio review are separate scopes. The production environment supports frame inspection and signal measurement; complete listening must be recorded only when actually performed. Human aesthetic acceptance is not inferred from a successful render, a tool name or an automated check.
