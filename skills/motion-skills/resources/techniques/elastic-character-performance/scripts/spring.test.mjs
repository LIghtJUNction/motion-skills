import assert from 'node:assert/strict';
import test from 'node:test';
import { sampleSpring } from './spring.mjs';

const base = { frequency: 1 / (2 * Math.PI), dampingRatio: 0.5, initial: 1, target: 0, velocity: 0 };

function close(actual, expected, absolute = 1e-12, relative = 1e-11) {
  assert.ok(Math.abs(actual - expected) <= absolute + relative * Math.abs(expected),
    `expected ${actual} to approximate ${expected}`);
}

test('zero and negative elapsed time preserve the full initial state', () => {
  for (const dampingRatio of [0, 0.3, 1, 2, 1e12]) {
    for (const time of [0, -2]) {
      assert.deepEqual(sampleSpring({ ...base, dampingRatio, initial: -3, velocity: 7, time }),
        { position: -3, velocity: 7 });
    }
  }
});

test('zero damping matches a harmonic oscillator with nonzero initial velocity', () => {
  const time = 0.73;
  const state = sampleSpring({ ...base, dampingRatio: 0, initial: 5, target: 2, velocity: 4, time });
  close(state.position, 2 + 3 * Math.cos(time) + 4 * Math.sin(time));
  close(state.velocity, 4 * Math.cos(time) - 3 * Math.sin(time));
});

test('underdamping matches an independently known quarter-cycle solution', () => {
  const time = Math.PI / Math.sqrt(3);
  const state = sampleSpring({ ...base, time });
  close(state.position, Math.exp(-time / 2) / Math.sqrt(3));
  close(state.velocity, -2 * Math.exp(-time / 2) / Math.sqrt(3));
});

test('critical damping preserves momentum, including a target crossing', () => {
  const state = sampleSpring({ ...base, dampingRatio: 1, initial: -1, velocity: 10, time: 1 });
  close(state.position, 8 / Math.E);
  close(state.velocity, 1 / Math.E);
  assert.ok(state.position > 0);
});

test('overdamping matches the known roots -0.5 and -2', () => {
  const time = 0.9;
  const state = sampleSpring({ ...base, dampingRatio: 1.25, time });
  close(state.position, (4 * Math.exp(-time / 2) - Math.exp(-2 * time)) / 3);
  close(state.velocity, (-2 * Math.exp(-time / 2) + 2 * Math.exp(-2 * time)) / 3);
});

test('reported velocity agrees with the derivative of sampled position', () => {
  for (const dampingRatio of [0, 0.2, 0.999999, 1, 1.000001, 3, 1e7]) {
    const parameters = { frequency: 2.3, dampingRatio, initial: 2, target: -0.4, velocity: 1.2 };
    const time = 0.23;
    const step = 1e-5;
    const derivative = (sampleSpring({ ...parameters, time: time + step }).position
      - sampleSpring({ ...parameters, time: time - step }).position) / (2 * step);
    close(sampleSpring({ ...parameters, time }).velocity, derivative, 2e-8, 1e-7);
  }
});

test('sampling order has no effect on a sought frame', () => {
  const times = [4.2, 0, 0.91, 0.01, 2.7];
  const expected = new Map(times.map(time => [time, sampleSpring({ ...base, time })]));
  for (const time of [...times].reverse().concat(times)) {
    assert.deepEqual(sampleSpring({ ...base, time }), expected.get(time));
  }
});

test('solutions remain continuous on both sides of critical damping', () => {
  const parameters = { frequency: 2, initial: -2, target: 1, velocity: 0.4, time: 0.09 };
  const critical = sampleSpring({ ...parameters, dampingRatio: 1 });
  for (const offset of [-1e-10, -Number.EPSILON, Number.EPSILON, 1e-10]) {
    const state = sampleSpring({ ...parameters, dampingRatio: 1 + offset });
    close(state.position, critical.position, 2e-9);
    close(state.velocity, critical.velocity, 2e-9);
  }
});

test('large damping retains the slow relaxation mode without cancellation', () => {
  const dampingRatio = 1e12;
  const time = 1e6;
  const state = sampleSpring({ ...base, frequency: 1, dampingRatio, time });
  const slowRate = Math.PI / dampingRatio;
  close(state.position, Math.exp(-slowRate * time), 2e-14, 2e-14);
  close(state.velocity, -slowRate * Math.exp(-slowRate * time), 1e-25, 1e-12);
});

test('very large damping and a tiny elapsed time retain the fast velocity mode', () => {
  const state = sampleSpring({ ...base, frequency: 1, dampingRatio: 1e308,
    initial: 0, velocity: 1, time: 1e-308 });
  close(state.position, (1 - Math.exp(-4 * Math.PI)) / (4 * Math.PI) / 1e308, 1e-321, 1e-12);
  close(state.velocity, Math.exp(-4 * Math.PI), 1e-17, 1e-12);
});

test('the stationary equilibrium remains stationary', () => {
  assert.deepEqual(sampleSpring({ ...base, initial: 3, target: 3, time: 12 }),
    { position: 3, velocity: 0 });
});

test('invalid inputs are rejected instead of becoming corrupt animation state', () => {
  for (const name of ['time', 'frequency', 'dampingRatio', 'initial', 'target', 'velocity']) {
    for (const invalid of [NaN, Infinity, -Infinity, '1', null]) {
      assert.throws(() => sampleSpring({ ...base, time: 1, [name]: invalid }), TypeError);
    }
  }
  for (const frequency of [0, -1]) {
    assert.throws(() => sampleSpring({ ...base, time: 1, frequency }), RangeError);
  }
  assert.throws(() => sampleSpring({ ...base, time: 1, dampingRatio: -0.1 }), RangeError);
  assert.throws(() => sampleSpring({ ...base, time: 1, frequency: Number.MAX_VALUE }), RangeError);
  assert.throws(() => sampleSpring({ ...base, time: Number.MAX_VALUE, frequency: 1 }), RangeError);
  assert.throws(() => sampleSpring({ ...base, time: 1, initial: Number.MAX_VALUE,
    target: -Number.MAX_VALUE }), RangeError);
  assert.throws(() => sampleSpring(), TypeError);
});
