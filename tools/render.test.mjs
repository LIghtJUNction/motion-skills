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
