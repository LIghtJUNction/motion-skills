# Material actions, sound, and optional voice

Use this reference when material changes carry the story: a surface is removed, a flexible layer tightens, or separate parts make contact. Build sound from those actions and preserve room to hear them. A request for sound or “配音” may call for effects, narration, or both; human speech is optional unless the brief requires it.

## Share the action model

Drive picture and sound from the same named events and continuous signals. Record the event identifier, frame or timestamp, material, visible cause, sound role, asset provenance, and review status. The visual event is the timing authority for contact sounds; an approved voice recording can become the timing authority for a spoken reveal.

Use discrete events for first contact, separation, engagement, release, and final settling. Trigger a latch once when its state changes, rather than on every frame in which the parts overlap. Use deterministic variations when repeated contacts need variety.

Use continuous signals for removal rate, friction, tension, and deformation speed. Normalize each signal within the shot, smooth rapid numerical changes, and map it to bounded gain, density, or filtering. For material removal, derive intensity from newly removed area or volume per unit time; a large static hole must not keep generating a grinding sound.

Keep the continuous texture separate from the contact transient and its decay. This lets the material grow quieter when motion slows while an earlier impact continues to ring. Reduce particle or grain density as removal ends, then allow the remaining tail to finish.

## Give materials different envelopes

An envelope describes how a sound starts, continues, and fades. Choose its shape from the action and intended material; audition the result before treating it as convincing.

| Material or action | Starting sound design | What should control it | Common failure |
|---|---|---|---|
| Paper or a thin sheet | Short crease or edge transient with a lighter continuous rustle | Curvature change, edge speed, and actual contact | A heavy impact on every flutter |
| Rigid solid | Defined contact onset with a separate resonance or dry decay | Contact energy, contact location, and settling | One identical cinematic hit for every part |
| Fibers or a fibrous layer | Many small, irregular events within a continuous texture | Tension, local separation, sliding, or convergence | A uniform hiss that continues after motion stops |
| Soft body or cushioning | Rounded contact onset and a damped deformation tail | Compression speed, rebound, and loss of motion | A sharp metallic transient unrelated to the visible material |
| Surface removal | A sustained texture with sparse detached-particle details | Newly removed material and outward fragment motion | Constant loudness across the entire shot |

These are design starting points, not claims about a reference recording. Record original material sounds, use appropriately licensed assets, or synthesize a new interpretation. Do not extract and reuse reference audio merely because it is convenient.

## Preserve continuity and listening space

Let a continuous musical phrase cross cuts when it supports the larger transformation. A camera cut does not itself require an impact, a riser, a new chord, or a new music segment. Choose a few meaningful actions as musical accents and allow other cuts to happen inside the phrase.

Give each passage one foreground sound. Reduce competing background layers, low-value detail, or overlapping frequency content before making the foreground louder. Keep enough quiet space around a small contact for it to register. Avoid aggressive denoising or gating that destroys the texture and room decay you intended to preserve.

Design the ending as an audible event. Decide which material tail or musical decay survives the final movement, then check that the encoded file preserves it. Do not copy a reference's measured loudness or peak as a delivery target; choose delivery settings for the actual destination and verify the exported mix.

## Add voice only when it contributes meaning

For a visually driven promo, omit narration by default and let the material action be heard. If speech has a required purpose, use [conversational copy guidance](voiceover.md): one short, concrete thought a person would say in that situation. Remove generic slogans and commentary that repeats the action.

When the current brief requires narration, write original narration that explains a decision, consequence, or relationship the images cannot communicate clearly on their own. One phrase should carry one idea. Describe the intended delivery in general terms, such as measured, curious, or direct; do not imitate an identifiable reference speaker.

Record or synthesize a draft with an authorized voice, then listen and revise the wording. Use the resulting recording to locate phrase boundaries, pauses, and emphasized words. Text length alone does not establish speaking duration, and an automatic alignment is a candidate until checked against the audio.

Bind emphasis to meaning. A stressed word may introduce a transformation, coincide with its decisive state, or follow a reveal as a response. Choose that relationship deliberately instead of forcing every stressed syllable onto a cut. Leave major contact sounds room to speak between phrases, and reduce the background under speech only as much as the listening check requires.

### Original example: a responsive field

This miniature example demonstrates cue mapping; its wording and structure are not a reusable script template.

> A small signal finds its place. The surface responds. Everything settles.

| Phrase | Candidate emphasis | Picture relationship | Sound relationship |
|---|---|---|---|
| A small signal finds its place. | “place” | A moving marker reaches a chosen location | Let the arrival detail remain audible beside the voice |
| The surface responds. | “responds” | A deformation starts or becomes legible | Grow the continuous texture with deformation, not with the cut |
| Everything settles. | “settles” | Residual movement approaches rest | Lower motion-driven layers while preserving their decay |

Assign final timestamps only after the voice take and timing relationship have been approved. Replace the example with a different idea and action structure for the actual subject. Do not retain these phrases, the three-part structure, or the same material palette by default.

## Separate measurable checks from listening judgments

| Check | What can be verified automatically | What still needs listening or human review |
|---|---|---|
| File integrity | Decodable audio, duration, channel layout, sample rate, non-empty samples | Whether the intended mix is actually present |
| Mix limits | Loudness, sample and true peaks, clipping indicators, measured silence | Appropriate perceived level, harshness, fatigue, and masking |
| Event timing | Cue timestamps against visual events; drift against an approved alignment | Whether anticipation, coincidence, or delay feels intentional |
| Speech | ASR proposals, alignment proposals, missing segments, duration | Language and wording accuracy, pronunciation, emphasis, pacing, naturalness |
| Material identity | Asset labels and deterministic parameter mappings | Whether the sound convincingly belongs to the visible action |
| Spatial presentation | Channel energy, correlation, mono-fold measurements | Apparent position, distance, width, and distraction |
| Provenance | Declared origin, license records, voice authorization fields | Whether the declarations support the intended use |

If listening is unavailable, mark the mix `listening_required`. Report signal measurements separately from judgments about voices, instruments, material identity, or quality. Do not infer narration from a subtitle, infer its absence from a waveform, or claim that an unreviewed mix passed listening checks.

## Review before delivery

- Can every foreground sound be traced to a visible action or an explicit narrative choice?
- Do paper, rigid, fibrous, and soft actions remain distinguishable without becoming caricatures?
- Does the continuous texture respond to actual motion and stop generating new events when the action ends?
- Do music and decays connect the sequence without forcing every cut onto a beat?
- If there is speech, do the approved words and phrase timing match the actual recording?
- Are automated results, listening results, unresolved questions, and asset provenance recorded separately?
