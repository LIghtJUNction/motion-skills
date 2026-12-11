import assert from 'node:assert/strict';
import test from 'node:test';
import { measureJoin } from '../skills/motion-skills/scripts/measure-join.mjs';

const pose = { time: 2, x: 0, y: 0, r: 0.1 };
const base = { height: 1000, fps: 25, cut: 2, outgoing: pose, incoming: pose };
const close = (actual, expected) => assert(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test('signed landmark differences use frame height on both axes and preserve unknowns', () => {
  const d = measureJoin({ ...base, incoming: { ...pose, x: -0.003, y: 0.004, r: 0.098 } });
  assert.equal(d.dxPx, -3);
  assert.equal(d.dyPx, 4);
  assert.equal(d.centerPx, 5);
  close(d.radiusPx, -2);
  for (const key of ['velocityPxPerFrame', 'radiusVelocityPxPerFrame', 'soundMinusExposureMs',
    'soundMinusCutMs', 'exposureMinusCutMs', 'cutMinusPulseMs']) assert.equal(d[key], null);
});

test('position matches through a direction reversal, velocity exposes the change', () => {
  const velocity = { x: 0.5, y: 0, r: 0.1 };
  const d = measureJoin({ ...base,
    outgoing: { time: 1.96, x: -0.02, y: 0, r: 0.096, velocity },
    incoming: { time: 2.02, x: -0.01, y: 0, r: 0.1, velocity: { x: -0.5, y: 0, r: 0 } },
  });
  close(d.centerPx, 0);
  close(d.radiusPx, 0);
  close(d.velocityPxPerFrame, 40);
  close(d.radiusVelocityPxPerFrame, -4);
});

test('clipped shutter and a delayed attack differ even on an exact musical beat', () => {
  const d = measureJoin({ ...base, exposure: [2.0025, 2.0075], pulse: 2, sound: 2.012 });
  assert.equal(d.samplesBeforeCut, 0);
  close(d.cutMinusPulseMs, 0);
  close(d.exposureMinusPulseMs, 5);
  close(d.soundMinusPulseMs, 12);
  close(d.soundMinusExposureMs, 7);
});

test('loop compares the virtual end with frame zero and keeps a pickup before the wrap', () => {
  const fps = 30000 / 1001, period = 90 / fps;
  const velocity = { x: 0.3, y: 0, r: 0 };
  const d = measureJoin({ ...base, cut: period, period, fps,
    outgoing: { ...pose, time: 89 / fps, x: -0.3 / fps, velocity },
    incoming: { ...pose, time: 0, velocity }, exposure: [0], pulse: 0, sound: period - 0.006,
  });
  close(d.centerPx, 0);
  close(d.velocityPxPerFrame, 0);
  close(d.cutMinusPulseMs, 0);
  close(d.soundMinusPulseMs, -6);
  close(d.soundMinusExposureMs, -6);
});

test('a centered shutter reports the samples before the cut even at a wrapped boundary', () => {
  const seam = { ...base, period: 2, incoming: { ...pose, time: 0 }, pulse: 0 };
  for (const exposure of [[-0.005, 0.005], [1.995, 0.005]]) {
    const d = measureJoin({ ...seam, exposure });
    assert.equal(d.samplesBeforeCut, 1);
    close(d.exposureMinusPulseMs, 0);
  }
  const d = measureJoin({ ...base, exposure: [1.995, 2.005] });
  assert.equal(d.samplesBeforeCut, 1);
  close(d.exposureMinusCutMs, 0);
});

test('reject malformed clocks, mismatched sides, missing velocities and invalid geometry', () => {
  const velocity = { x: 0, y: 0, r: 0 };
  const bad = [
    { fps: '25' }, { fps: 0 }, { fps: Infinity }, { height: 0.5 }, { cut: -1 },
    { period: 4 }, { period: null }, { pulse: NaN }, { sound: null },
    { exposure: [] }, { exposure: [2, 2.1] }, { exposure: [1.9] }, { exposure: [2.2] }, { exposure: [-0.1] }, { exposure: [2, Infinity] },
    { exposure: Array(2) }, { incoming: null }, { outgoing: {} },
    { incoming: { ...pose, x: NaN } }, { outgoing: { ...pose, r: 0 } },
    { incoming: { ...pose, velocity: { ...velocity, y: -Infinity } } },
    { outgoing: { ...pose, time: 1.98 } }, { incoming: { ...pose, time: 1.98, velocity } },
    { outgoing: { ...pose, time: 1.9, velocity } }, { incoming: { ...pose, velocity: { x: 0, y: 0 } } },
    { incoming: { ...pose, time: 2.02, velocity: { ...velocity, r: 10 } } },
    { incoming: { ...pose, x: Number.MAX_VALUE } },
    { period: 2, incoming: { ...pose, time: 0 }, sound: 2.01 },
  ];
  for (const patch of bad) assert.throws(() => measureJoin({ ...base, ...patch }), Error, JSON.stringify(patch));
});
