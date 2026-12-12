import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage } from '@napi-rs/canvas';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const render = args => spawnSync(process.execPath, [join(root, 'tools/render.mjs'), ...args], { encoding: 'utf8' });

function productionPlan(video = {}) {
  const settings = { width: 64, height: 64, fps: '30000/1001', duration: 0.2, audio: 'forbidden', codec: 'h264', pixel_format: 'yuv420p', ...video };
  return {
    schema_version: 1,
    video: settings,
    shots: [{ id: 'change', start: 0, end: settings.duration, purpose: 'Observe the state change', focal_subject: 'A single field', camera_reason: 'Keep the field stationary for comparison' }],
    events: [{ id: 'change-state', at: 0.1, kind: 'state-change' }],
    sound_cues: [],
    text: [],
  };
}

const planScene = `export function render(ctx, seconds, width, height, plan) {
  if (!plan || plan.video.width !== width || plan.video.height !== height) throw new Error('Missing compiled production plan');
  const change = plan.events.find(event => event.id === 'change-state');
  ctx.fillStyle = seconds < change.at ? '#73332f' : '#2f735b';
  ctx.fillRect(0, 0, width, height);
}\n`;

test('custom scene produces its own pixels and cannot silently render the demonstration', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-custom-scene-'));
  const scene = join(dir, 'scene.mjs');
  const poster = join(dir, 'poster.png');
  writeFileSync(scene, 'export function render(ctx, seconds, width, height) { ctx.fillStyle = "#2f735b"; ctx.fillRect(0, 0, width, height); }\n');
  try {
    const output = render(['--scene', scene, '--poster', '0.25', '--width', '64', '--height', '64', '--output', poster]);
    assert.equal(output.status, 0, output.stderr);
    const canvas = createCanvas(64, 64), ctx = canvas.getContext('2d');
    ctx.drawImage(await loadImage(poster), 0, 0);
    assert.deepEqual([...ctx.getImageData(32, 32, 1, 1).data], [47, 115, 91, 255]);
    const missing = join(dir, 'missing.mjs');
    const badOutput = join(dir, 'missing.png');
    assert.notEqual(render(['--scene', missing, '--poster', '0', '--output', badOutput]).status, 0);
    assert.equal(existsSync(badOutput), false);
    const noDuration = render(['--scene', scene, '--output', join(dir, 'no-duration.mp4')]);
    assert.notEqual(noDuration.status, 0);
    assert.match(noDuration.stderr, /explicit --duration/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a custom video honors the requested duration, dimensions and frame rate', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-custom-video-'));
  const scene = join(dir, 'scene.mjs'), video = join(dir, 'video.mp4');
  writeFileSync(scene, 'export function render(ctx, seconds, width, height) { ctx.fillStyle = "#2f735b"; ctx.fillRect(0, 0, width, height); }\n');
  try {
    const output = render(['--scene', scene, '--duration', '1', '--width', '64', '--height', '64', '--fps', '12', '--output', video]);
    assert.equal(output.status, 0, output.stderr);
    const probe = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', video], { encoding: 'utf8' });
    assert.equal(probe.status, 0, probe.stderr);
    const stream = JSON.parse(probe.stdout).streams.find(item => item.codec_type === 'video');
    assert.equal(stream.width, 64);
    assert.equal(stream.height, 64);
    assert.equal(stream.avg_frame_rate, '12/1');
    assert.equal(Number(stream.duration), 1);
    assert.equal(Number(stream.nb_frames), 12);
    const frame = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1']);
    assert.equal(frame.status, 0);
    [47, 115, 91].forEach((expected, i) => assert(Math.abs(frame.stdout[i] - expected) <= 3));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the production plan drives the real video settings and scene event clock', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-plan-video-'));
  const scene = join(dir, 'scene.mjs'), plan = join(dir, 'plan.json'), video = join(dir, 'video.mp4');
  writeFileSync(scene, planScene);
  writeFileSync(plan, JSON.stringify(productionPlan({ fps: ' 30000/1001 ' })));
  try {
    const output = render(['--scene', scene, '--plan', plan, '--width', '64', '--fps', '30000/1001', '--output', video]);
    assert.equal(output.status, 0, output.stderr);
    const probe = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', video], { encoding: 'utf8' });
    assert.equal(probe.status, 0, probe.stderr);
    const streams = JSON.parse(probe.stdout).streams;
    const stream = streams.find(item => item.codec_type === 'video');
    assert.equal(stream.width, 64);
    assert.equal(stream.height, 64);
    assert.equal(stream.avg_frame_rate, '30000/1001');
    assert.equal(Number(stream.nb_frames), 6);
    assert(Math.abs(Number(stream.duration) - 6 * 1001 / 30000) < 1e-6);
    assert.equal(stream.codec_name, 'h264');
    assert.equal(stream.pix_fmt, 'yuv420p');
    assert.equal(streams.some(item => item.codec_type === 'audio'), false);
    const frames = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1']);
    assert.equal(frames.status, 0, frames.stderr?.toString());
    const frameBytes = 64 * 64 * 4;
    assert.equal(frames.stdout.length, frameBytes * 6);
    [115, 51, 47].forEach((expected, i) => assert(Math.abs(frames.stdout[i] - expected) <= 3));
    [47, 115, 91].forEach((expected, i) => assert(Math.abs(frames.stdout[frameBytes * 4 + i] - expected) <= 3));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a production plan requires an authored scene for video and poster output', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-plan-missing-scene-'));
  const plan = join(dir, 'plan.json');
  writeFileSync(plan, JSON.stringify(productionPlan()));
  try {
    for (const [filename, flags] of [['video.mp4', []], ['poster.png', ['--poster', '0.1']]]) {
      const destination = join(dir, filename);
      const output = render(['--plan', plan, ...flags, '--output', destination]);
      assert.notEqual(output.status, 0);
      assert.match(output.stderr, /--plan requires an explicit --scene/);
      assert.equal(existsSync(destination), false);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('plan settings reject contradictory output options and unsupported encoding', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-plan-options-'));
  const scene = join(dir, 'scene.mjs'), plan = join(dir, 'plan.json'), video = join(dir, 'video.mp4');
  writeFileSync(scene, planScene);
  try {
    for (const [flag, value] of [['width', '128'], ['height', '128'], ['fps', '30'], ['duration', '0.3']]) {
      writeFileSync(plan, JSON.stringify(productionPlan()));
      const output = render(['--scene', scene, '--plan', plan, `--${flag}`, value, '--output', video]);
      assert.notEqual(output.status, 0);
      assert.match(output.stderr, new RegExp(`--${flag} conflicts with --plan`));
      assert.equal(existsSync(video), false);
    }
    for (const [settings, error] of [[{ codec: 'hevc' }, /supports the h264/], [{ pixel_format: 'rgba' }, /supports yuv420p/]]) {
      writeFileSync(plan, JSON.stringify(productionPlan(settings)));
      const output = render(['--scene', scene, '--plan', plan, '--output', video]);
      assert.notEqual(output.status, 0);
      assert.match(output.stderr, error);
      assert.equal(existsSync(video), false);
    }
    writeFileSync(plan, '{invalid');
    assert.notEqual(render(['--scene', scene, '--plan', plan, '--output', video]).status, 0);
    assert.equal(existsSync(video), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('audio policy applies to video and plan posters stay inside the timeline', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-plan-audio-'));
  const scene = join(dir, 'scene.mjs'), plan = join(dir, 'plan.json'), video = join(dir, 'video.mp4'), poster = join(dir, 'poster.png');
  writeFileSync(scene, planScene);
  try {
    writeFileSync(plan, JSON.stringify(productionPlan({ audio: 'required', fps: 30 })));
    const required = render(['--scene', scene, '--plan', plan, '--output', video]);
    assert.notEqual(required.status, 0);
    assert.match(required.stderr, /requires an audio track/);
    assert.equal(existsSync(video), false);
    const still = render(['--scene', scene, '--plan', plan, '--fps', '30', '--poster', '0.15', '--output', poster]);
    assert.equal(still.status, 0, still.stderr);
    const canvas = createCanvas(64, 64), ctx = canvas.getContext('2d');
    ctx.drawImage(await loadImage(poster), 0, 0);
    assert.deepEqual([...ctx.getImageData(32, 32, 1, 1).data], [47, 115, 91, 255]);
    const outside = render(['--scene', scene, '--plan', plan, '--poster', '0.2', '--output', join(dir, 'outside.png')]);
    assert.notEqual(outside.status, 0);
    assert.match(outside.stderr, /before the production plan duration/);
    writeFileSync(plan, JSON.stringify(productionPlan()));
    const forbidden = render(['--scene', scene, '--plan', plan, '--audio', join(dir, 'unused.wav'), '--output', video]);
    assert.notEqual(forbidden.status, 0);
    assert.match(forbidden.stderr, /forbids an audio track/);
    assert.equal(existsSync(video), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('motion tracks carry speed through waypoints, preserve intentional holds and seek independently', async () => {
  const { motionTrack } = await import('../skills/motion-skills/scripts/motion-track.mjs');
  const keys = [[0, 0], [0.23, 1], [2.1, 6], [3, 6], [4, -2], [5, 2]];
  const sample = motionTrack(keys);
  const at = sample(0.23), epsilon = 1e-6;
  assert(at.velocity > 0);
  assert.equal(at.value, 1);
  for (const dt of [epsilon, -epsilon]) {
    assert(Math.abs((sample(0.23 + dt).value - at.value) / dt - at.velocity) < 1e-4);
  }
  for (let i = 1; i < keys.length; i++) {
    const [start, a] = keys[i - 1], [end, b] = keys[i];
    for (let j = 0; j < 100; j++) {
      const { value } = sample(start + j / 100 * (end - start));
      assert(value >= Math.min(a, b) && value <= Math.max(a, b));
    }
  }
  for (const [time, value] of [[-2, 0], [2.7, 6], [4, -2], [6, 2]]) {
    assert.deepEqual(sample(time), { value, velocity: 0 });
  }
  keys[1][1] = -1;
  assert.deepEqual(sample(0.23), at);
  assert.throws(() => sample(NaN), /finite/);
  for (const bad of [[], [[0, 1], [0, 2]], [[0, 1], [1, Infinity]], [[1, 0], [0, 1]]]) {
    assert.throws(() => motionTrack(bad));
  }
});

test('subframe exposure averages light without bleeding through a planned cut', async () => {
  const { createExposure, exposureTimes } = await import('../skills/motion-skills/scripts/shutter.mjs');
  const fps = 30000 / 1001, cut = 2 / fps;
  const plan = { frameCount: 30, video: { width: 1, height: 1, fps, duration: 1 }, shots: [{ start: 0, end: cut }, { start: cut, end: 1 }] };
  assert(exposureTimes(0, plan, 8).every(t => t >= 0));
  assert(exposureTimes(2, plan, 8).every(t => t >= cut));
  const late = structuredClone(plan);
  late.shots[1].start += 1e-9;
  assert(exposureTimes(2, late, 4).every(t => t >= late.shots[1].start));
  const expose = createExposure(plan, 4);
  const draw = t => Buffer.from([t < 1 / fps ? 0 : 255, 34, 255, 255]);
  const fractional = structuredClone(plan);
  const at = 7 * (1 / fps);
  fractional.shots[0].end = fractional.shots[1].start = at;
  assert(exposureTimes(7, fractional, 4).every(t => t >= at));
  assert.throws(() => exposureTimes(30, plan, 4), /outside/);
  assert.throws(() => exposureTimes(1, plan, 0), /samples/);
  await assert.rejects(expose(1, () => Buffer.alloc(1)), /RGBA/);
  const frame = await expose(1, draw);
  assert.deepEqual([...(await expose(2, draw))], [255, 34, 255, 255]);
  assert.deepEqual([...frame], [188, 34, 255, 255]);
});

test('renderer actually samples a moving scene and clips the exposure to the shot', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-shutter-'));
  try {
    const scene = join(dir, 'scene.mjs'), plan = join(dir, 'plan.json'), out = join(dir, 'out.mp4');
    const p = productionPlan({ fps: 10, duration: 0.4 });
    p.shots[0].end = 0.2;
    p.shots.push({ ...p.shots[0], id: 'after', start: 0.2, end: 0.4 });
    writeFileSync(plan, JSON.stringify(p));
    writeFileSync(scene, `export function render(ctx, t, w, h) {
      ctx.fillStyle = t < 0.1 || t >= 0.2 ? 'black' : 'white';
      ctx.fillRect(0, 0, w, h);
    }`);
    const args = ['--scene', scene, '--plan', plan, '--output', out, '--shutter-samples'];
    for (const invalid of ['0', '2.1', '17']) assert.match(render([...args, invalid]).stderr, /shutter-samples/);
    const output = render([...args, '4']);
    assert.equal(output.status, 0, output.stderr);
    const frames = spawnSync('ffmpeg', ['-v', 'error', '-i', out, '-pix_fmt', 'gray', '-f', 'rawvideo', 'pipe:1']);
    assert.equal(frames.status, 0, frames.stderr?.toString());
    assert.equal(frames.stdout.length, 4 * 64 * 64);
    [0, 188, 0, 0].forEach((v, i) => assert(Math.abs(v - frames.stdout[i * 64 * 64]) < 4));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the filament study preserves the same poses when switching the clock', async () => {
  const { phaseAt } = await import('../skills/motion-skills/references/director-cases/filament.mjs');
  const { readFileSync } = await import('node:fs');
  const { events } = JSON.parse(readFileSync(join(root, 'skills/motion-skills/references/director-cases/filament.json')));
  for (const event of events) {
    assert.equal(phaseAt(event.at, events), event.radians);
    assert.equal(phaseAt(event.at, events, true), event.radians);
  }
  assert.equal(phaseAt(0.89, events, true), events[1].radians);
  assert(phaseAt(0.89, events) > events[1].radians && phaseAt(0.89, events) < events[2].radians);
});

test('a score clock finds every pass through a cue on the authored curve', async () => {
  const { scoreClock } = await import('../skills/motion-skills/scripts/score-clock.mjs');
  const keys = [[0, 0], [1, 2], [2, 3], [3, 0], [4, 2]];
  const clock = scoreClock(keys);
  keys[1][1] = 19;
  const hits = clock.visits(0.75);
  assert.deepEqual(hits.map(h => [h.incoming, h.outgoing]), [[1, 1], [-1, -1], [1, 1]]);
  assert(Math.abs(hits[0].start - 0.375) > 0.01);
  for (const { start, end, incoming } of hits) {
    assert.equal(start, end);
    assert(Math.abs(clock.sample(start).value - 0.75) < 1e-12);
    assert.equal(Math.sign(clock.sample(start).velocity), incoming);
  }
  assert.deepEqual(clock.visits(2).map(h => h.start === 1), [true, false, false]);
  assert.deepEqual(clock.visits(3), [{ start: 2, end: 2, incoming: 1, outgoing: -1 }]);
  assert.deepEqual(clock.visits(4), []);
  assert.deepEqual(clock.visits(0.75), hits);
});

test('a held cue occupies one interval even across redundant keys', async () => {
  const { scoreClock } = await import('../skills/motion-skills/scripts/score-clock.mjs');
  const clock = scoreClock([[0, 5], [1, 5], [2, 3], [3, 3], [4, 3], [5, 5], [6, 5]]);
  assert.deepEqual(clock.visits(3), [{ start: 2, end: 4, incoming: -1, outgoing: 1 }]);
  assert.deepEqual(clock.visits(5), [
    { start: 0, end: 1, incoming: 0, outgoing: -1 },
    { start: 5, end: 6, incoming: 1, outgoing: 0 },
  ]);
  assert.deepEqual(clock.sample(3.5), { value: 3, velocity: 0 });
  assert.throws(() => scoreClock([[0, -1], [1, 2]]), /nonnegative/);
  assert.throws(() => scoreClock([[0, 1], [0, 2]]), /increase/);
  for (const bad of [NaN, -1, Infinity, '1']) assert.throws(() => clock.visits(bad), /finite/);
});
