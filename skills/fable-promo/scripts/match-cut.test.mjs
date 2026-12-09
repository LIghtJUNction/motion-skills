import test from 'node:test';
import assert from 'node:assert/strict';
import { shotAt } from './match-cut.mjs';

test('an incoming start owns a cut despite floating-point overlap', () => {
  const shots = [
    { id: 'first', start: 0, end: 0.1 + 0.2 },
    { id: 'second', start: 0.3, end: 1 },
  ];
  const original = structuredClone(shots);
  const result = shotAt(0.3, shots);
  assert.equal(result.shot.id, 'second');
  assert.equal(result.localTime, 0);
  assert.equal(result.progress, 0);
  assert.equal(shotAt(0.3 - 1e-6, shots).shot.id, 'first');
  assert.deepEqual(shots, original);
});

test('accepted floating-point gaps remain covered until the incoming start', () => {
  const shots = [
    { id: 'first', start: 0, end: 0.3 },
    { id: 'second', start: 0.1 + 0.2, end: 1 },
  ];
  const before = shotAt(0.3, shots);
  assert.equal(before.shot.id, 'first');
  assert(before.progress < 1);
  assert.equal(shotAt(shots[1].start, shots).shot.id, 'second');
  assert.equal(shotAt(shots[1].start, shots).localTime, 0);
  assert.equal(shotAt(1, shots), null);
});

test('local progress uses the same shared boundary as shot selection', () => {
  const shots = [
    { id: 'first', start: 0, end: 0.3 + 5e-10 },
    { id: 'second', start: 0.3, end: 0.7 },
  ];
  assert.equal(shotAt(0.15, shots).progress, 0.5);
  assert.equal(shotAt(0.3, shots).shot.id, 'second');
  assert.equal(shotAt(-0.01, shots), null);
  assert.equal(shotAt(0.7, shots), null);
});

test('tolerance cannot accept reversed starts or real edit gaps', () => {
  assert.throws(() => shotAt(0, [
    { id: 'first', start: 0, end: 1e-10 },
    { id: 'second', start: 0, end: 1 },
  ]), /ordered/);
  assert.throws(() => shotAt(0.3, [
    { id: 'first', start: 0, end: 0.3 },
    { id: 'second', start: 0.31, end: 1 },
  ]), /contiguous/);
});
