import test from 'node:test';
import assert from 'node:assert/strict';
import { disturbanceEnvelope, outlineEchoes } from './type-field.mjs';

const event = { start: 1, attackEnd: 1.25, releaseStart: 1.75, end: 2 };
test('restoration and reading hold remain exactly undisturbed', () => {
  for (const time of [-10, 0, 1, 2, 2.1, 3, 100]) assert.equal(disturbanceEnvelope(time, event), 0);
  assert.equal(disturbanceEnvelope(1.25, event), 1);
  assert.equal(disturbanceEnvelope(1.5, event), 1);
  assert.equal(disturbanceEnvelope(1.75, event), 1);
});
test('the same absolute time has the same state at different sampling rates', () => {
  const samples = new Map();
  for (const rate of [24, 30, 60]) {
    for (let frame = 0; frame <= rate * 3; frame++) {
      const t = frame / rate;
      const value = disturbanceEnvelope(t, event);
      assert.ok(value >= 0 && value <= 1);
      if (samples.has(t)) assert.equal(value, samples.get(t));
      samples.set(t, value);
    }
  }
  for (const t of [...samples.keys()].reverse()) assert.equal(disturbanceEnvelope(t, event), samples.get(t));
});
test('invalid clocks fail before producing a misleading state', () => {
  assert.throws(() => disturbanceEnvelope(NaN, event), /finite/);
  assert.throws(() => disturbanceEnvelope(1, { ...event, attackEnd: 1 }), /Require/);
  assert.throws(() => disturbanceEnvelope(1, { ...event, releaseStart: 3 }), /Require/);
});
test('echoes sample the actual past path and draw the solid present last', () => {
  const poseAt = t => ({ x: t * t, y: Math.sin(t) });
  const layers = outlineEchoes(2, poseAt, { count: 3, delay: 0.25, decay: 0.5 });
  assert.deepEqual(layers.map(l => l.time), [1.25, 1.5, 1.75, 2]);
  assert.deepEqual(layers.map(l => l.opacity), [0.125, 0.25, 0.5, 1]);
  assert.deepEqual(layers.map(l => l.outline), [true, true, true, false]);
  assert.equal(layers[0].pose.x, 1.5625);
  assert.equal(layers[3].pose.x, 4);
});
test('a cut boundary drops earlier history without piling it at the cut', () => {
  const layers = outlineEchoes(1.5, t => t, { count: 8, delay: 0.125, since: 1.25 });
  assert.deepEqual(layers.map(l => l.time), [1.25, 1.375, 1.5]);
  assert.deepEqual(outlineEchoes(1, t => t, { since: 2 }), []);
  assert.deepEqual(outlineEchoes(2, t => t, { count: 0 }), [
    { time: 2, age: 0, outline: false, opacity: 1, pose: 2 }
  ]);
});
test('history is reproducible under seeking and rejects invalid sampling', () => {
  const poseAt = t => ({ x: Math.cos(t), y: Math.sin(t) });
  const expected = outlineEchoes(3.1, poseAt);
  outlineEchoes(99, poseAt);
  outlineEchoes(-2, poseAt);
  assert.deepEqual(outlineEchoes(3.1, poseAt), expected);
  for (const options of [{ delay: 0 }, { count: 1.5 }, { count: 129 }, { decay: 2 }, { since: NaN }]) {
    assert.throws(() => outlineEchoes(1, poseAt, options), RangeError);
  }
});
