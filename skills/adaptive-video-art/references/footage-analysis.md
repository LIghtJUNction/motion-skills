# Footage analysis

Inspect what the material offers before choosing how to transform it. Keep the original file and work from disposable proxies. The bundled inspector gives technical evidence; the maker supplies semantic and visual judgment.

## Choose originals

- Follow the story location first. Otherwise search for a concrete action in the audience’s language and region. Check the filming location against visible signs, transit and daily routines. A shared language can span several regions.
- Reject ubiquitous stock shots and prior selections, including reframed or retimed copies. Compare handles, motion and backgrounds with earlier edits. In Motion Skills, run `node scripts/motion.mjs footage check` with the shortlist and `footage record` with the final selections. For standalone work, consult and update the private production log.
- Favor recent captures. Verify when the action was filmed, independent of the upload date. Reserve older footage for evidence the story cannot get from a new shot. Record why the original matters and keep the time period clear.

## Establish a usable source

Read the encoded dimensions, display rotation, sample aspect ratio, duration, nominal/average frame rates, transfer characteristics and audio streams. Decode a small proxy before committing to the pipeline. Use presentation timestamps for variable-frame-rate sources; record any conversion to constant frame rate and its timing consequences. Decide how HDR, alpha and interlacing are handled rather than silently assuming ordinary SDR RGB.

The inspector samples across the full duration with bounded resolution and sample count. Its mean luminance, contrast, edge statistic and adjacent-sample difference summarize the selected frames. Cut candidates are suggestions for inspection. Sampling can miss brief inserts, repeated patterns and transitions; a large difference can come from camera movement or illumination. Neither the difference score nor a cut candidate is an optical-flow measurement.

Inspect each distinct shot and each important action. Add nearby frames around cut candidates, rapid deformations, occlusions and the planned handoff. For a long source, choose useful passages and record the covered intervals. Do not report full manual frame review when only a contact sheet was viewed.

## Describe the visual opportunity

| Question | Record | Consequence for design |
| --- | --- | --- |
| What must remain identifiable? | Silhouette, object relationship, gesture, material or spatial rhythm | Protect this feature through abstraction |
| What actually moves? | Global camera transform, independent subject change, light or noise | Choose stabilization, registration or an intentionally screen-based treatment |
| What repeats? | Lines, cycles, surfaces, openings, passes through a region | Consider structured sampling or relationships between moments |
| What is visually weak? | Empty duration, clutter, flat light, compression or accidental framing | Remove, reorganize or reinterpret the specific weakness |
| Where can the eye rest? | Quiet region, isolated shape, still interval | Give contrast and density a deliberate distribution |
| What changes over time? | Preparation, event, aftermath; or a continuous process | Let the edit and transformation reveal that development |
| What remains uncertain? | Mask quality, source timing, unseen details or movement direction | Test that uncertainty in the first prototype |

Write observations in concrete language: “the bright edge travels across a dark fixed background,” not “this footage is cinematic.” Attach the relevant frame or interval to consequential choices. Keep quantitative estimates separate from what was visually inspected.

## References and rights

Use supplied references to learn relationships: selective material replacement, a stable visual anchor, density changes, match geometry or temporal restraint. Rebuild content and sequence for the current input. Keep reference identities, slogans, footage and source-specific scenes out of the reusable package. Record input provenance in the individual production project when it is needed for permitted use or attribution.

A reference without before/after material establishes its visible design, not the mechanism that produced it. Name proposed implementations as reconstruction choices. Do not assume motion tracking, depth estimation or a neural model was used merely because an image resembles its output.
