# Record a line with Voicebox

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
printf '%s' '外面下雨了吗？' | python3 scripts/voicebox.py --model qwen-custom-voice-1.7B --voice qwen_custom_voice:Serena --instructions '听见窗外有沙沙声，随口轻声问身边的人，带一点好奇。' rain-01.wav
printf '%s' '我在厨房煎鸡蛋呢。' | python3 scripts/voicebox.py --model qwen-custom-voice-1.7B --voice qwen_custom_voice:Dylan --instructions '一边做饭一边笑着答话，煎鸡蛋三个字说清楚，句尾轻轻带过。' rain-02.wav
```

For an unnatural take, change the performance or casting before editing speed. Compare a second reading against the same scene. Listen for stress, trailing syllables, breath and the response to the previous speaker. Transcription checks words only. Keep naturalness pending until heard.

## Sketch timing with Kokoro

For a quick timing draft, these Mandarin presets require Kokoro, its Chinese language dependencies and the corresponding voice files. Use a fresh filename for each take.

```sh
printf '%s' '外面下雨了吗？' | python3 scripts/voicebox.py --model kokoro --voice kokoro:zf_xiaobei draft-01.wav
printf '%s' '我在厨房煎鸡蛋呢。' | python3 scripts/voicebox.py --model kokoro --voice kokoro:zm_yunxi draft-02.wav
```

Keep one voice ID per character. For narration, try a connected thought at natural speed, then compare a brisk take using `--speed 1.06` or tighter wording. Keep stage directions out of spoken text. Kokoro ignores acting instructions. Check names, numbers, endings and reply gaps by ear.

## Time the picture

Keep the dry WAV and its printed settings with each line ID. The reported duration covers the whole file, including silence. Mark the heard onset, stress and tail in the selected take. Use those landmarks for [cue placement](audio-plan.md), reactions, mouth activity and [captions](narration-captions.md). Recheck timing after a retake or speed change. Listen to the encoded mix on its own and in mono with music and effects present. Stop an on-demand service you started once the takes are saved.
