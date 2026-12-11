# Record speech with Voicebox

Use [Voicebox](https://github.com/jamiepine/voicebox) for new spoken performances, including 人声配音、旁白、解说、角色对白 and short vocal cues. Keep a supplied approved take when the job is to edit or mix it. Follow an explicit choice of provider or voice. Music, effects, captions and silent delivery alone need no synthesis.

## Choose a local voice

Run the commands on the machine hosting Voicebox. Start its local backend if needed. On a machine with the optional `voicebox-motion.service` user unit, use `systemctl --user start voicebox-motion`. Wait for the local API to respond. Voicebox 0.7.3 supports the following requests.

```sh
curl -fsS http://127.0.0.1:17493/v1/audio/voices
curl -fsS http://127.0.0.1:17493/models/status
```

Match a listed voice ID and language with a downloaded model. The voice list includes presets whose weights or voice files may still be missing. Use a preset or an authorized profile. Never upload a learning reference or infer cloning permission from it. If the service, engine or preset is unavailable, report the missing item and keep the script and cue plan usable. Do not silently switch providers.

## Direct the exchange before mixing

For conversational Mandarin, audition an expressive model such as Qwen CustomVoice 1.7B first when available. Keep a connected question and answer together during review. Give each speaker a reason to speak. Distinguish an absent-minded first question from a startled follow-up. Leave time for a reluctant reply and let a quick correction come in earlier. Avoid evening out the rhythm by accelerating every line.

Run from the resolved `motion-sound-design` package root. Use the 1.7B example only with its weights installed. Keep acting direction in `--instructions` and put only spoken words on stdin.

```sh
printf '%s' '哎，下雨了？我衣服还没收呢。……那刚才那声雷呢？' | python3 scripts/voicebox.py --model qwen-custom-voice-1.7B --voice qwen_custom_voice:Vivian --instructions '听到雨声，正要起身收衣服。后来听到一声巨响，回头问家里人，带点疑惑。' rain-a.wav
printf '%s' '没下雨，我煎鸡蛋呢。……那是我锅盖掉了。' | python3 scripts/voicebox.py --model qwen-custom-voice-1.7B --voice qwen_custom_voice:Dylan --instructions '在厨房里忙着，先赶紧叫住对方。后面有点不好意思，声音低下来。' rain-b.wav
```

These two takes each contain one character’s turns. Find the pause between turns in the actual recording. Interleave the first question, the quick correction, the sound of the falling lid, the follow-up and the admission. An ellipsis gives the actor room to pause. Its duration varies. Keep the first rushing reply clear of important words and save the hesitation for the admission. Leave the voice at its recorded speed and move the picture to match.

When dialogue sounds mechanical, audition the dry exchange first. If everyone sounds like they are reciting captions, give each speaker a concrete reason to interrupt, hesitate or change their mind. Preserve locked copy. For editable copy, say only what the listener needs. If a voice stays strained or sings every ending, try a different delivery or preset with the same words. If the voices work alone but the exchange drags, edit the gaps between turns while preserving breaths and word endings. Keep a short dry comparison. Transcription checks words only. Keep naturalness pending until heard.

## Sketch timing with Kokoro

For a quick timing draft, these Mandarin presets require Kokoro, its Chinese language dependencies and the corresponding voice files. Use a fresh filename for each take.

```sh
printf '%s' '下雨了？我衣服还没收呢。' | python3 scripts/voicebox.py --model kokoro --voice kokoro:zf_xiaobei draft-01.wav
printf '%s' '没下雨，我煎鸡蛋呢。' | python3 scripts/voicebox.py --model kokoro --voice kokoro:zm_yunxi draft-02.wav
```

Keep one voice ID per character. For narration, try a connected thought at natural speed, then compare a brisk take using `--speed 1.06` or tighter wording. Keep stage directions out of spoken text. Kokoro ignores acting instructions. Check names, numbers, endings and reply gaps by ear.

## Time the picture

Keep the dry WAV and its printed settings with each line ID. The reported duration covers the whole file, including silence. Mark the heard onset, stress and tail in the selected take. Use those landmarks for [cue placement](audio-plan.md), reactions, mouth activity and [captions](narration-captions.md). Recheck timing after a retake or speed change. Listen to the encoded mix on its own and in mono with music and effects present. Stop an on-demand service you started once the takes are saved.
