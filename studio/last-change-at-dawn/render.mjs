#!/usr/bin/env node
// Render the shared timeline. PNG stills and the final film use the same scene.
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile, access } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const root = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
let canvasModule;
try { canvasModule = require('@napi-rs/canvas'); }
catch (error) {
  const runtime = process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
  if (!runtime) throw new Error('Install @napi-rs/canvas with npm install before rendering.', { cause: error });
  canvasModule = require(join(runtime, '@napi-rs/canvas'));
}
const { createCanvas, GlobalFonts } = canvasModule;
const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  if (index < 0) return fallback;
  if (!args[index + 1] || args[index + 1].startsWith('--')) throw new Error(`Missing value for ${name}`);
  return args[index + 1];
}
const plan = JSON.parse(await readFile(join(root, 'timeline.json'), 'utf8'));
const width = Number(option('--width', plan.width));
const height = Number(option('--height', plan.height));
const fps = Number(option('--fps', plan.fps));
for (const [key, value] of Object.entries({ width, height, fps })) {
  if (!Number.isInteger(value) || value <= 0) throw new Error(`Invalid ${key}: ${value}`);
}
if (width % 2 || height % 2) throw new Error('H.264 output dimensions must be even.');
const still = option('--still', null);
const output = resolve(option('--output', join(root, still === null ? 'last-change-at-dawn.mp4' : 'still.png')));
const fontPaths = [
  [process.env.CJK_FONT_PATH || '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', 'Noto Sans CJK SC'],
  [process.env.CJK_BOLD_FONT_PATH || '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 'Noto Sans CJK SC'],
  [process.env.CJK_SERIF_FONT_PATH || '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc', 'Noto Serif CJK SC'],
];
for (const [path, family] of fontPaths) {
  try { await access(path); GlobalFonts.registerFromPath(path, family); }
  catch { /* Platform-installed fonts can also provide these families. */ }
}
if (!GlobalFonts.has('Noto Sans CJK SC')) throw new Error('A Chinese font is required. Set CJK_FONT_PATH to NotoSansCJK-Regular.ttc.');
const scene = await import('./scene.mjs');
if (scene.loadAssets) await scene.loadAssets();
await mkdir(dirname(output), { recursive: true });
const canvas = createCanvas(width, height);
const ctx = canvas.getContext('2d');
if (still !== null) {
  const time = Number(still);
  if (!Number.isFinite(time) || time < 0 || time >= plan.duration) throw new Error('Still time must lie inside the film.');
  scene.render(ctx, time, width, height);
  await writeFile(output, canvas.toBuffer('image/png'));
  console.log(JSON.stringify({ output, time, width, height }));
  process.exit(0);
}

const audio = resolve(option('--audio', join(root, 'audio/mix.wav')));
await access(audio);
const frameCount = Math.round(plan.duration * fps);
if (Math.abs(frameCount / fps - plan.duration) > 1e-6) throw new Error('Duration must resolve to a whole number of frames.');
const encoderArgs = [
  '-y', '-hide_banner', '-loglevel', 'warning',
  '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', `${width}x${height}`,
  '-framerate', String(fps), '-i', 'pipe:0', '-i', audio,
  '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', 'medium',
  '-crf', '18', '-pix_fmt', 'yuv420p', '-threads', '4', '-c:a', 'aac', '-b:a', '192k',
  '-metadata', `title=${plan.title}`, '-metadata',
  'comment=Original anime motion comic with generated portrait artwork, licensed photographs and synthetic preset voices.',
  '-t', String(plan.duration), '-movflags', '+faststart', output,
];
const encoder = spawn('ffmpeg', encoderArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
let errorText = '';
let pipeError = null;
encoder.stderr.on('data', data => { errorText = (errorText + data.toString()).slice(-16000); });
encoder.stdin.on('error', error => { pipeError = error; });
const done = new Promise((resolveDone, rejectDone) => {
  encoder.once('error', rejectDone);
  encoder.once('close', resolveDone);
});
for (let frame = 0; frame < frameCount; frame++) {
  ctx.reset();
  scene.render(ctx, frame / fps, width, height);
  if (pipeError) throw new Error(errorText || pipeError.message);
  if (!encoder.stdin.write(canvas.data())) await Promise.race([once(encoder.stdin, 'drain'), done]);
  if (frame % (fps * 5) === 0) console.log(`Rendered ${(frame / fps).toFixed(1)} / ${plan.duration} s`);
}
encoder.stdin.end();
const code = await done;
if (code !== 0) throw new Error(errorText || `FFmpeg exited ${code}`);
console.log(JSON.stringify({ output, duration: plan.duration, width, height, fps, frames: frameCount }));
