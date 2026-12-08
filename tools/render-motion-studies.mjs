#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STUDIES, studyPlan } from '../studio/motion-studies-scores.mjs';
import { compilePlan } from '../skills/motion-skills/scripts/production-plan.mjs';
import { writeScore } from '../skills/motion-soundtrack/scripts/render-score.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
async function run(command, args) {
  return new Promise((resolvePromise, reject) => {
    const process = spawn(command, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    process.stdout.on('data', data => { out += data; });
    process.stderr.on('data', data => { err += data; });
    process.on('error', reject);
    process.on('close', code => code === 0 ? resolvePromise({ out, err }) : reject(new Error(`${command} exited ${code}: ${err.slice(-4000)}`)));
  });
}
const measurement = stderr => {
  const match = stderr.match(/\{\s*"input_i"[\s\S]*?\}/g)?.at(-1);
  if (!match) throw new Error('FFmpeg did not return loudness measurements.');
  return JSON.parse(match);
};

async function render(study, output) {
  const prefix = join(output, study.id), plan = studyPlan(study), score = study.score();
  compilePlan(plan);
  await writeFile(prefix + '.plan.json', JSON.stringify(plan, null, 2) + '\n');
  await writeFile(prefix + '.score.json', JSON.stringify(score, null, 2) + '\n');
  const signal = await writeScore(score, prefix, plan);
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const pass1 = measurement((await run(ffmpeg, ['-hide_banner', '-nostdin', '-i', prefix + '.mix.wav', '-af', 'loudnorm=I=-18:TP=-2:LRA=9:print_format=json', '-f', 'null', '-'])).err);
  const fields = { measured_I: 'input_i', measured_TP: 'input_tp', measured_LRA: 'input_lra', measured_thresh: 'input_thresh', offset: 'target_offset' };
  for (const key of Object.values(fields)) if (!Number.isFinite(Number(pass1[key]))) throw new Error(`Nonfinite ${key} for ${study.id}.`);
  const filter = 'loudnorm=I=-18:TP=-2:LRA=9:linear=true:print_format=json:' + Object.entries(fields).map(([key, source]) => `${key}=${pass1[source]}`).join(':');
  const pass2 = measurement((await run(ffmpeg, ['-hide_banner', '-nostdin', '-y', '-i', prefix + '.mix.wav', '-af', filter, '-ar', '48000', '-c:a', 'pcm_s24le', prefix + '.master.wav'])).err);
  await run(process.execPath, [join(root, 'tools/render.mjs'), '--scene', join(root, 'studio', study.module), '--plan', prefix + '.plan.json', '--audio', prefix + '.master.wav', '--output', prefix + '.mp4', '--force']);
  const probe = JSON.parse((await run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', prefix + '.mp4'])).out);
  const encoded = measurement((await run(ffmpeg, ['-hide_banner', '-nostdin', '-i', prefix + '.mp4', '-af', 'loudnorm=I=-18:TP=-2:LRA=9:print_format=json', '-f', 'null', '-'])).err);
  const audio = probe.streams.find(stream => stream.codec_type === 'audio');
  const video = probe.streams.find(stream => stream.codec_type === 'video');
  if (!audio || audio.channels !== 2 || !video || Math.abs(Number(video.duration) - plan.video.duration) > 1 / plan.video.fps) throw new Error(`Encoded stream mismatch for ${study.id}.`);
  const report = { id: study.id, evidence: 'authored mechanism and original synthesis study', video: { width: video.width, height: video.height, duration: video.duration, codec: video.codec_name },
    audio: { channels: audio.channels, sampleRate: audio.sample_rate, duration: audio.duration, codec: audio.codec_name },
    signal, mastering: { target: { integratedLufs: -18, truePeakDb: -2, rangeLu: 9 }, pass1, pass2 },
    encoded: { integratedLufs: Number(encoded.input_i), truePeakDb: Number(encoded.input_tp), rangeLu: Number(encoded.input_lra) },
    listeningReview: 'pending', visualReview: 'inspect the encoded contact sheet and transition frames' };
  await writeFile(prefix + '.delivery.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ id: study.id, file: prefix + '.mp4', encoded: report.encoded, audio: report.audio }));
}

try {
  const args = process.argv.slice(2);
  let output = join(root, 'dist/motion-studies'), only;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--out' && args[i + 1]) output = resolve(args[++i]);
    else if (args[i] === '--only' && args[i + 1]) only = args[++i];
    else throw new Error('Usage: node tools/render-motion-studies.mjs [--out DIRECTORY] [--only gesture|representation|material]');
  }
  const selected = only ? STUDIES.filter(study => study.id === only) : STUDIES;
  if (!selected.length) throw new Error(`Unknown study: ${only}`);
  await mkdir(output, { recursive: true });
  for (const study of selected) await render(study, output);
  if (!only) {
    const graph = '[0:v]trim=start=1:end=4,setpts=PTS-STARTPTS[a];[1:v]trim=start=3:end=6,setpts=PTS-STARTPTS[b];[2:v]trim=start=3.5:end=6.5,setpts=PTS-STARTPTS[c];[a][b][c]concat=n=3:v=1:a=0,fps=12,scale=800:-1:flags=lanczos,split[v][p];[p]palettegen=max_colors=96:stats_mode=diff[pal];[v][pal]paletteuse=dither=bayer:bayer_scale=3';
    await run(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-nostdin', '-y', '-i', join(output, 'gesture.mp4'), '-i', join(output, 'representation.mp4'), '-i', join(output, 'material.mp4'), '-filter_complex', graph, '-an', '-loop', '0', join(output, 'motion-studies-preview.gif')]);
    console.log(JSON.stringify({ preview: join(output, 'motion-studies-preview.gif'), silent: true }));
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
