import {createServer} from 'node:http';
import {readFile, mkdir, writeFile, stat} from 'node:fs/promises';
import {dirname, resolve, join, relative, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {getStudy} from './plan.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2), options = {};
const known = new Set(['--variant', '--output', '--width', '--height', '--fps', '--stills']);
for (let i = 0; i < argv.length; i += 2) {
  if (!known.has(argv[i]) || argv[i + 1] === undefined || argv[i + 1].startsWith('--')) {
    throw new Error('Usage: node studio/process-study/render.mjs --variant pavilion|glyph --output dist/process-study/pavilion.mp4 [--width 1280 --height 720 --fps 24] [--stills key|0,4,8]');
  }
  options[argv[i]] = argv[i + 1];
}
const variant = options['--variant'] || 'pavilion', study = getStudy(variant);
const output = resolve(options['--output'] || join(root, 'dist/process-study', `${variant}.mp4`));
const width = Number(options['--width'] || 1280), height = Number(options['--height'] || 720), fps = Number(options['--fps'] || 24);
if (extname(output) !== '.mp4') throw new Error('--output must be a .mp4 path.');
if (![width, height].every(n => Number.isInteger(n) && n >= 64 && n % 2 === 0) || !Number.isInteger(fps) || fps < 1 || fps > 60) {
  throw new Error('Use even dimensions >=64 and integer fps in [1,60].');
}
const stillTimes = options['--stills'] === 'key' ? study.keyframes : options['--stills'] ? options['--stills'].split(',').map(Number) : null;
if (stillTimes?.some(t => !Number.isFinite(t) || t < 0 || t > study.duration)) throw new Error('Still timestamps must lie inside the study duration.');
const directory = dirname(output), imageDirectory = join(directory, `${variant}-frames`);
await mkdir(directory, {recursive: true});
await mkdir(imageDirectory, {recursive: true});
const require = createRequire(import.meta.url);
let chromium;
try {({chromium} = require('playwright'));}
catch {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw new Error('The repository Playwright dependency is required.');
  ({chromium} = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright')));
}
const threeRoot = process.env.MOTION_THREE_ROOT ? resolve(process.env.MOTION_THREE_ROOT) : join(root, 'node_modules/three');
const server = createServer(async (request, response) => {
  try {
    const urlPath = decodeURIComponent(new URL(request.url, 'http://local').pathname);
    const three = urlPath.startsWith('/node_modules/three/'), base = three ? threeRoot : root;
    const path = resolve(base, three ? urlPath.slice('/node_modules/three/'.length) : '.' + urlPath);
    const local = relative(base, path);
    if (!local || local.startsWith('..')) throw new Error('Path outside study root.');
    response.setHeader('Content-Type', {'.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html'}[extname(path)] || 'application/octet-stream');
    response.end(await readFile(path));
  } catch {
    response.writeHead(404); response.end('Not found');
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser, encoder;
const errors = [];
try {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {}),
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
  });
  const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: 1});
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(`http://127.0.0.1:${server.address().port}/studio/process-study/index.html?variant=${variant}&width=${width}&height=${height}`);
  await page.waitForFunction(() => window.__motionReady === true);
  async function capture(time, type = 'image/png') {
    const result = await page.evaluate(({time, type}) => ({
      state: window.renderFrame(time),
      image: document.querySelector('canvas').toDataURL(type, 0.96),
    }), {time, type});
    if (errors.length) throw new Error(errors.join('\n'));
    return {state: result.state, buffer: Buffer.from(result.image.split(',')[1], 'base64')};
  }

  // Render the same state before and after distant seeks. This detects scene
  // accumulation and camera-dependent state without asserting visual quality.
  const seekTime = variant === 'pavilion' ? 8.6 : 5.8;
  const first = await capture(seekTime);
  await capture(study.duration); await capture(0);
  const repeated = await capture(seekTime);
  const digest = data => createHash('sha256').update(data).digest('hex');
  if (digest(first.buffer) !== digest(repeated.buffer)) throw new Error('Out-of-order seeking changed the rendered image.');

  const samples = [];
  for (const time of stillTimes || study.keyframes) {
    const {state, buffer} = await capture(time);
    const file = join(imageDirectory, `${time.toFixed(3)}.png`);
    await writeFile(file, buffer); samples.push({time, file: relative(directory, file), state});
  }
  const report = {
    variant, evidence: study.evidence, duration: study.duration, width, height, fps,
    audio: 'none', seekCheck: {time: seekTime, identical: true},
    finalHold: study.finalHold, samples, errors,
    visualReview: 'not-reviewed', playbackReview: 'not-reviewed',
  };
  if (!stillTimes) {
    const frameCount = study.duration * fps;
    encoder = spawn(process.env.FFMPEG_PATH || 'ffmpeg', [
      '-v', 'error', '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0',
      '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-an', '-c:v', 'libx264',
      '-preset', 'medium', '-crf', '19', '-threads', '4', '-t', String(study.duration), '-movflags', '+faststart', output,
    ], {stdio: ['pipe', 'ignore', 'pipe']});
    let log = ''; encoder.stderr.on('data', bytes => {log += bytes;}); encoder.stdin.on('error', () => {});
    const complete = once(encoder, 'close'); complete.catch(() => {});
    for (let frame = 0; frame < frameCount; frame++) {
      const {buffer} = await capture(frame / fps, 'image/jpeg');
      if (encoder.exitCode !== null || encoder.stdin.destroyed) throw new Error(log || 'Encoder exited before final frame.');
      if (!encoder.stdin.write(buffer)) await Promise.race([
        once(encoder.stdin, 'drain'),
        complete.then(([code]) => {throw new Error(log || `Encoder exited early (${code}).`);}),
      ]);
      if (frame % 48 === 0) console.log(JSON.stringify({variant, frame, total: frameCount}));
    }
    encoder.stdin.end();
    const [code] = await complete; if (code !== 0) throw new Error(log || `Encoder exited (${code}).`);
    Object.assign(report, {file: output, frames: frameCount, bytes: (await stat(output)).size});
  }
  const reportPath = join(directory, `${variant}-${stillTimes ? 'stills' : 'render'}.json`);
  await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({variant, report: reportPath, ...(stillTimes ? {stills: samples.length} : {file: output, frames: report.frames, bytes: report.bytes}), seekCheck: true}));
} finally {
  if (encoder && encoder.exitCode === null) encoder.kill('SIGTERM');
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
