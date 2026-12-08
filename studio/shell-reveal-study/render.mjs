#!/usr/bin/env node
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile, stat} from 'node:fs/promises';
import {resolve, dirname, join, relative, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../..');
const plan = JSON.parse(await readFile(join(here, 'plan.json'), 'utf8'));
const argv = process.argv.slice(2), opt = (key, fallback) => {const i = argv.indexOf(key); return i < 0 ? fallback : argv[i + 1];};
const output = resolve(opt('--output', join(root, 'dist/shell-reveal-study')));
const width = Number(opt('--width', plan.video.width)), height = Number(opt('--height', plan.video.height));
const fps = Number(opt('--fps', plan.video.fps)), duration = plan.video.duration;
const stills = opt('--stills', ''), audio = resolve(opt('--audio', join(output, 'audio.mix.wav')));
if (![width, height].every(n => Number.isInteger(n) && n >= 64 && n % 2 === 0) || !Number.isFinite(fps) || fps < 1 || fps > 60 || !Number.isFinite(duration) || duration <= 0) throw Error('Invalid render dimensions, frame rate or plan duration.');
if (!stills && !(await stat(audio)).isFile()) throw Error('This study requires its original soundtrack; render score.mjs first or supply --audio.');
await mkdir(output, {recursive: true});
const require = createRequire(import.meta.url);
let chromium;
try {({chromium} = require('playwright'));} catch {
  const modules = process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
  if (!modules) throw Error('Use installed Playwright or set CODEX_PRIMARY_RUNTIME_NODE_MODULES.');
  ({chromium} = require(join(modules, 'playwright')));
}
const threeRoot = process.env.MOTION_THREE_ROOT ? resolve(process.env.MOTION_THREE_ROOT) : join(root, 'node_modules/three');
await stat(join(threeRoot, 'build/three.module.js'));
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    const isThree = path.startsWith('/node_modules/three/'), base = isThree ? threeRoot : root;
    const file = resolve(base, isThree ? path.slice('/node_modules/three/'.length) : '.' + path), rel = relative(base, file);
    if (!rel || rel.startsWith('..')) throw Error('Invalid path');
    res.setHeader('Content-Type', ({'.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json'}[extname(file)] || 'application/octet-stream'));
    res.end(await readFile(file));
  } catch {res.writeHead(404); res.end('Not found');}
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser, encoder;
const errors = [];
try {
  browser = await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {}), headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox']});
  const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: 1});
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(`http://127.0.0.1:${server.address().port}/studio/shell-reveal-study/index.html?width=${width}&height=${height}`);
  await page.waitForFunction(() => window.__motionReady === true, undefined, {timeout: 120000});
  const metadata = await page.evaluate(() => window.__motionMeta);
  async function capture(t, type = 'image/png') {
    const result = await page.evaluate(({t, type}) => ({state: window.renderFrame(t), image: document.querySelector('canvas').toDataURL(type, .97)}), {t, type});
    if (errors.length) throw Error(errors.join('\n'));
    return {state: result.state, buffer: Buffer.from(result.image.split(',')[1], 'base64')};
  }
  if (stills) {
    const hashes = new Map(), frames = [];
    for (const t of stills.split(',').map(Number)) {
      if (!Number.isFinite(t) || t < 0 || t > duration) throw Error('Still time is outside the shared plan.');
      const {state, buffer} = await capture(t), hash = createHash('sha256').update(buffer).digest('hex');
      if (hashes.has(t) && hashes.get(t) !== hash) throw Error(`Order-dependent image at ${t}s`);
      hashes.set(t, hash);
      const file = join(output, `frame-${t}.png`);
      await writeFile(file, buffer);
      frames.push({time: t, file, sha256: hash, ...state});
      console.log(JSON.stringify({stage: 'still', time: t, file, activeMaterial: state.activeMaterial}));
    }
    await writeFile(join(output, 'stills.json'), JSON.stringify({width, height, ...metadata, frames, errors}, null, 2) + '\n');
  } else {
    const destination = join(output, 'shell-reveal-study.mp4'), frames = Math.round(duration * fps);
    encoder = spawn(process.env.FFMPEG_PATH || 'ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0', '-i', audio,
      '-vf', 'colorspace=ispace=bt470bg:irange=pc:iprimaries=bt709:itrc=iec61966-2-1:space=bt709:range=tv:primaries=bt709:trc=bt709:format=yuv420p',
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_trc', 'bt709', '-color_primaries', 'bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-threads', '4',
      '-c:a', 'aac', '-b:a', '192k', '-t', String(duration), '-movflags', '+faststart', destination], {stdio: ['pipe', 'ignore', 'pipe']});
    let log = '';
    encoder.stderr.on('data', data => log += data);
    encoder.stdin.on('error', () => {});
    const complete = once(encoder, 'close');
    complete.catch(() => {});
    const begun = Date.now();
    for (let frame = 0; frame < frames; frame++) {
      const {buffer} = await capture(frame / fps, 'image/jpeg');
      if (encoder.exitCode !== null || encoder.stdin.destroyed) throw Error(log || 'FFmpeg ended early.');
      if (!encoder.stdin.write(buffer)) await Promise.race([once(encoder.stdin, 'drain'), complete.then(([code]) => {throw Error(log || `Encoder ended: ${code}`);})]);
      if (frame % 30 === 0) console.log(JSON.stringify({stage: 'frames', frame, total: frames, elapsed: (Date.now() - begun) / 1000}));
    }
    encoder.stdin.end();
    const [code] = await complete;
    if (code !== 0) throw Error(log || `Encoder failed: ${code}`);
    const report = {...metadata, width, height, fps, frames, bytes: (await stat(destination)).size, errors};
    await writeFile(join(output, 'render.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({stage: 'complete', file: destination, ...report}));
  }
} finally {
  encoder?.stdin.end();
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
