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
