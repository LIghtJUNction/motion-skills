#!/usr/bin/env node
import { createRequire } from 'node:module';
import { access, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve, basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { compilePlan, parseFps } from '../skills/motion-skills/scripts/production-plan.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const help = `Motion Skills — project demonstration video and poster export

Exports the bundled film in studio/film.mjs.
promo/storyboard.json is descriptive and is not loaded as render input.
New product films require their own creative direction and authored scenes.

Usage:
  npm run render -- --output dist/promo.mp4
  npm run render -- --audio dist/soundtrack.wav --output dist/promo.mp4
  npm run render -- --poster 12 --output dist/poster.png
  npm run render -- --scene path/to/product-scene.mjs --duration 24 --output dist/product.mp4
  npm run render -- --scene path/to/product-scene.mjs --plan path/to/plan.json --output dist/product.mp4

Options:
  --output PATH       Destination MP4, or PNG for --poster
  --width PIXELS      Canvas width (default 1920)
  --height PIXELS     Canvas height (default 1080)
  --fps NUMBER        Output frame rate (default 60)
  --duration SECONDS  Video length (default 36)
  --poster SECONDS    Export one frame instead of video
  --audio PATH        Optional soundtrack; padded or trimmed to the video
  --font PATH         Register a font file as DejaVu Sans (or set FONT_PATH)
  --scene PATH        Custom module exporting render(ctx, seconds, width, height, plan)
  --plan PATH         Production plan supplying settings and timing; requires --scene
  --shutter-samples N Average 2..16 subframes in linear light (180° shutter, --plan video only)
  --force             Replace an existing output file
  --help              Print this help

Requires Node.js >=20 and npm install. Video export also requires FFmpeg.
Install the DejaVu Sans font, or provide --font /absolute/path/font.ttf.
FFMPEG_PATH can select a particular FFmpeg executable.
`;

async function parse(argv) {
  const opts = { width: 1920, height: 1080, fps: 60, duration: 36, force: false };
  const values = new Set(['output', 'width', 'height', 'fps', 'duration', 'poster', 'audio', 'font', 'scene', 'plan', 'shutter-samples']);
  const explicit = new Set();
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--help' || flag === '-h') return { help: true };
    if (flag === '--force') { opts.force = true; continue; }
    if (!flag.startsWith('--') || !values.has(flag.slice(2))) throw new Error(`Unknown option: ${flag}`);
    const key = flag.slice(2), value = argv[++i];
    if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
    opts[key] = ['output', 'audio', 'font', 'scene', 'plan', 'fps'].includes(key) ? value : Number(value);
    explicit.add(key);
  }
  if (explicit.has('shutter-samples')) {
    const count = opts['shutter-samples'];
    if (!Number.isInteger(count) || count < 2 || count > 16 || !opts.plan || opts.poster !== undefined) {
      throw new Error('--shutter-samples requires an integer from 2 to 16 and a --plan video export.');
    }
  }
  if (opts.plan) {
    if (!opts.scene) throw new Error('--plan requires an explicit --scene that implements the production plan.');
    opts.plan = resolve(opts.plan);
    const plan = JSON.parse(await readFile(opts.plan, 'utf8'));
    opts.productionPlan = compilePlan(plan);
    for (const key of ['width', 'height', 'fps', 'duration']) {
      const expected = opts.productionPlan.video[key];
      const actual = key === 'fps' && explicit.has(key) ? parseFps(opts[key].includes('/') ? opts[key] : Number(opts[key])) : opts[key];
      if (explicit.has(key) && (!Number.isFinite(actual) || Math.abs(actual - expected) > 1e-9)) {
        throw new Error(`--${key} conflicts with --plan: expected ${expected}, received ${opts[key]}.`);
      }
      opts[key] = expected;
    }
    opts.frameRate = String(plan.video.fps).trim();
    if (opts.productionPlan.video.codec && opts.productionPlan.video.codec !== 'h264') {
      throw new Error('This renderer supports the h264 video codec; the production plan requests another codec.');
    }
    if (opts.productionPlan.video.pixel_format && opts.productionPlan.video.pixel_format !== 'yuv420p') {
      throw new Error('This renderer supports yuv420p; the production plan requests another pixel format.');
    }
    if (opts.poster === undefined) {
      if (opts.productionPlan.video.audio === 'required' && !opts.audio) throw new Error('The production plan requires an audio track; supply --audio.');
      if (opts.productionPlan.video.audio === 'forbidden' && opts.audio) throw new Error('The production plan forbids an audio track; remove --audio.');
    }
  } else {
    opts.fps = Number(opts.fps);
    opts.frameRate = String(opts.fps);
  }
  for (const key of ['width', 'height']) {
    if (!Number.isInteger(opts[key]) || opts[key] < 64 || opts[key] > 7680) throw new Error(`${key} must be an integer from 64 to 7680.`);
  }
  if (!Number.isFinite(opts.fps) || opts.fps < 1 || opts.fps > 120 || (!opts.plan && !Number.isInteger(opts.fps))) {
    throw new Error(opts.plan ? 'fps must be a finite number from 1 to 120.' : 'fps must be an integer from 1 to 120.');
  }
  if (!Number.isFinite(opts.duration) || opts.duration <= 0 || opts.duration > 600) throw new Error('duration must be greater than zero and at most 600 seconds.');
  if (opts.poster !== undefined && (!Number.isFinite(opts.poster) || opts.poster < 0)) throw new Error('poster time must be a finite, nonnegative number.');
  if (opts.plan && opts.poster !== undefined && opts.poster >= opts.duration) throw new Error('poster time must be before the production plan duration.');
  if (opts.poster === undefined && (opts.width % 2 || opts.height % 2)) throw new Error('H.264 export requires even width and height.');
  if (opts.poster !== undefined && opts.audio) throw new Error('--audio applies only to video export.');
  if (opts.scene && opts.poster === undefined && !explicit.has('duration') && !opts.plan) throw new Error('A custom --scene requires an explicit --duration or --plan derived from its shot plan.');
  if (opts.scene) opts.scene = resolve(opts.scene);
  opts.output = resolve(opts.output || (opts.poster === undefined ? 'dist/motion-skills-promo.mp4' : 'dist/poster.png'));
  const expected = opts.poster === undefined ? '.mp4' : '.png';
  if (extname(opts.output).toLowerCase() !== expected) throw new Error(`Output must use the ${expected} extension.`);
  if (opts.audio) opts.audio = resolve(opts.audio);
  if (opts.font || process.env.FONT_PATH) opts.font = resolve(opts.font || process.env.FONT_PATH);
  return opts;
}

async function loadCanvas() {
  const require = createRequire(import.meta.url);
  try { return require('@napi-rs/canvas'); }
  catch (error) {
    // Hosted runtimes may provide the same pinned dependency centrally.
    if (error.code === 'MODULE_NOT_FOUND' && process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) {
      try { return require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas')); }
      catch { /* Preserve the actionable installation message below. */ }
    }
    throw new Error('Canvas dependency is unavailable. Run npm install.', { cause: error });
  }
}

async function exists(path) { try { await access(path); return true; } catch { return false; } }

async function main() {
  const opts = await parse(process.argv.slice(2));
  if (opts.help) { process.stdout.write(help); return; }
  if (await exists(opts.output) && !opts.force) throw new Error(`Output already exists: ${opts.output}. Choose another path or use --force.`);
  if (opts.audio && !await exists(opts.audio)) throw new Error(`Audio file does not exist: ${opts.audio}`);
  await mkdir(dirname(opts.output), { recursive: true });
  const temporary = join(dirname(opts.output), `.${basename(opts.output, extname(opts.output))}.part-${process.pid}${extname(opts.output)}`);
  const { createCanvas, GlobalFonts } = await loadCanvas();
  if (opts.font && !GlobalFonts.registerFromPath(opts.font, 'DejaVu Sans')) throw new Error(`Could not load font: ${opts.font}`);
  if (!GlobalFonts.has('DejaVu Sans')) throw new Error('DejaVu Sans is unavailable. Install fonts-dejavu-core (Debian/Ubuntu) or pass --font /absolute/path/font.ttf.');
  const scene = opts.scene || join(root, 'studio', 'film.mjs');
  const { render } = await import(pathToFileURL(scene).href);
  if (typeof render !== 'function') throw new Error(`${scene} must export render(ctx, seconds, width, height, plan).`);
  const canvas = createCanvas(opts.width, opts.height), ctx = canvas.getContext('2d');
  async function frame(t) {
    ctx.reset();
    await render(ctx, t, opts.width, opts.height, opts.productionPlan);
  }
  if (opts.poster !== undefined) {
    try {
      await frame(opts.poster);
      await writeFile(temporary, canvas.toBuffer('image/png'));
      await rename(temporary, opts.output);
      process.stdout.write(`Poster saved: ${opts.output}\n`);
    } finally { await rm(temporary, { force: true }); }
    return;
  }

  const frameCount = opts.productionPlan?.frameCount ?? Math.max(1, Math.round(opts.duration * opts.fps));
  const expose = opts['shutter-samples']
    ? (await import('../skills/motion-skills/scripts/shutter.mjs')).createExposure(opts.productionPlan, opts['shutter-samples'])
    : null;
  const draw = async seconds => { await frame(seconds); return canvas.data(); };
  const actualDuration = frameCount / opts.fps;
  const args = ['-hide_banner', '-loglevel', 'warning', '-y', '-f', 'rawvideo', '-pixel_format', 'rgba',
    '-video_size', `${opts.width}x${opts.height}`, '-framerate', opts.frameRate, '-i', 'pipe:0'];
  if (opts.audio) args.push('-i', opts.audio);
  args.push('-map', '0:v:0', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-threads', '4');
  if (opts.audio) args.push('-map', '1:a:0', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k');
  else args.push('-an');
  args.push('-t', String(actualDuration), '-movflags', '+faststart', temporary);
  const encoder = spawn(process.env.FFMPEG_PATH || 'ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let encoderLog = '', encoderError = null, exitResult = null;
  encoder.stderr.on('data', chunk => { encoderLog = (encoderLog + chunk.toString()).slice(-8192); });
  encoder.stdin.on('error', error => { encoderError = error; });
  const ended = new Promise(resolveExit => {
    encoder.once('error', error => { encoderError = error; exitResult = { code: null, signal: null }; resolveExit(exitResult); });
    encoder.once('close', (code, signal) => { exitResult = { code, signal }; resolveExit(exitResult); });
  });
  const started = Date.now();
  try {
    for (let i = 0; i < frameCount; i++) {
      if (encoderError || exitResult) throw new Error('FFmpeg stopped before all frames were rendered.');
      const pixels = expose ? await expose(i, draw) : await draw(i / opts.fps);
      if (!encoder.stdin.write(pixels)) {
        await Promise.race([once(encoder.stdin, 'drain'), ended]);
        if (encoderError || exitResult) throw new Error('FFmpeg stopped while receiving frames.');
      }
      if (i === 0 || (i + 1) % Math.max(1, Math.round(opts.fps * 2)) === 0 || i + 1 === frameCount) {
        process.stdout.write(`Rendered ${i + 1}/${frameCount} frames (${((i + 1) / opts.fps).toFixed(1)}s)\n`);
      }
    }
    encoder.stdin.end();
    const result = await ended;
    if (result.code !== 0 || encoderError) throw new Error(`FFmpeg exited with ${result.code ?? result.signal ?? 'an error'}.`);
    await rename(temporary, opts.output);
    process.stdout.write(`Saved ${opts.output}\n${opts.width}×${opts.height}, ${opts.fps} fps, ${actualDuration.toFixed(3)}s; export took ${((Date.now() - started) / 1000).toFixed(1)}s.\n`);
  } catch (error) {
    encoder.stdin.destroy();
    if (!exitResult) encoder.kill('SIGTERM');
    await ended;
    throw new Error(`${error.message}${encoderError ? ` ${encoderError.message}` : ''}${encoderLog ? `\n${encoderLog.trim()}` : ''}`, { cause: error });
  } finally { await rm(temporary, { force: true }); }
}

main().catch(error => { process.stderr.write(`Render failed: ${error.message}\n`); process.exitCode = 1; });
