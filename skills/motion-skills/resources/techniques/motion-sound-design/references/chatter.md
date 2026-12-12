# Nonverbal character dialogue

Use for 音效模拟说话, 拟声配音, game chatter or a full conversation performed with sound effects. For this owner's comic character exchanges, audition this treatment first when the brief leaves the voice open. An expressive exchange can lead the entire cut. Leave informational narration, required intelligible lines, existing approved performances and intentional silence on their own paths. A preference for this sound does not prescribe an art style or a child audience.

## Direct a turn

Give the speaker an intention and give the listener a change of mind. Play a few rounded, pitched bursts as one thought. Pitch can climb across a challenge while the last sound drops and stretches. A questioning tail can curl up. A small amount of filtered air, a soft consonant-like attack and a changing harmonic mix help the sound feel articulated. Keep the melody out of the way of the reply. A repeating notification at every cut will obscure the acting.

Keep one recognisable timbre per actor. Begin with `puff` for a round, emphatic lead and `round` for a lower answer. Try `reed` for a nasal edge, `skip` for a springy interjection and `hush` for a breathy aside. Change the lengths and rests within each thought. Stress the word that changes the joke. A quick cluster can stand for a word group. Give an interruption a distinct answer, a glance or a short wait before the next line. When the brief asks for full coverage, score the opening, quiet exchanges, reversal and last response in this language. Let the actors breathe between them.

## Render a take locally

Save this example as `turns.json`. Run `python3 scripts/chatter.py turns.json voice.wav mouth.json` from the sound design package with Python 3.10 or newer. Choose fresh output paths. No network, samples, speech engine or third-party libraries are used.

```json
{
  "seconds": 2.8,
  "lines": [
    {"id":"query","actor":"kettle","voice":"puff","intent":"ask","at":0.08,"span":1.04,"beats":3,"hz":386,"pan":-0.13},
    {"id":"reply","actor":"cup","voice":"round","intent":"retort","at":1.38,"span":1.16,"beats":5,"hz":245,"pan":0.13}
  ]
}
```

Use a unique line ID, an actor name, an absolute start `at`, a duration `span` in seconds and a nominal pitch `hz` (125–730). Order each actor's lines by time. Set `beats` to the number of audible gestures. A deterministic variation uses the line ID. Choose `ask`, `retort`, `mutter`, `rush`, `laugh`, `wonder` or `echo`. Optional `pan` runs from −0.85 left to 0.85 right, optional `gain` from 0.05 to 1.6. The renderer allows overlaps between different actors. Keep the important reply clear in mono.

For a hand-directed take add one `notes` entry per beat. Each tuple gives relative offset in seconds, duration in seconds (0.048–1.25), pitch in Hz (95–1100) and fractional end bend (−0.48 to 0.75). For the query above, try `"notes": [[0,0.14,310,0],[0.23,0.26,375,-0.12],[0.57,0.47,405,0.36]]`. Manual notes replace automatic timing and pitch. Retain the other fields. Leave enough room for each release. Render individual actors with the same timeline and IDs for separate stems. Match gains using the reported scale when comparing separate renders.

## Give picture and mix the same clock

The stereo 48 kHz PCM file is a dialogue stem. The JSON track gives each sound a half-open interval `[start, stop)`, an attack length and an absolute `anchor` in sample frames. The anchor locates a high-energy 5 ms window in the isolated sound. Check the actual stress by ear. Divide sample positions by `rate` before mapping to video frames. For a trimmed cue subtract its trim start from the absolute anchor. Recheck after changing the take.

Drive the speaking mouth from closed through the attack, vary its shape with `roundness`, then close it on release. Let a face, antenna, lid or other moving part answer each stress. Keep the listener's mouth still unless the actors overlap. Let a balloon carry exact words when needed. Hold it through short rests so the reader can finish. The syllables communicate intent and rhythm, not intelligible speech. For reduced motion keep the shot stable and retain only the mouth and reaction.

Listen to the whole dry exchange with picture hidden. Check that actor changes, question, interruption and payoff survive. Then mute the film and follow the gaze, contact and mouth closures. Ease music down around dense bursts and back up between thoughts. Check the encoded mix at normal and low levels and in mono. If a line feels like a row of alerts, change its spacing, breath and contour before adding more effects. Record what was heard separately from sample and peak checks.
