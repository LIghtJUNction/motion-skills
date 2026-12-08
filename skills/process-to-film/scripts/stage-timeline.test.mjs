import test from 'node:test';
import assert from 'node:assert/strict';
import { compileConstruction, sampleConstruction } from './stage-timeline.mjs';

test('samples exact endpoints, smoothstep and time clamping', () => {
  const timeline = compileConstruction({
    duration: 8,
    steps: [{ id: 'body', start: 2, end: 6 }],
  });
  assert.deepEqual(sampleConstruction(timeline, -3), {
    time: 0, progress: { body: 0 }, active: [], completed: [],
  });
  assert.deepEqual(sampleConstruction(timeline, 2), {
    time: 2, progress: { body: 0 }, active: ['body'], completed: [],
  });
  assert.equal(sampleConstruction(timeline, 3).progress.body, 0.15625);
  assert.equal(sampleConstruction(timeline, 4).progress.body, 0.5);
  assert.equal(sampleConstruction(timeline, 5).progress.body, 0.84375);
  assert.deepEqual(sampleConstruction(timeline, 6), {
    time: 6, progress: { body: 1 }, active: [], completed: ['body'],
  });
  assert.deepEqual(sampleConstruction(timeline, 99), {
    time: 8, progress: { body: 1 }, active: [], completed: ['body'],
  });
});

test('zero-length steps complete at start, including a zero-duration timeline', () => {
  const timeline = compileConstruction({
    duration: 2,
    steps: [{ id: 'snap', start: 1, end: 1 }],
  });
  assert.equal(sampleConstruction(timeline, 0.999).progress.snap, 0);
  assert.deepEqual(sampleConstruction(timeline, 1), {
    time: 1, progress: { snap: 1 }, active: [], completed: ['snap'],
  });
  const instant = compileConstruction({
    duration: 0,
    steps: [{ id: 'base', start: 0, end: 0 }],
  });
  assert.deepEqual(sampleConstruction(instant, 10), {
    time: 0, progress: { base: 1 }, active: [], completed: ['base'],
  });
});

test('supports dependency chains in arbitrary input order and simultaneous independent groups', () => {
  const timeline = compileConstruction({
    duration: 6,
    steps: [
      { id: 'detail', start: 4, end: 6, after: ['body', 'support'] },
      { id: 'body', start: 2, end: 4, after: ['base'] },
      { id: 'support', start: 2, end: 4, after: ['base'] },
      { id: 'base', start: 0, end: 2 },
    ],
  });
  assert.deepEqual(sampleConstruction(timeline, 3), {
    time: 3,
    progress: { detail: 0, body: 0.5, support: 0.5, base: 1 },
    active: ['body', 'support'],
    completed: ['base'],
  });
  assert.deepEqual(sampleConstruction(timeline, 4).active, ['detail']);
  assert.deepEqual(sampleConstruction(timeline, 4).completed, ['body', 'support', 'base']);
});

test('rejects duplicate ids, unknown dependencies, cycles and premature dependent starts', () => {
  assert.throws(() => compileConstruction({ duration: 2, steps: [
    { id: 'a', start: 0, end: 1 }, { id: 'a', start: 1, end: 2 },
  ] }), /duplicate step id/);
  assert.throws(() => compileConstruction({ duration: 2, steps: [
    { id: 'a', start: 0, end: 1, after: ['missing'] },
  ] }), /unknown dependency/);
  // Zero-length intervals make a cycle temporally plausible; graph validation
  // must still reject it independently of the start/end constraint.
  assert.throws(() => compileConstruction({ duration: 0, steps: [
    { id: 'a', start: 0, end: 0, after: ['b'] },
    { id: 'b', start: 0, end: 0, after: ['a'] },
  ] }), /dependency cycle/);
  assert.throws(() => compileConstruction({ duration: 0, steps: [
    { id: 'a', start: 0, end: 0, after: ['a'] },
  ] }), /dependency cycle/);
  assert.throws(() => compileConstruction({ duration: 3, steps: [
    { id: 'base', start: 0, end: 2 },
    { id: 'body', start: 1, end: 3, after: ['base'] },
  ] }), /starts before dependency/);
});

test('rejects non-finite numeric input and invalid interval bounds', () => {
  for (const invalid of [NaN, Infinity, -Infinity, '2', undefined]) {
    assert.throws(() => compileConstruction({ duration: invalid, steps: [] }), /finite number/);
    for (const key of ['start', 'end']) {
      assert.throws(() => compileConstruction({ duration: 2, steps: [
        { id: 'a', start: 0, end: 2, [key]: invalid },
      ] }), /finite number/);
    }
    assert.throws(() => sampleConstruction(compileConstruction({ duration: 2, steps: [] }), invalid), /finite number/);
  }
  assert.throws(() => compileConstruction({ duration: -1, steps: [] }), /non-negative/);
  for (const [start, end] of [[-1, 1], [2, 1], [0, 3]]) {
    assert.throws(() => compileConstruction({ duration: 2, steps: [
      { id: 'a', start, end },
    ] }), /0 <= start <= end <= duration/);
  }
});

test('arbitrary seeks, repeated samples and different frame rates produce identical results', () => {
  const timeline = compileConstruction({ duration: 4, steps: [
    { id: 'a', start: 0, end: 2 },
    { id: 'b', start: 2, end: 4, after: ['a'] },
  ] });
  const seconds = [0, 0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4];
  const expected = new Map(seconds.map(t => [t, sampleConstruction(timeline, t)]));
  for (const fps of [24, 60]) {
    for (let frame = 0; frame <= 4 * fps; frame++) {
      const time = frame / fps;
      const actual = sampleConstruction(timeline, time);
      if (expected.has(time)) assert.deepEqual(actual, expected.get(time));
    }
  }
  for (const time of [4, 0, 3, 0.25, 2.5, 1.5, 2, 1, 0.5, 4, 0.25]) {
    assert.deepEqual(sampleConstruction(timeline, time), expected.get(time));
  }
});

test('compiling copies input and sampling never mutates the compiled timeline', () => {
  const input = { duration: 4, steps: [
    { id: 'base', start: 0, end: 2 },
    { id: 'body', start: 2, end: 4, after: ['base'] },
  ] };
  const original = structuredClone(input);
  const timeline = compileConstruction(input);
  assert.deepEqual(input, original);
  input.steps[1].after.push('unrelated');
  input.steps[0].end = 4;
  const before = structuredClone(timeline);
  const first = sampleConstruction(timeline, 3);
  first.progress.base = 0;
  first.active.push('unrelated');
  for (const time of [4, -1, 1, 3, 0, 2]) sampleConstruction(timeline, time);
  assert.deepEqual(timeline, before);
  assert.deepEqual(sampleConstruction(timeline, 3), {
    time: 3, progress: { base: 1, body: 0.5 }, active: ['body'], completed: ['base'],
  });
});

test('an empty construction timeline samples successfully', () => {
  assert.deepEqual(sampleConstruction(compileConstruction({ duration: 1, steps: [] }), 0.5), {
    time: 0.5, progress: {}, active: [], completed: [],
  });
});
