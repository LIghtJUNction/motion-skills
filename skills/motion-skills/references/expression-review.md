# Review meaning, picture and type

Read this before choosing a storyboard and again when curating the encoded result. Apply it to product films, abstract showcases and new technique demonstrations. For a sensory film, a perceptible change, tension or visual joke can be the purpose. For an explanation, preserve the facts and labels needed to understand the mechanism.

## Start with the viewer's experience

Write one internal sentence per passage about what the viewer should notice or feel. A contribution can accumulate across shots or emerge through the relationship between image and words. Use the production plan's existing purpose, evidence and focal-subject notes. Keep this direction off screen. A skill name, a rendering method or words such as “innovation,” “energy” and “possibility” do not describe an event.

Choose the mechanism from that intention. Attention might change through a discovery, evolving detail, the accumulation of repeated gestures or a deliberate release. A quiet hold can make a result felt. Do not turn a request to demonstrate many skills into one labeled scene per catalog entry.

## Compare the image with the intended finish

Before expanding a film, inspect representative whole frames and a short difficult passage with the intended subject and environment. Compare character or object design, composition, spatial integration, material finish and expression against the current brief and relevant references. The implementation must support those visible qualities. An easier diagram, generic mascot or under-resolved scene is a mismatch when the brief requires a richer treatment; no medium is categorically disallowed.

Inspect the whole frame before a contact or detail crop. A repaired overlap closes that overlap issue only. If the design, staging or performance remains weak, rework the direction rather than accumulating more correct technical details around it.

## Review three layers separately

| Layer | Required decision | Rework trigger |
| --- | --- | --- |
| Meaning and copy | Name the visible contribution. Keep spoken or written copy only when it adds necessary meaning, identity, access or action. | A generic slogan, concept list or technical term is doing the work the image should do; repeated questions add no new information. |
| Picture | Give attention a clear subject or relationship. Choose scale, contrast, empty space and material detail to expose that relationship at the actual delivery size. | The view reads as scattered assets, an unexplained primitive, equally loud texture, a tiny diagram in unused space, or a repeated composition with a new title. |
| Type | Declare what must be read, what is a visual subject and what can be omitted. Design hierarchy and placement with the image. | Recurring corner technique labels, caption-shaped filler, weak small text, competing bilingual titles, duplicated wording or a disconnected slogan/link footer. |

Treat the layers independently. Polished letters cannot repair empty copy; removing captions cannot repair a weak composition. Recompose the frame after subtraction.

## Decide what wording earns space

Use [art captions](kinetic-lyrics.md#art-captions) as part of the action in visual promos. Omit explanatory narration, running commentary and recurring corner labels by default. Keep technique names, method coverage, shot numbers and production commentary in off-screen records.

Retain text when the brief needs it: real UI, a necessary fact or unit, requested accessibility captions, identity, a useful action, or letters whose form and transformation are themselves the subject. Do not invent a tutorial purpose to keep an unwanted explanation layer. A moving paragraph still creates a reading task.

For each retained line, state what is lost if it disappears. Remove lines with no distinct job. Say something concrete in the language the audience uses. For example, replace an unsupported promise about “limitless possibilities” with an observed result when a result must be stated; otherwise let the result occupy the image. Do not reuse example wording as a slogan.

When speech is needed, write for a specific speaker, listener and situation. Read it aloud, then review the actual take. Short poetic copy does not automatically sound conversational. Show the consequence of a line or question; do not repeat it elsewhere as decorative filler.

Make bilingual hierarchy intentional. Match optical weight, spacing, alignment and reading roles across scripts; choose fonts that contain the needed glyphs. A secondary translation need not compete with the primary title. Inspect actual type at the smallest intended display size, on the busiest background, through its complete reading hold. Choose sizes and duration from that task, without a universal pixel or word quota.

## Inspect the actual delivered copy

Apply the current owner's prohibition to the whole promotional causative sentence family, with or without punctuation and across split text nodes, line breaks, captions and speech. Do not narrow the rule to the two original FOLD examples. Synonymous promises, lifestyle filler and an English slogan with the same empty meaning still fail the semantic review.

Read the actual text at these surfaces: initial screen, application content, menus and tooltips, empty and error states, notifications, persisted default content, subtitles, voice script and the fully visible states of the recorded timeline. Keep names, commands, factual labels and necessary accessibility text when they have a concrete job. Check an edited default against existing saved state so a reload cannot silently restore the rejected copy; migrate only known generated defaults and preserve authored user content.

Collect the current visible and spoken strings in a small JSON inventory:

```json
{"schema_version":1,"entries":[{"surface":"screen","source":"rendered DOM","at":12.5,"purpose":"interface","text":"打开文件"}]}
```

Run `node scripts/check-copy.mjs /absolute/copy-inventory.json` from the master package. Record each line’s actual purpose. Use `promotional` for a claim or slogan on any surface, including one delivered by a character. Use `dialogue`, `factual`, `quotation` or `interface` for their respective functions. The scan reports matches in promotional and unclassified entries as violations and lists matches in other entries for contextual review. Review their meaning in the encoded result and correct any mislabeled promotional copy. Check the final encoded text visually as well. If no text is deliberately present, record the reason explicitly.

After a rejection, correct the active source, generated standalone files, persisted defaults and any retained video or subtitle derivative that repeats the wording. Rebuild and inspect the affected outputs before claiming the copy has been removed. A filename change or an updated instruction cannot change already encoded pixels. Retain exact historical quotations only in a clearly separated feedback record, never as active sample copy.

## Prevent ten recurring failures

These are failure mechanisms abstracted from the [owner-supplied ten-panel critique](feedback/screenshot-review.json). Select the relevant comparisons; do not reproduce its subjects or sequence.

| Failure mechanism | Build instead | Evidence that decides keep or rework |
| --- | --- | --- |
| Scattered fragments presented as a connected form | A recognizable whole and a meaningful change in its relationships | Inspect initial grouping, the decisive connection and the result. Can the same subject and the new relation be followed without the slogan? |
| Decorative line volume without a clear event | A legible contour and a particular deformation or material discovery | Inspect subject/background separation at delivery size; watch what changes. Reusing the same volume with a new title adds no new contribution. |
| A process made from unrelated icons and concept names | A traceable input, operation and consequence | Remove explanatory labels temporarily. Inspect the correspondence, then restore necessary units or facts. Add shared structure when arrows are the only connection. |
| Travel through empty space without a destination or consequence | Movement that reveals, encounters or changes something | Compare departure and arrival. Identify what the route or camera discovered; rework padding when travel changes only coordinates. |
| Refraction or texture competing with the subject | A clear object, background and optical relationship | Compare a quieter background or removed effect. Keep the texture only when it strengthens the intended material event. |
| A generic slogan and logo replacing an ending | A resolved or deliberately transformed state of the film's own subject | Compare the final passage with its setup. Retain branding or a call to action only for a real delivery purpose; a simple ending is valid when it completes the film. |
| A recycled cover with new conceptual wording | A distinct viewing premise, relationship or development | Hide titles and compare the nearest work. Explain the new contribution of a returning motif or redesign its role. |
| An isolated symbol that stops at showing its shape | A distinctive silhouette, behavior or reveal appropriate to its purpose | Judge recognition and the event's outcome. A minimal identity hold can work; adding objects is not the remedy for an empty idea. |
| A face and soft material substituting for character | Readable intention, obstacle and response carried by the body's form | Inspect poses without facial detail, then watch contact and reaction. Choose material from the character's role; smiling or bouncing alone does not create a performance. |
| Two objects and repeated dialogue without interaction | A response that changes attention, distance, choice or emotion | Watch the reaction chain without captions. Restore necessary dialogue once, at its actual moment, and check what it changes. |

Abstract forms, large empty areas, a single letter, 3D, fixed cameras and quiet shots remain available. Reject a choice for its observed failure in this brief. Do not force a sales claim into every image or require text to make an abstract film legitimate.

## Review the render and record a decision

1. Inspect the opening, the busiest state, the decisive change and the settled result at the intended small viewing size. Find the first attention point and check whether fine detail survives.
2. When words explain something already visible, compare without them. When words and image share the story, inspect their joint timing and meaning in the complete passage. Use a thumbnail or grayscale view to diagnose scale and value separation when useful; these views do not impose a monochrome style.
3. Compare the weakest passage with its unnecessary label, effect or shot removed. Recompose and retime the neighbors. Record what is gained or lost.
4. Watch the complete encoded passage at normal speed for action, response, handoff and rhythm; review the actual mix when present. A collage supports composition and wording observations. Timing, fluidity, weight and spoken delivery need their respective playback or listening evidence.
5. In each shot's existing curation `reason`, `samples[].observation` and `issues`, address meaning/copy, picture and type. State a deliberate absence of text when applicable. Cite a timestamp and actual frame or playback finding; “clean,” “advanced” and “looks good” alone are insufficient.
6. Mark a failed included shot `rework`, correct it and review fresh evidence, or remove it from the final plan. Keep unperformed review scopes pending. Use the [curation procedure](taste-curation.md) and [record example](curation-record.example.json).

The curation checker validates coverage, decisions and file identity. It does not infer taste from pixels or approve a film on a reviewer's behalf. Do not fabricate observations, numeric beauty scores or owner acceptance.

## Keep feedback within its evidence

Record exact owner wording separately from analysis. The ten-panel critique rejects the pictured treatments; it does not identify every original film, time range or sound track. Do not guess those mappings. Its orange numbers, arrows and editorial notes belong to the critique layer, not automatically to the original artwork.

Apply the lessons to new work. Keep rejected frames out of positive reference selection, preserve necessary factual labels and accessibility, and review each replacement on its own rendered evidence.
