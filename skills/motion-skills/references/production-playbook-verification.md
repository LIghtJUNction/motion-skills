# Production playbook: verification and limits

[English workflow](production-playbook.md) · [中文](production-playbook.zh-CN.md)

Integration base: `8f9d4341b85084beac4893d7311b8042baf1b29a`, checked against `origin/main` on 2026-12-11. Five actual deliveries were reviewed in full and combined:

| Contribution | Original delivery commit | Integration work |
| --- | --- | --- |
| Supporting tools | `de4b908ffeeb37126d81ec3af495256c7210a67c` | Asset/SRT CLI and eight real-process tests |
| VFX | `7aaeae4789b19c436a47c33fdf08fc289ea884a2` | Original three-second scene, CPU smoke; repaired sibling link to portable bundled resource |
| Mandarin | `33f76dd658b31674e69bbf9d3f11d7d46211a9e2` | Existing audio package extension, pending audition record and ten self-checks |
| Director cases | `de2778376172fb879e8e7a40cb5040f210913a81` | Four original studies; repaired three sibling links for isolated installation |
| Action sound | `0c7cdc600fb305076d938f979514808c1ec3b24e` | Real Node/filesystem execution, existing mixer, AAC and decoded PCM regression |

These commits identify contribution provenance; they are not statements of creative approval. New registered visual skills were not added. The director and audio package versions advance for instruction/helper changes, with no release publication. Source audio packages are authoritative; the existing synchronizer generates offline copies and file digests.

## Commands and actual scope

Local runtime: Node v24.22.3, Python 3.12.14, existing FFmpeg/FFprobe. CI specifies Node 22 and must be assessed separately from local results.

All 21 local verification commands passed: the validate workflow commands plus dedicated audio, soundtrack, temporal, process, playbook and creativity checks. The actual `skills@1.10.1 add /absolute/checkout --skill motion-skills --agent codex --yes --copy` installer also succeeded in an isolated project: one registered `SKILL.md`, 44 bundled methods, and the installed audition example preserved pending/exit 2. README gallery blocks are byte-identical to the integration base, with 20 linked images per language.

| Check | Evidence |
| --- | --- |
| `npm run check:playbook` | Six Node tests: four case tests plus isolated-install and real sound/mixer regression. Isolated test also executes eight asset/SRT tests, ten audition self-checks, expected pending/exit 2 example and VFX smoke from the copied director |
| `npm run check:routing` | Existing standalone-copy discovery/routing/local-reference check; duplicate siblings, missing inputs, exclusions and stage boundaries retained |
| `npm run validate`, `npm run bundle:check` | Package structure, local Markdown links, generated resource integrity and Git media hygiene |
| `node tools/check-gallery.mjs --readme` | Existing linked full-width GIF gallery and manifest preserved; new navigation is text only |
| Existing production/audio/soundtrack/render suites | Existing contracts and actual encoded synthetic fixtures remain covered; the validate workflow now runs dedicated audio, soundtrack and playbook checks |

The playbook test executes documented helpers in a temporary directory, verifies no overwrite on rerun, deterministic PCM, exact sample counts, shared cue anchors, deliberate silence, independent quantization tolerance, AAC decoding and explicit unreviewed listening states. It invokes a copied single director without sibling skills; no third-party service or GPU is required.

## Actual rendered diagnostics

- VFX: repository `render --scene` command, 320×180, 24 fps, 3.000 seconds, **72/72 decoded frames**. Smoke checks occlusion, deterministic seeking, focal registration and finite particle lifetime. Encoded frames 19, 40, 47 and 48 were inspected for overlap and the match cut. This is a low-resolution opaque CPU study, not physically accurate lighting.
- Director cases: repository `npm run render -- --scene …/director-cases/study.mjs`, 640×360, 24 fps, 8.000 seconds, **192/192 decoded frames**. SVG CLI and four smoke tests passed. Four two-second clips are an interface test, not a prescribed final film sequence. The original contributor inspected 32 encoded samples; integration separately reran the complete decoder.
- Sound: real `node …/sound-smoke.cjs NEW_DIRECTORY`, then existing `audio-plan.py compile`, `render` and `inspect`. Three cue anchors report **0 ms scheduling error**. Helper PCM is 48 kHz stereo, 144000 samples per channel / 3 seconds; its measured integrated loudness is −35.3 LUFS and estimated true peak −18.59 dBTP. AAC at 128 kbit/s is 3 seconds, 48 kHz stereo, fully decoded, measured −35.46 LUFS and −18.42 dBTP. These are fixture results, not delivery targets or evidence of sound quality. The inspector's existing `true_peak_dbfs` field reports FFmpeg loudnorm's reconstructed-peak estimate; it is distinct from sample peak.
- Voice: original JSON remains `pending`, exit 2. No voice was synthesized, no weight installed, no recorder or other user device accessed. Existing Voicebox files remain unchanged. Record consistency cannot prove measured anchors or listening claims are true.

Generated SVG, PPM, WAV, MP4, M4A and decoded samples remain outside Git. No source/example media was redistributed or published.

## Sources that could and could not be checked

Official Imageworks, Motion Canvas, Ant Design, Nicky Case, Disney/Skywalker, Ableton, FFmpeg, OTIO, Kdenlive, Audacity, Voicebox snapshot and Qwen/Kokoro model pages were opened during integration for the cited factual scope. The guides identify tool licenses separately from asset and model permissions; no linked commercial sample pack is incorporated. No new upstream code was copied into these original helpers.

Blender Studio about/pipeline and versioned Chinese manual requests returned 403; the Blender press page and Audiokinetic article were inaccessible through the web reader. Their entries are qualified as pending independent source review. They do not authorize using assets or establish a verified production recipe. Do not infer subscription content from a title, or expand a tool's software license to recordings, characters or model dependencies.

## Still pending

Complete normal-speed viewing of the two new visual diagnostics, smallest-size perceptual acceptance, any real listening (including low volume, mono, material credibility and fatigue), speech naturalness/meaning/pronunciation, picture-to-sound perceptual alignment and first-view audience response remain **not reviewed**. Structural tests, full decoding, numerical measurements and source reading do not complete them. The studies are diagnostic evidence and methods, with no claim of an approved final film.
