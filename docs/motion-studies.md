# Archived motion studies — rejected visual direction

[中文](motion-studies.zh-CN.md) · [Collection guide](guide.md)

## Curation status: rejected

On 2026-12-08, the user explicitly rejected the collection on this page: “现在这个是最丑的” (“this is now the ugliest”). It has been removed from the README showcase. The recordings and source remain available as archived technical studies. See the [visual review and redesign requirements](motion-studies-critique.zh-CN.md).

This feedback applies to the collection's presentation. The previous technical checks below are production records; they do not establish aesthetic approval. Any new showcase version requires redesigned imagery and a new review.

These archived studies demonstrate reusable production methods through six authored applications. Each film has a new score built from its own event timeline. The graphics and synthesized sound are illustrative; they make no recorded-product or physical-simulation claim.

| Study | Watch with sound | Production mechanism | Arrangement |
| --- | --- | --- | --- |
| Gesture and response · 12 s | [MP4](https://github.com/LIghtJUNction/motion-skills/releases/download/motion-studies-2026-12-08/gesture.mp4) | Independent luminous paths, then a continuous control and persistent contact field | Sparse plucked motif, selected contact accents, quieter material friction |
| Identity through representation · 24 s | [MP4](https://github.com/LIghtJUNction/motion-skills/releases/download/motion-studies-2026-12-08/representation.mp4) | Contour samples become a radial signature; records become dots and computed count groups | Two restrained musical phrases with space while labels and results are read |
| A material event · 16 s | [MP4](https://github.com/LIghtJUNction/motion-skills/releases/download/motion-studies-2026-12-08/material.mp4) | A tensioned ribbon and a radial shell each prepare, release and disperse | Sustained harmonic space, selective release body and a long textured tail |

## Inspect the underlying methods

- [Abstract Field Sculpture](../skills/abstract-field-sculpture/SKILL.md) now includes mapped gesture inputs, persistent history and continuous control response.
- [Representation Flow](../skills/representation-flow/SKILL.md) preserves item correspondence and explicit split/merge membership across encodings.
- [Material Event Cinema](../skills/material-event-cinema/SKILL.md) directs one complete material transformation and coherent fragment detachment.
- [Motion Soundtrack](../skills/motion-soundtrack/SKILL.md) renders original music/effects stems from authored notes, meaningful events and deliberate rests.

The director carries these methods offline. Update the single installed `motion-skills` package through the [installation workflow](guide.md#install-the-director); child packages do not need additional global registration.

## Reproduce and edit

The linked films retain their archived scores. Current renders follow the gestures with friction, let one phrase span a group of arrivals and give the shell a damped impact. The earlier score source is preserved at commit `65dc636`.

Run from the repository with its renderer dependencies installed:

```bash
npm run render:studies
```

Outputs appear under `dist/motion-studies/`: the three MP4s, original score JSON, shared production plans, music/effects/mix WAVs, mastered WAVs and delivery reports. `-- --only gesture`, `representation` or `material` renders a single study. The command measures the source mix, applies two-pass loudness normalization and remeasures the AAC delivery. The example target is −18 LUFS with a −2 dBTP ceiling, chosen for these studies.

Edit the [score arrangements](../studio/motion-studies-scores.mjs) and the scene modules for [gesture](../studio/gesture-material-study.mjs), [representation](../studio/representation-study.mjs) or [material](../studio/material-event-study.mjs). Scene event exports supply the sound clock; each new subject needs its own visual argument and arrangement.

## Review scope

Targeted checks cover input-coordinate mapping, persistent histories, representation identity, aggregation, fragment continuity, sound timing, PCM statistics and music-only ducking. The complete encoded films were sampled across their timelines and inspected at transition boundaries. Each MP4 contains 48 kHz stereo AAC and matches the intended duration; measured encoded loudness is approximately −18 LUFS. Signal measurements and visual inspection are complete; perceptual listening remains a separate review.

The former README preview is retained with the archived release. The collection is excluded from the showcase. Generated media belongs in the [release](https://github.com/LIghtJUNction/motion-skills/releases/tag/motion-studies-2026-12-08); editable code, skill instructions and neutral vectors stay in Git.
