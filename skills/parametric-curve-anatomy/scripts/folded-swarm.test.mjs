import test from 'node:test';
import assert from 'node:assert/strict';
import { canopyGeometry, phaseState } from './folded-swarm.mjs';

test('phase boundaries remain continuous including the repeat seam', () => {
  const boundaries = [0, 0.2, 1, 2.2, 3, 4, 4.2];
  for (const boundary of boundaries) {
    const before = phaseState(boundary - 1e-6).open;
    const after = phaseState(boundary + 1e-6).open;
    assert.ok(Math.abs(before - after) < 1e-5, `discontinuity at ${boundary}`);
  }
  for (let step = -40; step <= 320; step++) {
    const state = phaseState(step / 40, { delay: 0.27 });
    assert.ok(Number.isFinite(state.open) && state.open >= 0 && state.open <= 1);
  }
  assert.equal(phaseState(-1).phase, 'waiting');
});

test('folded and expanded geometry keep the same topology and fixed attachment', () => {
  const samples = [0, 0.00001, 0.2, 0.55, 1].map(open => canopyGeometry(open));
  const closed = samples[0];
  const expanded = samples.at(-1);
  for (const geometry of samples) {
    assert.deepEqual(geometry.hub, [0, 0, 0]);
    assert.equal(geometry.ribs.length, 12);
    assert.equal(geometry.points.length, 12);
    assert.deepEqual(geometry.triangles, closed.triangles);
    for (const rib of geometry.ribs) {
      assert.deepEqual(rib[0], geometry.hub);
      assert.equal(rib.length, 9);
    }
    for (const point of geometry.vertices) assert.ok(point.every(Number.isFinite));
    for (const triangle of geometry.triangles) {
      assert.ok(triangle.every(index => Number.isInteger(index) && index >= 0 && index < geometry.vertices.length));
    }
  }
  assert.ok(closed.vertices.every(([x, , z]) => x === 0 && z === 0));
  const width = geometry => Math.max(...geometry.points.map(p => p[0])) - Math.min(...geometry.points.map(p => p[0]));
  assert.ok(width(expanded) > 1.9);
  const epsilonFold = canopyGeometry(0.550001);
  const neighborDelta = Math.max(...epsilonFold.vertices.flatMap((p, i) => p.map((v, j) => Math.abs(v - samples[3].vertices[i][j]))));
  assert.ok(neighborDelta < 1e-5);
});

test('invalid timing and geometry fail before reaching a renderer', () => {
  assert.throws(() => phaseState(0, { cycle: 1 }), RangeError);
  assert.throws(() => phaseState(0, { openFor: 0 }), RangeError);
  assert.throws(() => canopyGeometry(NaN), TypeError);
  assert.throws(() => canopyGeometry(0.5, { ribs: 1 }), RangeError);
  assert.throws(() => canopyGeometry(0.5, { radius: 0 }), RangeError);
});
