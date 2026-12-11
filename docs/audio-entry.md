# 音频入口与安装复现 / Audio entry and installation check

[中文指南](guide.zh-CN.md) · [English guide](guide.md)

## 安装核验

2026-12-11 核对公开 main：`d5c9196059568d06a086141ad5e44780905dfd87`。
仓库 package.json 的 `motion-skills@0.4.0` 标记为 `private: true`；安装入口是 GitHub 技能包，不是同名 npm 运行库。官方 CLI：[vercel-labs/skills](https://github.com/vercel-labs/skills)。本次实际使用 `skills@1.10.1`：

```bash
mkdir motion-install-check
cd motion-install-check
npx --yes skills@1.10.1 add LIghtJUNction/motion-skills --skill motion-skills --agent codex --yes
node .agents/skills/motion-skills/scripts/list-skills.mjs
```

项目安装成功，输出 `Installed 1 skill`。解析结果中的 `motion-sound-design` 为 `status: bundled`，包含 `package_root`；读取该目录中的 `REFERENCE.md`，脚本从该目录解析。不要假定独立子技能已经注册。安装命令跟随远端当前版本；上面的 SHA 是本次证据基线，不是命令锁定的版本。锁定 CLI 的 `npx --yes skills@1.10.1 check` 仍可运行；本次退出码为 0，报告没有被跟踪的全局技能。此命令检查全局更新，不证明上述项目安装状态。全局安装及更新统一见[安装指南](guide.zh-CN.md#安装主技能)。

## 可执行的音频验证

从刚安装的项目根目录运行，无需语音服务：

```bash
python3 -B -m unittest discover \
  -s .agents/skills/motion-skills/resources/techniques/motion-sound-design/scripts \
  -p 'test_audio_plan.py' -v
```

需要 Python 3、FFmpeg、FFprobe。测试使用临时合成音频验证混音、编码与测量；不生成中文配音或歌声。真实项目使用同一目录的 `audio-plan.py`，按[共享时间轴与混音清单](../skills/motion-sound-design/references/audio-plan.md)执行 compile → render → inspect。配唱录音也可作为已有音轨输入；这里没有独立歌声合成实现。

## 实际配音入口（有条件）

[Voicebox 官方仓库](https://github.com/jamiepine/voicebox)提供同机语音服务。只有在当前云端已安装服务、所选模型及合法声音预设时，才查询 `http://127.0.0.1:17493/v1/models` 与 `/v1/audio/voices`，把返回的匹配 ID 填入下列参数：

```bash
printf '%s' '先看这条线，再看它怎样改变。' | python3 \
  .agents/skills/motion-skills/resources/techniques/motion-sound-design/scripts/voicebox.py \
  /tmp/motion-take.wav --model MODEL_ID --voice VOICE_ID
```

输出必须是尚不存在的 WAV 路径。脚本只访问本机 loopback，不要把用户设备作为服务后端。先按[自然中文配音方法](../skills/motion-sound-design/references/natural-mandarin-direction.md)准备整句试听，再接共享混音入口。

本次已验证安装、资料解析和音频测试；没有安装 Voicebox、下载权重、访问用户设备、执行真实语音或歌声合成，也未完成听审。CLI 帮助与仓库脚本证明接口及前提，不证明生成质量。
