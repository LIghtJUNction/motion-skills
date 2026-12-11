import test from 'node:test';
import assert from 'node:assert/strict';
import { planFlow, phraseFrames, sampleFlow } from '../skills/representation-flow/scripts/representation-flow.mjs';
import { turnWindow } from '../skills/soft-type-reveals/scripts/turn-window.mjs';

const plan = planFlow({
  sources: [{ id: 'heel', x: 0, y: 8 }, { id: 'toe', x: 0, y: 0 }],
  targets: [{ id: 'step', x: 2, y: 1 }, { id: 'tap', x: 7, y: 1 }],
  links: [
    { sourceId: 'heel', targetId: 'step' },
    { sourceId: 'toe', targetId: 'step', duration: .404 },
    { sourceId: 'toe', targetId: 'tap' },
  ],
  duration: .25,
});
const hit = (id, time, targetId = 'step') => ({ id, time, targetId });

test('independent absolute accents avoid accumulating frame drift across a long phrase', () => {
  const fps = 30000 / 1001;
  const hits = Array.from({ length: 2049 }, (_, i) => hit(String(i), 1 + i / 7));
  const groups = phraseFrames(plan, hits, fps);
  assert.equal(groups.length, hits.length);
  for (const [i, { frame, hits: [accent] }] of groups.entries()) {
    assert.equal(accent.time, hits[i].time);
    assert.ok(Math.abs(frame / fps - accent.time) <= 0.5 / fps);
  }
});

test('keep simultaneous members and nearby attacks together without retriggering the frame', () => {
  const hits = [hit('later', .418, 'tap'), hit('one', .414), hit('two', .414, 'tap')];
  const [group, extra] = phraseFrames(plan, hits, 24);
  assert.equal(extra, undefined);
  assert.equal(group.frame, 10);
  assert.deepEqual(group.hits.map(item => item.id), ['one', 'two', 'later']);
  assert.deepEqual(group.hits.map(item => item.sourceIds), [['heel', 'toe'], ['toe'], ['toe']]);
  assert.equal(group.hits[2].time, .418);
  assert.equal(hits[0].id, 'later');
});

test('a grouped result cannot sound or light up before its last member arrives', () => {
  const [{ frame }] = phraseFrames(plan, [hit('contact', .404)], 25);
  assert.equal(sampleFlow(plan, (frame - 1) / 25).complete, false);
  assert.equal(sampleFlow(plan, frame / 25).complete, true);
  assert.throws(() => phraseFrames(plan, [hit('early', .403)], 25), /precedes/);
  assert.throws(() => phraseFrames(plan, [hit('x', 1, 'missing')], 25), /Unknown/);
  assert.throws(() => phraseFrames(plan, [hit('x', 1), hit('x', 2)], 25), /Duplicate/);
  assert.throws(() => phraseFrames(plan, [hit('x', NaN)], 25), /finite/);
  assert.throws(() => phraseFrames(plan, [hit('x', 2)], 0), /positive/);
});

const turn = {
  bounds: { x: 25, y: 40, width: 170, height: 55 },
  padding: 18, depth: 12, edge: 'top', profiles: [[-1, 1, -.5], [.7, -.8, 1]],
  startFrame: 11, endFrame: 23, holdFrames: 3,
};

test('stepped poses seek independently of captions and return to a static reduced-motion box', () => {
  const rest = [[7, 22], [213, 22], [213, 113], [7, 113]];
  assert.deepEqual(turnWindow(turn, 10), rest);
  assert.deepEqual(turnWindow(turn, 11), turnWindow(turn, 13));
  assert.notDeepEqual(turnWindow(turn, 13), turnWindow(turn, 14));
  assert.deepEqual(turnWindow(turn, 17), turnWindow(turn, 11));
  assert.deepEqual(turnWindow(turn, 23), rest);
  assert.deepEqual(turnWindow(turn, 14, { reducedMotion: true }), rest);
});

test('each edge leaves its specified clearance on the innermost pose', () => {
  for (const [index, edge] of ['top', 'right', 'bottom', 'left'].entries()) {
    const points = turnWindow({ ...turn, edge }, 11);
    const offsets = points.slice(index + 1, index + 4)
      .map(([x, y]) => [40 - y, x - 195, y - 95, 25 - x][index]);
    assert.deepEqual(offsets, [6, 30, 12]);
  }
  for (const bad of [{ depth: 18 }, { profiles: [[1.2]] }, { holdFrames: 0 },
    { edge: 'diagonal' }, { endFrame: 11 }, { bounds: {} }]) {
    assert.throws(() => turnWindow({ ...turn, ...bad }, 12));
  }
});
