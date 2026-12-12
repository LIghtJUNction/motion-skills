# Score an action in Strudel

Write the sound of one action first. Let a phone vibrate against the desk. Stop the motor as the receiver lifts, then leave room for the first consonant. Keep this action on its own stem so the editor can adjust it under speech.

## Play and change the examples

Paste [the receiver](../assets/receiver.strudel) or [the ensemble](../assets/ensemble.strudel) into [Strudel](https://strudel.cc/) and press Play. Each is a complete 24-cycle pattern. The fixed tempo of 0.5 cycles per second gives two seconds per cycle. With four beats per cycle this is 120 BPM. At this tempo a delay of 0.75 cycles moves a click to 1.5 seconds. The receiver uses a low motor buzz, a dry latch and filtered line noise. The ensemble leaves its last two cycles empty so the returning vibration at 44 seconds has space. Change that ending with the story. Avoid a decorative chime on every turn or resolution.

Change the gesture and the instrument for a new film. Try a shorter decay on the click before increasing gain. Mark the contact frame in seconds, convert it to cycles with `seconds * cps` and check where the sound actually starts. A slow attack can place the perceived hit after the scheduled event.

## Render a local stem

Run these commands from the sound design package root. Install the optional browser and the pinned web build once. Reuse an existing Chromium executable with the `CHROMIUM` environment variable if available.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
mkdir -p work
curl -fsSL https://cdn.jsdelivr.net/npm/@strudel/web@1.4.0/dist/index.js -o work/strudel-web.js
export STRUDEL_BUNDLE="$PWD/work/strudel-web.js"
python3 scripts/strudel_render.py assets/receiver.strudel work/foley.wav --seconds 48
python3 scripts/strudel_render.py assets/ensemble.strudel work/music.wav --seconds 48
```

The [renderer](../scripts/strudel_render.py) executes JavaScript in a fresh Chromium context. Run trusted scores and a trusted bundle. Use built-in synthesizers, one constant `setcps` and a final pattern expression. The browser uses a local page and blocks external sample requests. Keep private dialogue in the local mix. Leave room for effect tails within the requested duration. Short renders cut the tail, long renders can repeat the pattern. Noise and reverb can vary between renders.

Each export pairs a 48 kHz stereo WAV with a JSON list of scheduled events. Each entry records `time` and `duration` in seconds and the original Strudel `value` controls. An envelope, a delay repeat or a reverb tail can extend past the event. Inspect the decoded audio before using an onset for lip movement. To keep a separate cue sheet, set `--events work/cues.json`.

## Leave room for the cast

1. Start with a dry take per role. Use the [casting helper](voicebox.md) and audition the same complete thought before choosing a voice. Record each selected ID, language and text. Count distinct voices in the edit separately from the full catalogue.
2. Play two contrasting takes against the same action. Keep them intelligible before cutting one into [rhythmic fragments](rhythmic-voice.md). Place the consonants on the grid and sustain the vowels across the notes. Bring the full cast in on a word the audience already knows.
3. Put the dialogue, music and foley on the same timeline in the [audio plan](audio-plan.md). Lower the accompaniment around words. Check starts, silence, stereo balance, mono fold-down and the encoded peak. Report listening separately from transcription or signal measurements.
