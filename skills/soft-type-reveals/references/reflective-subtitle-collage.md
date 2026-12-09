# Reflective subtitle collage

## Contents

- [Establish the material and question](#establish-the-material-and-question)
- [Build a connected argument](#build-a-connected-argument)
- [Compose the reading surface](#compose-the-reading-surface)
- [Turn the collage into a timeline](#turn-the-collage-into-a-timeline)
- [Activate phrases without moving the reading path](#activate-phrases-without-moving-the-reading-path)
- [Preserve quotations and paired languages](#preserve-quotations-and-paired-languages)
- [Connect music and delivery](#connect-music-and-delivery)
- [Review the result](#review-the-result)

## Establish the material and question

Use subtitle collage when reading and reconsidering connected statements carries the film. Establish a concrete situation, the competing values or interpretations, and what the audience may reconsider. A reflective film can be warm, curious, uneasy or unresolved. Slow motion, solemn wording and a dark background are optional choices.

Inspect supplied media before describing it. Still images establish composition and visible wording; they supply no measured editing rhythm, speech alignment or original soundtrack. Mark proposed timing and music as new direction. Keep private learning inputs and their derivatives within [the reference boundary](../../motion-skills/references/private-reference-boundary.md).

Use separately authorized production images, recorded speech or original writing. Establish which statements are verified facts, attributed opinions, quotations, fictional situations or the author's questions. Verify a quotation against its original source before presenting it as someone's words. Write fresh material when the source cannot support the intended attribution.

Distinguish an editorial collage from complete speech captions. The collage selects statements for an argument; an accessibility track represents the actual speech. A silent text-led film can use the collage as its primary language. A spoken film may need both, with separate screen regions or an editorial treatment that avoids competing reading tasks.

## Build a connected argument

Write the central question in plain language before designing the strips. Ground it in an observable decision, action or consequence. Name at least two plausible interpretations and what each leaves unresolved; do not invent a controversy when the subject already has a clear answer.

Assign each segment one reasoning job and a connection to the preceding segment. Use only the roles the argument needs:

| Role | Work performed |
| --- | --- |
| Situation | Establish an object, action or decision the viewer can picture. |
| Observation | Supply an inspected example or an explicitly fictional event. |
| Tension | Show why two reasonable aims cannot both be satisfied in this situation. |
| Qualification | Preserve a condition, limit, alternative explanation or counterexample. |
| Reframing | Change the interpretation of an earlier detail without changing its facts. |
| Question or landing | Offer a concrete choice, a provisional answer or a remaining uncertainty. |

This table is a vocabulary, not a mandatory sequence or strip count. A quiet comparison, a return to an earlier image or a single conditional statement may carry the whole piece. Choose the structure from this subject.

Keep a private segment table with a stable ID, wording, role, prior segment it depends on, source status, optional source interval, and intended visual relationship. Trace each assertion to its evidence or clearly label it as interpretation. Use the table to reverse-outline the script: remove or rewrite a segment whose contribution is unclear.

Prefer plain, specific wording. Replace a claim such as “everything changes” with the particular object, decision or consequence being examined. A final question should arise from the preceding evidence. Give competing answers meaningful reasons instead of appending an unrelated “what do you think?”

Test the order by moving or deleting a segment. If every statement can move anywhere without changing the argument, establish the missing relationships. Reordering is an editorial test, not permission to rearrange recorded speech into a new assertion.

## Compose the reading surface

Choose the layout from the relationship being discussed. A stable main image with accumulating horizontal strips works for a developing thought. Two adjacent readings of one scene can support a genuine comparison. A single changing sentence can be clearer for a local qualification. Use the requested collage grammar without copying another work's wording, subject or sequence.

Give each strip one semantic unit. Choose line breaks after shaping the complete text in its actual language. Keep negation, quantities and their units, conditions and the clauses they govern together. A segment may need multiple lines; equal strip heights are optional.

Retain an identifiable visual anchor across a passage: an object, setting, action or person authorized for this production. The anchor can remain still. Crop or move it only when that change contributes context, comparison or emphasis. Preserve relevant faces, hands and evidence details; do not cover them to fill a preset layout.

For a repeated image strip, state its role. Repeating one frame can preserve visual continuity, but does not imply several events or a conversation. Use source and instance identities for separately placed images. A later shot can replace the anchor when the argument genuinely changes.

Use type size, spacing and local contrast to distinguish the current segment from already-read context. Keep previous text legible whenever understanding still depends on it. Avoid persistent ornamental labels, multiple simultaneous emphasis colors and per-letter movement that interrupts reading. Darkening, outlines or a neutral backing are alternatives; choose the least intrusive treatment that survives the moving background.

Recompose for the delivery aspect ratio and intended phone size. Do not squeeze an entire static collage into a narrower frame or shrink bilingual text until it merely fits. Reduce wording, split the argument or show fewer strips before reducing required text size. Inspect actual platform overlays when a destination is specified.

## Turn the collage into a timeline

A static collage lets its reader choose the dwell time. A video must provide that time. Begin with one foreground segment; retain only the context needed to understand the next one. An accumulated overview is useful when the relationship among statements matters and the full block remains readable. Its extra reading time belongs in the plan.

Define each segment's entrance, fully readable state, continuous reading interval and exit. Count the interval after all essential words are sharp, visible and stable. Plan a separate thinking pause after a demanding inference or final question; revealing another sentence during that pause spends the time on new reading.

Use the director's [production plan](../../motion-skills/references/production-plan.md) and the existing text fields:

| Field or event | Meaning in this treatment |
| --- | --- |
| Text `id` | Stable segment identity shared by layout and editorial notes. |
| `enter`, `readable_from` | Arrival begins; the complete segment becomes readable. |
| `readable_until`, `exit` | Continuous reading ends; the segment finishes leaving. |
| `min_hold`, `bounds` | Explicit reading budget and measured final screen envelope. |
| Semantic event | A change of interpretation, comparison or deliberately quiet interval used by picture and sound. |

Measure the reading budget using the final copy, language and target viewing size. Treat an initial estimate as an estimate until playback. Speech-dependent segments follow the selected take's measured phrase boundaries. A text-led film may use timed silent reading. Neither a fixed characters-per-second setting nor a music beat settles the actual reading requirement.

Keep the current baseline and focal position stable during its reading interval. An earlier strip can remain while a new one appears; move retained text only through a deliberate transition and provide its next readable state. Prevent overlaps from briefly creating a different sentence. Use phrase-level cuts, restrained fades or local replacement when useful; a blur reveal is optional.

When complete accessibility captions accompany editorial strips, preserve all spoken content in the caption track, maintain its alignment after any speech edit and avoid simultaneous unrelated text. Translation pairs share a segment ID even when their line counts differ. Declare the full visible bilingual block in the reading budget and bounds.

End with time to finish reading and then consider the landing. Keep the thought on screen, return to the meaningful anchor or use an intentional empty image. Fit the sound tail within the film. Do not terminate the export on the frame where the final question first becomes legible.

For reduced motion, use cuts or opacity-only changes, a stable anchor and the same reading and thinking time.

## Activate phrases without moving the reading path

Use selective activation when a phrase needs emphasis while its sentence or illustrated context remains stable. Shape the complete wording first, including language-aware grouping, line breaks, punctuation and final bounds. Reveal or recolor those shaped groups without recomputing their positions after every word. Treat compact Chinese phrases and other language-specific units semantically; a space split or fixed character count does not supply suitable groups.

Keep these optional display states distinct:

| State | Reading responsibility |
| --- | --- |
| Hidden | Withhold content that must not yet be available. |
| Pending | Preview an upcoming group with reduced emphasis, if advance reading is acceptable. |
| Current | Give the active semantic unit clear contrast and a stable location. |
| Retained | Keep already-read context sufficiently legible whenever the thought still depends on it. |

Pending words remain visible content. Hide them when early disclosure would reveal an answer or reversal. Keep a condition, negation, quantity or qualifying phrase with the claim it governs whenever partial emphasis could change its meaning. Reduced contrast is a hierarchy choice, not a reading hold; count essential information only when it is fully readable in the actual output.

Define activation times for meaningful groups in the production project. Use measured phrase boundaries from a chosen speech take when applicable; use authored reading timing for silent text. Preserve the complete-message `readable_from`, `readable_until` and `min_hold` fields. The bundled word-stagger helper supplies a particular entrance effect, not aligned speech or general script shaping; author a project-specific mask or style change when this treatment needs one.

For an illustrated passage, mark the face or other identity feature, working limb, decisive prop, action path and result region before placing words. Choose the text area from the remaining composition. Test clearance over the whole motion interval, not just the first frame. Reframe or simplify copy before shrinking it into an unreadable corner.

Use line breaks, distance and alignment to show a useful semantic relationship. Keep the normal reading order clear. Choose stacked or vertical text only when the language and composition support it, and inspect punctuation and line order at delivery size. Large type, outlined type and edge placement are optional choices; a reference's cramped text is not a production target.

Assign one attention owner during each interval. Let a critical action occur with stable or reduced text activity; let a necessary reading passage occur with a coherent, less demanding picture. Simultaneous changes are valid when their relationship is clear. Choose the foreground deliberately instead of adding continuous movement to every layer.

Carry an unfinished thought across a cut when the next image develops it. Keep the semantic identity and already-read context without restarting the whole entrance. Maintain the text's position when useful; otherwise settle the new placement and allow reacquisition. A sentence boundary, shot boundary and musical phrase can fall at different times.

For drawn-character staging, read [illustrated essays](../../elastic-character-performance/references/illustrated-essays.md). Review the selected words alone, the picture muted and their combined passage; identify what each channel contributes without requiring all channels to repeat the same information.

## Preserve quotations and paired languages

Align translations by complete meaning before breaking either language into lines. Check the subject, action, negation, quantities, units, conditions, degree of certainty and attribution for every pair. Independent line wrapping must not attach one language to the next segment's meaning.

Preserve a speaker's qualification with the claim it limits. A visual emphasis or early partial reveal must not temporarily state its opposite. Mark paraphrases as paraphrases; do not add quotation marks to original editorial copy or put it over a person's image in a way that attributes it to them.

When combining speakers, sources or times, make the change understandable. Do not imply that separately recorded remarks answer one another unless the source establishes that relationship. Keep verification notes private when the learning material is private. Publish only independently written general methods within a methods-update task.

## Connect music and delivery

Compose with `motion-sound-design` using [reflective scoring](../../motion-sound-design/references/reflective-scoring.md). Add `motion-soundtrack` for an original score. Give music the same event clock as the text, while retaining its own phrasing. Required reading time remains authoritative.

In the director's optional routing helper, derive `subtitle-collage` for a text-led scene and `sound-design` for its mix; add `soundtrack` only when composing music. Supply an inspected production plan or other supported audio input. The collage goal makes this typography method eligible to own the primary scene. Generic `typography` still describes supporting type.

For a methods update, extend the existing skills and their portable resources. Production starts only when the user requests a film. For production, deliver the encoded video and any requested editable copy, plan, caption files and sound stems. Do not describe a script or style plan as a finished film.

## Review the result

- **Argument:** Read the ordered text without music. Identify the concrete question, the meaningful change of perspective and the support for factual claims.
- **Relationship:** Check that each strip contributes a premise, example, qualification or consequence. Check that the landing follows from what the viewer actually saw.
- **Integrity:** Compare every quotation and translation pair with its authorized source, including conditions and speaker changes.
- **Reading:** Inspect the encoded film at its intended phone size and normal speed. Check glyphs, line breaks, current/context hierarchy, overlays and complete readable intervals.
- **Reflection:** Review the interval after the last new words. Confirm that it provides a deliberate opportunity to consider them.
- **Sound:** Compare muted and audible playback. Check whether the score supports attention, preserves speech and leaves the intended uncertainty intact.
- **Scope:** Keep technical checks, performed playback, heard sound and audience response separate. Record a viewer's actual interpretation when available; no automatic “depth” score establishes reflection.

Use a fresh prompt such as: “Create a reflective subtitle collage about [specific situation]. Examine [competing interpretations] through [authorized evidence or declared fiction]. Choose a visual anchor, connected semantic segments, readable holds and an earned landing for [audience and destination]. Compose music around those decisions and verify the encoded result.”
