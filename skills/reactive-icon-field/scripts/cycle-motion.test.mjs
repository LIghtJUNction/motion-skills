import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cyclePhase, cycleSample, cycleTrail, closedPolyline, travelingWave, pendulumPoint,
} from './cycle-motion.mjs';

const near = (actual, expected, tolerance = 1e-8) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`);
const ellipse = (u) => ({ x: 3 * Math.cos(2 * Math.PI * u), y: 2 * Math.sin(2 * Math.PI * u) });

test('phase origin, offsets and pre-start times use the same cyclic clock', () => {
  const clock = { period: 2, start: 5, offset: 0.25 };
  near(cyclePhase(5, clock), 0.25);
  near(cyclePhase(4, clock), 0.75);
  near(cyclePhase(7, clock), 0.25);
  near(cyclePhase(-0.2), 0.8);
});

test('closed smooth path preserves position and estimated velocity at a cycle seam', () => {
  const clock = { period: 2.4, start: 3 };
  const first = cycleSample(ellipse, 3, clock);
  const next = cycleSample(ellipse, 5.4, clock);
  near(first.position.x, next.position.x);
  near(first.position.y, next.position.y);
  near(first.velocity.x, next.velocity.x);
  near(first.velocity.y, next.velocity.y);
  near(first.velocity.y, 4 * Math.PI / clock.period, 1e-7);
  near(Math.hypot(first.tangent.x, first.tangent.y), 1);
  const before = cycleSample(ellipse, 3 - 1e-6, clock);
  const after = cycleSample(ellipse, 3 + 1e-6, clock);
  assert.ok(Math.hypot(after.position.x - before.position.x, after.position.y - before.position.y) < 2e-5);
  assert.ok(Math.hypot(after.velocity.x - before.velocity.x, after.velocity.y - before.velocity.y) < 5e-5);
});

test('trail crosses phase zero using history and ends exactly at the moving head', () => {
  const options = { period: 2, start: 5, history: 0.4, samples: 5 };
  const trail = cycleTrail(ellipse, 5.1, options);
  near(trail[0].phase, 0.85);
  near(trail.at(-1).phase, 0.05);
  near(trail[0].age, 0.4);
  assert.deepEqual(trail.at(-1).position, cycleSample(ellipse, 5.1, options).position);
  assert.equal(trail[0].opacity, 0);
  assert.equal(trail.at(-1).opacity, 1);
  for (let i = 1; i < trail.length; i++) {
    assert.ok(trail[i].age < trail[i - 1].age);
    assert.ok(trail[i].widthScale > trail[i - 1].widthScale);
  }
  cycleTrail(ellipse, 90, options);
  assert.deepEqual(cycleTrail(ellipse, 5.1, options), trail);
});

test('constant-distance traversal accounts for unequal edge lengths and duplicate vertices', () => {
  const points = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 0, y: 1 }, { x: 0, y: 0 }];
  assert.deepEqual(closedPolyline(points, 0.2), { x: 2, y: 0 });
  const shortEdge = closedPolyline(points, 0.45);
  near(shortEdge.x, 4);
  near(shortEdge.y, 0.5);
  assert.deepEqual(closedPolyline(points, 1), points[0]);
  near(closedPolyline(points, -0.1).y, 1);
  assert.equal(points.length, 5);
});

test('spatial wave delay preserves the traveling phase', () => {
  const settings = { period: 2.3, wavelength: 7, amplitude: 3 };
  const origin = travelingWave(0, 0.31, settings);
  near(travelingWave(2, 0.31 + 2 / 7 * 2.3, settings), origin);
  near(travelingWave(0, 0.31 + 2.3, settings), origin);
});

test('pendulum sample keeps its anchor distance and stationary paths have zero tangent', () => {
  const pivot = { x: -7, y: 12 };
  for (const angle of [-4, -0.7, 0, 1.1, 7]) {
    const p = pendulumPoint(angle, { pivot, length: 17 });
    near(Math.hypot(p.x - pivot.x, p.y - pivot.y), 17);
  }
  assert.deepEqual(cycleSample(() => ({ x: 2, y: 3 }), 4).tangent, { x: 0, y: 0 });
});

test('invalid geometry and timing fail explicitly', () => {
  for (const period of [0, -1, NaN, Infinity]) assert.throws(() => cyclePhase(0, { period }));
  assert.throws(() => cycleSample(() => ({ x: NaN, y: 0 }), 0));
  assert.throws(() => cycleTrail(ellipse, 0, { samples: 1 }));
  assert.throws(() => cycleTrail(ellipse, 0, { history: 0 }));
  assert.throws(() => closedPolyline([{ x: 2, y: 2 }, { x: 2, y: 2 }], 0));
  assert.throws(() => travelingWave(0, 0, { wavelength: 0 }));
  assert.throws(() => pendulumPoint(0, { length: -1 }));
});
