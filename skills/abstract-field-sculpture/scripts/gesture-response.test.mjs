import test from 'node:test';
import assert from 'node:assert/strict';
import { screenToDomain, controlAt, createGestureField, fieldValue } from './gesture-response.mjs';

const close = (a, b, epsilon = 1e-9) => assert.ok(Math.abs(a - b) < epsilon, `${a} differs from ${b}`);
const gesture = { id: 'first', points: [{ time: 1, x: 0.2, y: 0.3 }, { time: 2, x: 0.8, y: 0.5 }] };

test('input maps through rotated, translated and scaled views without clamping off-domain motion', () => {
  const matrix = [0, 400, -200, 0, 500, 60];
  const [x, y] = screenToDomain([440, 160], matrix);
  close(x, 0.25); close(y, 0.3);
  assert.deepEqual(screenToDomain([700, 60], matrix), [0, -1]);
  assert.throws(() => screenToDomain([1, 2], [1, 2, 2, 4, 0, 0]), /invertible/);
});

test('a continuous control reverses at its specified key without jumping', () => {
  const keys = [{ time: 0, value: 0.2 }, { time: 1, value: 0.8 }, { time: 3, value: 0.3 }];
  close(controlAt(keys, -1), 0.2); close(controlAt(keys, 0.5), 0.5);
  close(controlAt(keys, 1 - 1e-10), controlAt(keys, 1 + 1e-10));
  close(controlAt(keys, 4), 0.3);
});

test('released inputs retain decaying history while other inputs keep their identity', () => {
  const sample = createGestureField({ gestures: [gesture, { id: 'second', points: [
    { time: 1.6, x: 0.9, y: 0.2 }, { time: 3, x: 0.1, y: 0.7 }] }], lifetimeSeconds: 2 });
  assert.equal(sample(0.9).deposits.length, 0);
  const atRelease = sample(2), later = sample(2.2);
  assert.equal(atRelease.pointers.find(p => p.id === 'first').active, false);
  assert.equal(atRelease.pointers.find(p => p.id === 'second').active, true);
  assert.ok(later.deposits.some(p => p.id === 'first'));
  const mass = (s, id) => s.deposits.filter(p => p.id === id).reduce((sum, p) => sum + p.weight, 0);
  assert.ok(mass(later, 'first') < mass(atRelease, 'first'));
  assert.equal(sample(5).deposits.length, 0);
});

test('sampling order, export fps, and later caller mutations cannot change field state', () => {
  const source = structuredClone(gesture);
  const sample = createGestureField({ gestures: [source] });
  const expected = sample(1.75);
  source.points[0].x = 999;
  for (let frame = 0; frame < 180; frame++) sample(frame / 60);
  for (let frame = 0; frame < 72; frame++) sample(frame / 24);
  sample(5); sample(-2);
  assert.deepEqual(sample(1.75), expected);
});

test('deposition mass is duration-weighted and unaffected by redundant input keys', () => {
  const dense = { ...gesture, points: [gesture.points[0], { time: 1.5, x: 0.5, y: 0.4 }, gesture.points[1]] };
  const opts = { stepSeconds: 0.2, decaySeconds: 1e12, lifetimeSeconds: 5 };
  const sparseState = createGestureField({ ...opts, gestures: [gesture] })(2);
  const denseState = createGestureField({ ...opts, gestures: [dense] })(2);
  close(sparseState.deposits.reduce((sum, p) => sum + p.weight, 0), 1);
  assert.equal(sparseState.deposits.length, 5);
  close(fieldValue([0.5, 0.4], sparseState.deposits), fieldValue([0.5, 0.4], denseState.deposits));
  const times = sparseState.deposits.map(p => p.time);
  assert.equal(new Set(times).size, times.length);
});

test('response delay affects material emission while the input remains on its own clock', () => {
  const sample = createGestureField({ gestures: [gesture], stepSeconds: 0.1, responseDelaySeconds: 0.4 });
  assert.equal(sample(1.3).pointers[0].active, true);
  assert.equal(sample(1.3).deposits.length, 0);
  assert.ok(sample(1.5).deposits.length > 0);
});

test('ambiguous input identity and invalid time sampling fail before rendering', () => {
  assert.throws(() => createGestureField({ gestures: [gesture, gesture] }), /unique/);
  assert.throws(() => createGestureField({ gestures: [gesture], stepSeconds: 0 }), /positive/);
  assert.throws(() => createGestureField({ gestures: [{ ...gesture, points: [...gesture.points].reverse() }] }), /increasing/);
  assert.throws(() => createGestureField({ gestures: [gesture] })(NaN), /finite/);
});
