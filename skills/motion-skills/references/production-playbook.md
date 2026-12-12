# Production playbook / 制作手册

Use this reference after choosing the communication goal and visual direction. Select only the production problem that needs work. These additions extend existing methods; they do not register extra skills, select a default style or require new software. [中文入口](production-playbook.zh-CN.md).

## Choose a passage to improve

| Need | First decision and practical method | Detailed method |
| --- | --- | --- |
| Abrupt ending | Check when the consequence first becomes visible and compare the cut with and without its reaction. | [Short film review](short-film.md) |
| Action sound | Give contact, a completed UI state or a spatial tail one foreground role. Keep source attacks, retained preparation and shared event IDs distinct. Compare with the sound removed before increasing density. | [Action sound lab](../resources/techniques/motion-sound-design/references/action-sound-lab.zh-CN.md) |
| Compositing | Establish the subject coordinate system, foreground coverage and focal anchor. Add finite particles or a material highlight only if the underlying event stays readable without them. | [Scene-driven compositing](vfx-compositing/production.md) |
| Natural Mandarin | Decide why this person speaks to this listener. Audition two connected takes of the same thought, choose from actual listening, then measure stresses and align picture and captions. Use the existing Voicebox workflow. | [Mandarin direction](../resources/techniques/motion-sound-design/references/natural-mandarin-direction.md) |
| Assets and captions | Keep source, timeline and frame clocks explicit. Check local asset existence, declared rights evidence and strictly sequential SRT timing before inspecting the actual encoded delivery. | [Production tools](production-tools/workflow.md) |
| Directing from cases | Choose one relationship: an observable cause, a prediction pause, an intentional reaction or immediate state feedback. Adapt the subject and compare a simpler treatment. | [Director case guide](director-cases/field-guide.md) |

For English foundations, read [art direction](art-direction.md), [composition](composition.md), [the shared plan](production-plan.md), [sound design](../resources/techniques/motion-sound-design/references/sound-design.md), [voice direction](../resources/techniques/motion-sound-design/references/voiceover.md) and [listening review](../resources/techniques/motion-sound-design/references/listening-review.md). Parameters in the new studies are tunable examples, not upstream production measurements or universal quality targets.

## Resolve audio before running a helper

Run `node scripts/list-skills.mjs` from this installed director package. Resolve `motion-sound-design` and use its returned `package_root` and instruction `path`; an installed sibling can take precedence over the offline copy. Helpers below live under that resolved audio package:

```sh
node scripts/sound-smoke.cjs /absolute/new-output-directory
python3 -B scripts/audio-plan.py compile --plan /absolute/new-output-directory/plan.json --mix /absolute/new-output-directory/mix.json
python3 -B scripts/audio-plan.py render --plan /absolute/new-output-directory/plan.json --mix /absolute/new-output-directory/mix.json --out /absolute/new-output-directory/helper.mix.wav
python3 -B scripts/audio-plan.py inspect --media /absolute/new-output-directory/helper.mix.wav
python3 -B scripts/voice-audition-review.py --self-test
python3 -B scripts/voice-audition-review.py assets/voice-audition.example.json
```

The sound study uses Node standard libraries; compile and the audition gate use Python standard libraries. Rendering and measurement need FFmpeg/FFprobe. The audition example intentionally exits **2**, with `pending`: no voice was generated or heard. A `record_complete` result checks declarations, not their truth or artistic quality. An older separately installed audio package may lack these helpers; update it explicitly or use the director's complete bundled reference, without guessing paths or silently installing software.

## Portable checks and visual studies

From this director package:

```sh
python3 -B references/production-tools/preflight.py /absolute/project/manifest.json
node scripts/vfx-compositing/smoke.mjs /absolute/new-vfx-output
node --test references/director-cases/smoke.test.mjs
node references/director-cases/study.mjs --svg /absolute/project/director-study.svg
```

The manifest format and exit codes are documented in [production tools](production-tools/workflow.md). Keep real manifests, recordings, subtitles, rendered media and source-dependent reports in the private product project outside Git. The strict SRT check is for a single nonoverlapping track; use an appropriate editor and review for intentional overlapping dialogue.

In a full checkout, the existing `tools/render.mjs --scene` entry renders the original VFX and director studies. See their detailed methods for exact commands. Installing the director alone does not include that repository renderer or install Canvas, FFmpeg, Blender, Natron, Motion Canvas, Audacity, SoX, OTIO, Kdenlive or a speech service. The SVG and PPM fallbacks prove states, not complete playback.

## Research and acceptance

Each detailed guide identifies official sources, applicability, cases to omit, original small exercises and optional tools. A link is not an asset license. Tool source, distributed binaries, model weights, fonts, recordings and example media can have different terms. No third-party footage, voice, sample pack or source reconstruction is bundled. Preserve the [private reference boundary](private-reference-boundary.md).

Several Blender Studio/manual pages and the Audiokinetic article could not be independently reopened during integration. Those entries are explicitly pending source review; do not rely on them for redistribution permission. Commercial examples remain link-only. The Sprite Fright case covers intent and reaction; its compositing cross-reference covers layer ownership, avoiding a second recipe for the same film.

Keep these evidence scopes separate:

- Technical: deterministic state, valid timing, no path escape, expected dimensions/streams, exact sample/frame counts and full decoding.
- Perceptual: normal-speed playback, smallest intended viewing size, intelligibility, pronunciation, material credibility, low-volume/mono listening and fatigue.
- Audience and rights: first-view responses and original permission evidence. A declaration or numeric score cannot supply either.

The new studies are original diagnostics, not accepted product films or newly approved visual packages. Pending playback, listening and human response stay pending. For a new registered visual capability, follow the existing authoring review contract; a methods update does not request media publication.
