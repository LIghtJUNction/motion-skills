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
