# Production methods studied

This iteration connects authored production decisions to rendering and inspection. It studies the projects below and implements the resulting helpers independently in Motion Skills. The reusable skill instructions describe general methods; this repository-level record holds the research provenance.

## Sources

| Project and inspected revision | Relevant files | Integration |
| --- | --- | --- |
| [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar/tree/439b98af08b04400f8fd8a8dd19cd773c0c96532) | `core/render/events.mjs`, `core/render/readcheck.mjs`, `DIRECTOR.md`, `TECHNIQUE.md`, `MY-STYLES.md` | Shared event scheduling, explicit readable intervals, purposeful camera decisions, rendered evidence and separation of reusable mechanisms from demonstration stories |
| [iart.ai Motion Skills](https://github.com/iart-ai/motion-skills/tree/e8ba1f4eb2bcca3d1639d7545b9cd2bcfe4a3c6f) | `tools/verify/README.md`, `probe-mp4.sh`, `contact-sheet.sh`, `seek-shot.sh` | An actual-output inspection loop with stream checks and labelled frames |
| [iart.ai JavaScript Animation Skills](https://github.com/iart-ai/javascript-animation-skills/tree/060f7467a6e5ae5b57c90c9cb1b3508c13b88e49) | `skills/javascript-animation/SKILL.md`, `references/storyboard.md`, `references/qc.md` | Shared scene/event data and frame review around meaningful actions |
| [iart.ai Motion Design Skills](https://github.com/iart-ai/motion-design-skills/tree/b85e50c4cef5ff17aa2187a10d49d2dae9226c74) | `skills/motion-art-direction/SKILL.md` | Attention hierarchy and selecting a production route from the actual material |

Revisions identify the reviewed source state. They are research references, not runtime dependencies or automatic download targets.

## Implemented behavior and evidence

| Capability | Implementation | Verification |
| --- | --- | --- |
| Shared scheduling | [Production-plan compiler](../skills/motion-skills/scripts/production-plan.mjs) resolves cue times from semantic events | [Plan tests](../tools/production-plan.test.mjs) exercise invalid intervals, references, reading budgets and sample bounds |
| Scene consumes the plan | [Renderer](../tools/render.mjs) reads `--plan` and passes it to authored scene code | [Renderer tests](../tools/render.test.mjs) check actual plan-driven output and conflicting options |
| Encoded output matches the contract | [Delivery inspector](../skills/motion-skills/scripts/inspect-delivery.mjs) reads FFprobe output and extracts decoded frames | [Delivery tests](../tools/delivery.test.mjs) cover required output mismatches and actual media inspection |
| Deliberate visual direction | [Art-direction reference](../skills/motion-skills/references/art-direction.md) links visual rules to the brief and rendered evidence | Product substitution, real-size frame review and complete playback remain explicit editorial checks |

The plan validates declared reading intervals and bounding boxes. It does not measure the pixels of text or establish actual reading comprehension. The inspection report keeps visual, playback and sound-alignment review separate from automated stream and extraction checks.

The [reproducible integration study](production.md#reproduce-the-neutral-integration-study) was rendered and inspected at 1920 × 1080, `30000/1001` fps, 360 frames and 12.012 encoded seconds with H.264, `yuv420p` and a full-length AAC track. All 13 planned full-resolution sample frames were extracted. The sampled frames show the object's approach, aligned edge, detail view and declared label interval. This records stream and frame inspection; it makes no claim of full playback or listening review.

## Reuse and licensing

[Lemo-Opuscar's license at the inspected revision](https://github.com/lemomo-ai/lemo-opuscar/blob/439b98af08b04400f8fd8a8dd19cd773c0c96532/LICENSE) assigns different terms to documentation, code and media. Its Markdown uses CC BY-NC 4.0 with an additional permission for film production; its original code generally uses MIT. This integration includes independently authored code, instructions and vectors. It imports no upstream style documents, sample films, posters, voice tracks or branded assets.

[iart.ai's inspected repository](https://github.com/iart-ai/motion-skills/blob/e8ba1f4eb2bcca3d1639d7545b9cd2bcfe4a3c6f/LICENSE) and the inspected iart.ai skill packages use MIT. Their verification workflow informed this implementation; their scripts and skill text are not vendored. Preserve the upstream copyright and license if later contributions copy substantial upstream material.

Motion Skills licenses its own implementation under the [repository license](../LICENSE), without changing [prior MIT grants](../LICENSE-MIT). Research does not impose a shared visual template: each film still derives its subjects, story, composition, timing and sound from its brief.
