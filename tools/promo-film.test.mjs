import test from 'node:test';
import assert from 'node:assert/strict';
import { shotAt, registerLandmarks, transformPoint } from '../skills/fable-promo/scripts/match-cut.mjs';

test('a hard cut belongs to its incoming shot with deterministic local time', () => {
  const shots = [{ id: 'material', start: 0, end: 2.4 }, { id: 'structure', start: 2.4, end: 3.35 }, { id: 'resolve', start: 3.35, end: 7 }];
  assert.equal(shotAt(2.4 - 1e-6, shots).shot.id, 'material');
  assert.equal(shotAt(2.4, shots).shot.id, 'structure');
  assert.equal(shotAt(2.4, shots).localTime, 0);
  assert.equal(shotAt(7, shots), null);
  assert.equal(shotAt(-1, shots), null);
  assert.throws(() => shotAt(1, [{ id: 'x', start: 0, end: 2 }, { id: 'y', start: 2.1, end: 3 }]), /contiguous/);
  assert.throws(() => shotAt(1, [{ id: 'x', start: 0, end: 2 }, { id: 'x', start: 2, end: 3 }]), /unique/);
});

test('landmarks align across translation, rotation and uniform scale without reflection', () => {
  const source = [[0, 0], [1, 0], [0.4, 0.7], [-0.2, 0.3]];
  const target = source.map(([x, y]) => [5 - 2 * y, 7 + 2 * x]);
  const fit = registerLandmarks(source, target);
  assert(Math.abs(fit.scale - 2) < 1e-12);
  assert(Math.abs(fit.rotation - Math.PI / 2) < 1e-12);
  assert(fit.rms < 1e-12);
  source.forEach((value, index) => {
    const result = transformPoint(value, fit.matrix);
    assert(Math.hypot(result[0] - target[index][0], result[1] - target[index][1]) < 1e-12);
  });
  assert(fit.matrix[0] * fit.matrix[3] - fit.matrix[1] * fit.matrix[2] > 0);
});

test('misaligned and degenerate contours cannot masquerade as a perfect match', () => {
  assert(registerLandmarks([[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [0, 2]]).rms > 0.1);
  assert.throws(() => registerLandmarks([[0, 0], [0, 0]], [[1, 2], [2, 3]]), /coincide/);
  assert.throws(() => registerLandmarks([[0, 0], [1, 0]], [[2, 2], [2, 2]]), /nondegenerate/);
  assert.throws(() => registerLandmarks([[0, NaN], [1, 0]], [[0, 0], [1, 0]]), /finite/);
});

// Film checks exercise the production renderer, not a substitute fixture.
const { mkdtempSync, readFileSync, rmSync } = await import('node:fs');
const { tmpdir } = await import('node:os');
const { resolve, join } = await import('node:path');
const { execFileSync } = await import('node:child_process');
const { createRequire } = await import('node:module');
const { after } = await import('node:test');
const generated = mkdtempSync(join(tmpdir(), 'motion-skills-promo-'));
execFileSync('python3', [new URL('./promo-materials.py', import.meta.url).pathname, '--output', generated]);
const previousAssetDir = process.env.PROMO_ASSET_DIR;
process.env.PROMO_ASSET_DIR = generated;
const { DURATION, SHOTS, frameState, render, compositionPoint } = await import('../studio/promo-film.mjs');
const { renderPromoSoundtrack } = await import('./promo-soundtrack.mjs');
const require = createRequire(import.meta.url);
let canvasModule;
try { canvasModule = require('@napi-rs/canvas'); }
catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND' || !process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  canvasModule = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas'));
}
after(() => {
  rmSync(generated, { recursive: true, force: true });
  if (previousAssetDir === undefined) delete process.env.PROMO_ASSET_DIR;
  else process.env.PROMO_ASSET_DIR = previousAssetDir;
});

test('authored routes share source and destination while the middle really splits', () => {
  const data = JSON.parse(readFileSync(join(generated, 'geometry.json'), 'utf8'));
  for (const route of [...data.routes, data.knot, data.gesture]) {
    assert.equal(route.length, 385);
    assert(route.every(point => point.length === 3 && point.every(Number.isFinite)));
  }
  for (const curve of data.routes) {
    assert(Math.hypot(...curve[0].map((v, i) => v - data.routes[1][0][i])) < 1e-12);
    assert(Math.hypot(...curve.at(-1).map((v, i) => v - data.routes[1].at(-1)[i])) < 1e-8);
  }
  assert(Math.abs(data.routes[0][192][1] - data.routes[2][192][1]) > 2.9);
});

test('production timeline and documented frame ranges agree at every hard cut', () => {
  const storyboard = JSON.parse(readFileSync(new URL('../promo/promo-storyboard.json', import.meta.url), 'utf8'));
  assert.equal(DURATION, 24);
  assert.equal(SHOTS[0].start, 0);
  assert.equal(SHOTS.at(-1).end, DURATION);
  assert.deepEqual(storyboard.shots.map(({ id, start, end }) => ({ id, start, end })), SHOTS);
  for (const [i, shot] of SHOTS.entries()) {
    assert.equal(frameState(shot.start).shot.id, shot.id);
    if (i) assert.equal(frameState(shot.start - 1 / 50).shot.id, SHOTS[i - 1].id);
    assert.equal(storyboard.shots[i].start_frame, shot.start * 50);
    assert.equal(storyboard.shots[i].end_frame, shot.end * 50);
  }
  assert.equal(frameState(24).shot.id, 'resolve');
  assert.throws(() => frameState(NaN), /finite/);
});

test('actual film frames survive seeking across geometry, camera and revision states', async () => {
  const canvas = canvasModule.createCanvas(320, 180), ctx = canvas.getContext('2d');
  const pixels = async time => { ctx.reset(); await render(ctx, time, 320, 180); return Buffer.from(canvas.data()); };
  const checks = [.08, 3.0, 8.6, 12.72, 14.7, 18.3, 19, 23.8];
  const frames = [];
  for (const time of checks) {
    const first = await pixels(time);
    await pixels((time + 9.71) % DURATION);
    assert(first.equals(await pixels(time)), `Frame ${time} must not inherit state from another scene.`);
    assert(new Set(first.filter((_, i) => i % 4 !== 3)).size > 24, `Frame ${time} is unexpectedly flat.`);
    frames.push(first);
  }
  assert(frames.every((frame, i) => i === 0 || !frame.equals(frames[i - 1])), 'Scene changes must reach actual pixels.');
});

test('original audio reaches the final hold with the expected PCM layout and bounded level', async () => {
  const score = await renderPromoSoundtrack(join(generated, 'score.wav'));
  const wav = readFileSync(score.path);
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt32LE(24), 48000);
  assert.equal(wav.readUInt32LE(40), 24 * 48000 * 2 * 2);
  assert.deepEqual(score.cuts, [...SHOTS.map(shot => shot.start), DURATION]);
  assert(score.peak > .7 && score.peak < .9);
  assert(score.secondsRms[21] > .001, 'The final identity must retain its authored musical tail.');
});

test('the human revision preserves the closed surface at its periodic seam', () => {
  for (const revision of [0, .4, 1]) {
    for (const time of [0, .001, -.001]) {
      const a = compositionPoint(time, revision), b = compositionPoint(time + 1, revision);
      assert(Math.hypot(...a.map((value, i) => value - b[i])) < 1e-10);
    }
  }
});
