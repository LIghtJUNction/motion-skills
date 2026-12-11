# Cut on action and preserve the consequence

Use this for inspected, authorized coverage of a moving subject or independent renders of a continuous event. A private study reference stays outside the edit. When one angle already shows the action and its result, try holding it through a musical phrase.

## Give the views different work

Write one sentence about the change the viewer should be able to describe afterward. For each selected view, mark the usable source range, subject, screen direction, contact or turning point, visual anchor, and what changes in the next view. Separate synchronized coverage from illustrative comparisons.

| Editorial question | Try | Check at the cut |
| --- | --- | --- |
| What is moving? | Enter late on a detail with a distinctive travelling edge. Follow that edge into a wider silhouette. | Its direction, orientation and stage of movement remain recognizable. |
| How large is it? | Withdraw to a distant view with a known scale reference and a quiet area in front of the action. | The eye can find the subject before the next important change. |
| Where will two paths meet? | Establish both positions and their line of action. Vary distance while the gap closes. | Keep look direction, leading space and relative positions consistent. Reset the axis in a shared view if needed. |
| What changed on contact? | Hold the closing gap or cut to the receiver just as it takes the load. | The change happens once. Leave the response visible through its peak or a deliberate interruption. |

Choose only the questions the subject raises. Compare a sustained angle against an edit that withholds one piece of spatial information. Keep a cut when it changes the viewer's understanding. For unrelated sources, make a graphic or thematic comparison and keep their identities separate.

## Place the action inside the music

Mark the last clear gap, first contact, largest visible response and return to rest independently. The strongest light, widest displacement, loudest sound and cut can all occur at different times. Choose the one that carries the phrase. Keep selected beats inside a held shot by staging a change of direction, a light switching state or a settling part. Reserve a new angle for new information.

Try two passes over the same action. In one, keep the music continuous across a change of scale and let the moving body hit the accent. In the other, remove a competing musical layer ahead of the visible consequence and let the environment answer. Let a sound begin before the view changes when it raises a useful question, or carry a tail over the cut to hold the space together. Audition both at matched playback level. For music-only edits, preserve the gaps between accents. A flash needs no automatic sound.

Keep the score, local contacts, environmental response and room tone editable. Map the sound's audible landmark through the director's `asset_anchor` and `offset` fields. Recalculate after trimming or changing speed. A transient in a mixed recording has no reliable source label on its own.

## Align synchronized angles

Use [planActionEdit](../scripts/action-edit.mjs) for one uninterrupted action seen by cameras with known offsets or by different views of one simulation. Mark the same contact in each untrimmed view. Check a second shared landmark for clock drift. For mismatched takes, repeated actions, variable speed inside a view or an intentional time jump, use a separate time map. This helper assumes one second of action spans one second in each unretimed source.

```js
import { planActionEdit } from './scripts/action-edit.mjs';

const edit = planActionEdit({
  id: 'platform-seated', fps: 25, contactFrame: 25,
  views: [
    { id: 'bearing', firstFrame: 0, endFrame: 25, availableIn: 0, availableOut: 4, sourceContact: 2 },
    { id: 'balcony', firstFrame: 25, endFrame: 75, availableIn: 3, availableOut: 7, sourceContact: 5, rate: 0.5 },
  ],
  marks: [{ id: 'cable-turn', kind: 'response', offset: 0.4 }],
});
```

Output frames are zero-based and end-exclusive. Use numeric output `fps`, for example `24000 / 1001`. All source fields are seconds. Each positive `rate` gives action seconds per presentation second. Mark offsets are signed action seconds from contact. Supply available source bounds before trimming. Each view ID names one shot.

In this invented example the first view uses source seconds [1, 2), the second [5, 6). The second view owns contact at presentation second 1. The cable turns at 1.8 seconds. Read each view at `sourceIn + (presentationTime - start) * rate`. Use the source presentation timestamps for decoding. Select the next view at its first frame. Check actual adjacent frames for a repeated pose, a missing contact or a reversal.

Pass `edit.events` to the production plan. Complete `edit.shots` with purpose, focal subject and camera reason. Merge them with the rest of the film on the same absolute timeline. Place one contact cue if useful. A second angle inherits the action's progress, including any trailing response.

## Review

Scrub from the last approaching pose through the first readable consequence. Then watch muted at delivery size and listen with picture at normal speed. Check that the subject stays locatable, the direction reads, and an effect or cut has not hidden the change. Compare the held take. For reduced motion, use a stable wide view, a single detail and a settled outcome. Drop rapid alternation, flash accents and camera shake.
