#!/usr/bin/env node
/** Check scheduling and a small deterministic raster sample; aesthetic review is separate. */
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {dirname, resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compilePlan} from '../skills/motion-skills/scripts/production-plan.mjs';
import {plan, shotAt} from '../studio/showreel/plan.mjs';
import {render, renderHero, heroSegments} from '../studio/showreel/film.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const report = {schema_version: 1, scope: 'Shared plan, frame ownership and small source-raster probes.',
  limits: ['Raster checks detect blank output and nondeterminism; they do not assess aesthetic quality.',
    'Encoded-media inspection, complete playback and listening are separate reviews.'], checks: {}, failures: []};
const expect = (condition, message) => { if (!condition) report.failures.push(message); };
const near = (a, b) => Math.abs(a - b) < 1e-7;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
try {
  const serialized = JSON.parse(await readFile(resolve(root, 'studio/showreel/plan.json'), 'utf8'));
  expect(JSON.stringify(serialized) === JSON.stringify(plan), 'Serialized and executable production plans differ.');
  const compiled = compilePlan(plan), fps = compiled.video.fps;
  expect(compiled.video.width === 1920 && compiled.video.height === 1080 && fps === 30 && compiled.frameCount === 1320,
    'The current film contract is 44 seconds, 1920×1080 at 30 fps.');
  let previous = 0;
  for (const [i, shot] of plan.shots.entries()) {
    const first = Math.round(shot.start * fps), end = Math.round(shot.end * fps);
    expect(near(shot.start * fps, first) && near(shot.end * fps, end) && near(shot.start, previous), `Shot ${shot.id} is not a contiguous integer-frame interval.`);
    expect(shotAt(first / fps).id === shot.id && shotAt((end - 1) / fps).id === shot.id, `Shot ${shot.id} has incorrect frame ownership.`);
    if (i) expect(shotAt((first - 1) / fps).id === plan.shots[i - 1].id, `The frame before ${shot.id} has the wrong owner.`);
    previous = shot.end;
  }
  expect(near(previous, compiled.video.duration), 'The last shot does not reach the film end.');
  expect(near(heroSegments[0].start, 0) && near(heroSegments.at(-1).end, 16), 'The trailer must cover 16 seconds.');
  for (const [i, segment] of heroSegments.entries()) {
    expect(segment.end > segment.start && segment.speed > 0 && segment.source >= 0,
      'A trailer segment has invalid timing.');
    expect(segment.source + (segment.end - segment.start) * segment.speed <= compiled.video.duration + 1e-7,
      'A trailer excerpt extends past the source film.');
    if (i) expect(near(segment.start, heroSegments[i - 1].end), 'Trailer segments must be contiguous.');
  }
  report.checks.schedule = {duration: compiled.video.duration, frames: compiled.frameCount,
    shots: plan.shots.length, passages: plan.sections.length, inspection_samples: compiled.samples.length};
  const require = createRequire(import.meta.url);
  let Canvas; try { Canvas = require('@napi-rs/canvas'); }
  catch { Canvas = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas')); }
  const canvas = Canvas.createCanvas(320, 180), ctx = canvas.getContext('2d');
  const probes = [];
  function probe(draw, time, id) {
    ctx.reset(); draw(ctx, time, canvas.width, canvas.height);
    const pixels = Buffer.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
    let opaque = 0, foreground = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 250) opaque++;
      if (Math.abs(pixels[i] - pixels[0]) + Math.abs(pixels[i + 1] - pixels[1]) + Math.abs(pixels[i + 2] - pixels[2]) > 30) foreground++;
    }
    expect(opaque / (canvas.width * canvas.height) > .999, `Raster probe ${id} has unintended transparency.`);
    expect(foreground > 4, `Raster probe ${id} is blank at ${time}s.`);
    const signature = hash(pixels);
    ctx.reset(); draw(ctx, time, canvas.width, canvas.height);
    expect(hash(Buffer.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data)) === signature, `Raster probe ${id} is nondeterministic.`);
    probes.push({id, seconds: time, foreground_pixels: foreground,
      opaque_fraction: opaque / (canvas.width * canvas.height), signature});
  }
  for (const shot of plan.shots) probe(render, (shot.start + shot.end) / 2, shot.id);
  for (const [i, segment] of heroSegments.entries()) probe(renderHero, (segment.start + segment.end) / 2, `preview-${i}`);
  report.checks.raster = {width: canvas.width, height: canvas.height, probes};
} catch (error) { report.failures.push(error.message); }
report.passed = report.failures.length === 0;
await mkdir(resolve(root, 'dist/showreel'), {recursive: true});
await writeFile(resolve(root, 'dist/showreel/acceptance.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({passed: report.passed, schedule: report.checks.schedule,
  raster_probes: report.checks.raster?.probes.length ?? 0, failures: report.failures}, null, 2));
if (!report.passed) process.exitCode = 1;
