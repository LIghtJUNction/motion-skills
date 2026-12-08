import test from 'node:test';
import assert from 'node:assert/strict';
import { PHI, GOLDEN_ANGLE, ratioSplit, goldenSpiralPoint, phyllotaxisPoint } from './ratio-geometry.mjs';

const near = (actual, expected, tolerance = 1e-10) =>
  assert(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} differs from ${expected}`);
const relative = (point, center) => point.map((v, i) => v - center[i]);

test('golden division conserves length and relates whole to larger as larger to smaller', () => {
  near(PHI * PHI, PHI + 1);
  for (const length of [0.001, 1, 37, 1920]) {
    const { larger, smaller } = ratioSplit(length);
    near(larger + smaller, length);
    near(length / larger, larger / smaller);
    near(larger / smaller, PHI);
    assert(larger > smaller && smaller > 0);
  }
  assert.deepEqual(ratioSplit(0), { larger: 0, smaller: 0 });
  assert.deepEqual(ratioSplit(80, 3), { larger: 60, smaller: 20 });
  assert.deepEqual(ratioSplit(8, 1), { larger: 4, smaller: 4 });
});

test('one quarter-turn rotates the displacement and scales it by phi', () => {
  const center = Object.freeze([17, -9]);
  for (const angle of [-4.1, -Math.PI / 2, 0, 0.72, 3.2]) {
    const options = { radius: 3.7, phase: 0.29, center };
    const a = relative(goldenSpiralPoint(angle, options), center);
    const b = relative(goldenSpiralPoint(angle + Math.PI / 2, options), center);
    near(b[0], -PHI * a[1]);
    near(b[1], PHI * a[0]);
  }
});

test('spiral phase rotates the geometry without changing its radius or inputs', () => {
  const center = Object.freeze([-2, 5]), radius = 7;
  const start = goldenSpiralPoint(0, { center, radius });
  assert.deepEqual(start, [5, 5]);
  const upright = goldenSpiralPoint(0, { center, radius, phase: Math.PI / 2 });
  near(upright[0], -2); near(upright[1], 12);
  const options = { radius, phase: 0.4, center }, snapshot = JSON.stringify(options);
  const first = goldenSpiralPoint(1.8, options);
  goldenSpiralPoint(-3, options);
  assert.deepEqual(goldenSpiralPoint(1.8, options), first);
  assert.equal(JSON.stringify(options), snapshot);
});

test('golden-angle points retain identity, equal radial-area steps and angular increment', () => {
  near(GOLDEN_ANGLE * 180 / Math.PI, 137.50776405003785);
  const center = Object.freeze([3, 11]), spacing = 2.3, options = { center, spacing, phase: -0.2 };
  assert.deepEqual(phyllotaxisPoint(0, options), center);
  for (const index of [1, 2, 8, 89, 1000]) {
    const a = relative(phyllotaxisPoint(index, options), center);
    const b = relative(phyllotaxisPoint(index + 1, options), center);
    const ra = Math.hypot(...a), rb = Math.hypot(...b);
    near(rb * rb - ra * ra, spacing * spacing);
    near((a[0] * b[0] + a[1] * b[1]) / (ra * rb), Math.cos(GOLDEN_ANGLE));
    near((a[0] * b[1] - a[1] * b[0]) / (ra * rb), Math.sin(GOLDEN_ANGLE));
  }
  const before = phyllotaxisPoint(34, options);
  phyllotaxisPoint(2, options);
  assert.deepEqual(phyllotaxisPoint(34, options), before);
});

test('invalid geometry fails before nonfinite coordinates reach the renderer', () => {
  for (const length of [-1, NaN, Infinity]) assert.throws(() => ratioSplit(length));
  for (const ratio of [0, 0.8, NaN, Infinity]) assert.throws(() => ratioSplit(1, ratio));
  for (const index of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) assert.throws(() => phyllotaxisPoint(index));
  for (const radius of [0, -1, NaN, Infinity]) assert.throws(() => goldenSpiralPoint(0, { radius }));
  for (const spacing of [0, -1, NaN, Infinity]) assert.throws(() => phyllotaxisPoint(1, { spacing }));
  for (const center of [[0], [0, NaN], new Array(2)]) {
    assert.throws(() => goldenSpiralPoint(0, { center }));
    assert.throws(() => phyllotaxisPoint(0, { center }));
  }
  assert.throws(() => goldenSpiralPoint(1e6), /finite range/);
  assert.throws(() => goldenSpiralPoint(-1e6), /underflows/);
  assert.throws(() => phyllotaxisPoint(100, { spacing: Number.MAX_VALUE }), /finite range/);
});
