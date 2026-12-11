---
name: representation-flow
description: Explain a change of representation while preserving the identity and declared correspondence of its parts. Use for geometry-to-sequence transformations, structured records becoming charts, field expansion, explicit aggregation and sound edits with traceable samples. Choose the mapping, encoding, pacing and sound from the subject; reject decorative token streams, invented statistics and repeated pipeline templates.
---

# Representation Flow

Make each item traceable while its drawing changes. Show which source becomes which result, what information survives, and how a split or aggregation changes the unit being represented.

## Establish the correspondence

1. State the viewer's question and inspect the actual inputs. Mark constructed examples as illustrative. Choose a representation change only when it explains the subject.
2. Define stable item IDs, source geometry, target geometry, and the meaning of position, order, size and color in each view. Calculate target positions before animating them.
3. Declare every source-to-target link. Use one-to-one links for a re-encoding, one-to-many links for field expansion, and many-to-one links for an explicit reduction. Preserve membership through the latter two. Explain omissions or filtering before planning a complete visible subset.
4. Define any group boundaries, units, missing-data treatment, aggregation statistic and shared normalization. A count, sum and mean answer different questions. Compute the final values from the supplied data or stated model.
5. Explain one representative correspondence before moving a large batch. Choose a rhythm and layout appropriate to this subject; a horizontal token rail and rainbow palette are optional.

## Build the transition

Keep one drawing owner for each source and target node. Draw moving carriers only while their transfer is active. When a node splits, retain its single source identity and declare the identities of its fields. When several nodes merge, draw the destination once and reveal the final aggregate after all required members arrive.

Use stable destination slots. Stagger arrivals to make the correspondence readable; settled targets stay still. A curved trajectory can separate overlapping transfers, but its shape must not imply another data dimension. Keep the camera settled during the important transformation.

Separate layout progress from data. A bar may appear at its computed height after arrival; changing its height through invented intermediate values suggests observations that were never recorded. A processing module may receive and emit known states without displaying an invented account of its internal calculation.

If two views have no verified item mapping, use a staged transition between settled views and explain the change in axes or unit. A crossfade alone does not establish item correspondence. Hand matched output views to `synchronized-comparison` when comparing actual results.

Use `context-detail-handoff` to enlarge an unchanged fragment before this operation, or `semantic-atlas-camera` to navigate the surrounding structure. This skill owns the correspondence and changed encoding. Give each composed operation a separate time window and preserve its shared clock.

## Sound and reading

For 声画切片 or a sample-based edit, use [sound phrases](references/sound-phrases.md) and `phraseFrames` in the [flow helper](scripts/representation-flow.mjs). Keep source membership through repeats, group coincident picture accents and preserve absolute audio times.

Pass representation starts, meaningful arrivals and reading rests to `motion-soundtrack`. Use a sparse cue for the first representative transfer and a controlled texture for a dense batch. A large group must not become louder merely because it contains more drawn items. Let the final labels and comparison breathe.

If a supplied clip has no audio stream, describe the soundtrack as a new production choice. Choose music, effects and narration from the actual topic and delivery. Preserve separate stems and inspect the encoded mix; an event list is not an audio render.

## Helper and composition contract

The dependency-free [helper](scripts/representation-flow.mjs) provides:

- `planFlow({sources, targets, links, start, duration, stagger, bend})`: validate explicit membership and prepare immutable positions and arrival times.
- `sampleFlow(plan, seconds, {reducedMotion})`: sample source status, moving carriers and target completion without modifying data.
- `groupValues(items, groups, metric)`: compute `count`, `sum` or `mean` for an explicit disjoint partition, retaining member IDs and counts.
- `arrivalEvents(plan)`: return one completion event per target, including targets with several contributing sources.

All coordinates share a caller-declared basis. Pass the evidence classification, item identities, encodings, input/output units, clock, mapping, settled target layout and reading interval to the orchestrator. The next skill consumes that final state without regenerating IDs or resetting values. Read [correspondence and aggregation](references/correspondence.md) for API fields, rendering ownership and two independent briefs. The [neutral SVG](assets/templates/reference.svg) teaches a relationship, not a scene to copy.

## Acceptance

- Trace a representative ID at departure, in flight and after arrival. Check the first and last transfer and each split/merge boundary.
- Reject duplicate, missing or unknown mappings. Check membership totals and the statistic independently of the animation.
- Confirm that final positions, labels and values are identical before and after any reading hold.
- Check chart units, bin boundaries, area/length encodings and shared scales before comparing views.
- Inspect the smallest delivery size and consecutive frames at ownership changes. Avoid doubled source objects and repeated destination drawing.
- In reduced motion, use static source/target views with the same membership and reading intervals; suppress traveling carriers.
- Compare two different briefs: the source unit, argument, layout, rhythm and sound treatment must change with the subject.
