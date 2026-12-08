#!/usr/bin/env node
// Short neutral cue synthesized from the exact plan used by the scene.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { compilePlan } from '../../skills/motion-skills/scripts/production-plan.mjs';

async function main() {
  const [input, output, ...extra] = process.argv.slice(2);
  if (!input || !output || extra.length) throw new Error('Usage: node tests/production/score.mjs PLAN.json OUTPUT.wav');
  const plan = compilePlan(JSON.parse(await readFile(resolve(input), 'utf8')));
  if (plan.video.audio === 'forbidden') throw new Error('The plan forbids an audio track.');
  const rate = 48000, count = Math.ceil(plan.frameCount / plan.video.fps * rate);
  const pcm = new Float32Array(count);
  for (const cue of plan.sound_cues) {
    const start = Math.round(cue.at * rate), length = Math.round(cue.duration * rate);
    for (let i = 0; i < length && start + i < count; i++) {
      const t = i / rate;
      const envelope = Math.min(1, t / 0.004) * Math.exp(-28 * t) * (1 - i / length);
      pcm[start + i] += 0.2 * Math.sin(2 * Math.PI * 660 * t) * envelope;
    }
  }
  const wav = Buffer.alloc(44 + count * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(count * 2, 40);
  for (let i = 0; i < count; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), 44 + i * 2);
  await mkdir(dirname(resolve(output)), { recursive: true });
  await writeFile(resolve(output), wav, { flag: 'wx' });
  process.stdout.write(`Synthesized ${plan.sound_cues.length} plan-linked cue(s) into ${resolve(output)}\n`);
}

main().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
