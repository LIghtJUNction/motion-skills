import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleLayout, render } from './layout-comparison.mjs';

test('changing copy can conceal identical layout in all three shots', () => {
  const states = [.2, 2.2, 4.2].map(t => sampleLayout(t, 'repeated'));
  assert.equal(new Set(states.map(s => s.word)).size, 3);
  assert.equal(new Set(states.map(s => JSON.stringify([s.center, s.label]))).size, 1);
  const event = [.2, 2.2, 4.2].map(t => sampleLayout(t, 'event'));
  assert.equal(new Set(event.map(s => JSON.stringify([s.center, s.label]))).size, 3);
});
test('comparison preserves action, holds, timing and independent seek state', () => {
  for (let i = 0; i <= 180; i++) {
    const t = i / 30, a = sampleLayout(t, 'repeated'), b = sampleLayout(t, 'event');
    for (const key of ['shot', 'local', 'word', 'gap']) assert.deepEqual(a[key], b[key]);
    sampleLayout(5.9, 'event');
    assert.deepEqual(sampleLayout(t, 'event'), b);
  }
  assert.equal(sampleLayout(2.1, 'event').gap, sampleLayout(2.4, 'event').gap);
  assert.equal(sampleLayout(3.2, 'event').gap, sampleLayout(3.9, 'event').gap);
  assert.equal(sampleLayout(6, 'event').shot, 2);
  assert.throws(() => sampleLayout(NaN, 'event'));
});
test('actual render draws both treatments with balanced transforms', () => {
  let depth = 0; const labels = [], boxes = [];
  const ctx = { save(){depth++;}, restore(){depth--;}, scale(){}, translate(){},
    fillRect(...args){boxes.push(args);}, fillText(...args){labels.push(args);} };
  render(ctx, 2.8, 1280, 400);
  assert.equal(depth, 0);
  assert.equal(boxes.length, 7);
  assert.equal(labels[0][0], labels[1][0]);
  assert.notDeepEqual(labels[0].slice(1), labels[1].slice(1));
});
