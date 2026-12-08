# Material process study

This original 16-second study demonstrates a removable surface layer, a protected finished shape, an inserted component and temporary construction lines. It combines the existing material-event, assembly, registered-overlay and sound-design methods. The subject and timing belong to this exercise; they are not a storyboard for other products.

## Run

Install the repository dependencies and make FFmpeg and a Playwright Chromium available. From the repository root:

```bash
node --test skills/material-event-cinema/scripts/material-removal.test.mjs
node studio/material-process-study/score.mjs dist/material-process-study
node studio/material-process-study/render.mjs
```

The renderer writes `dist/material-process-study/material-process-study.mp4`. Use `--width`, `--height`, `--fps`, `--output` or `--audio` to select delivery settings. `--stills 0,4.5,7.5,10.7,12.5,15` exports inspection frames. `CHROMIUM_PATH` and `MOTION_THREE_ROOT` can select existing local installations; no network fetch is performed by the renderer.

The score writes independent `music.wav` and `material.wav` stems, their `score.wav` mix and a measurement record. The sounds are original deterministic synthesis. This exercise contains no spoken narration. For a narrated film, use the sound skill's voiceover process, generate or record an authorized take, align the actual phrase anchors and listen to the final mix.

## Mechanism

`timing.mjs` defines one removal field and contact event. The protected final surface exists under a temporary skin. The skin uses a shader to remove its visible regions; fragment birth and the sound's density envelope read the matching removal times. Both the visible material and shadow material use the same mask. This is an illustrative surface treatment: it does not cut a watertight solid or validate a manufacturing process.

The inserted component approaches along a declared axis and stops with its cap underside at the housing's top surface. The construction lines use the same scene coordinates as their features and withdraw after their explanatory hold. They contain no fabricated dimensions. The final hold keeps the material itself visible.

The sound score groups dense removal events into a continuous texture and places a separate contact transient at the shared contact time. Its harmonic layer continues through the material and assembly phases. Audio layers retain an explicit ending; file peaks and event alignment are checked separately from listening quality.

## Review scope

Review the encoded frames during removal, the first contact, the overlay interval and the final hold. Check small-screen legibility and the actual audio stream. A successful code test checks ownership and timing; it does not establish artistic quality, physical accuracy or a listening pass. Keep this study separate from approved promotional gallery work until reviewed for that purpose.

The reusable references contain no source footage, original soundtrack, branded subject or copied script. Use the material-process guide to choose a different causal sequence, subject, camera and ending for another brief.
