import test from 'node:test';
import assert from 'node:assert/strict';
import { planFlow, sampleFlow, groupValues, arrivalEvents } from './representation-flow.mjs';

const source = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 20, y: 10 }];
const target = [{ id: 'b', x: 100, y: 40 }, { id: 'a', x: 120, y: 80 }];
const links = [{ sourceId: 'a', targetId: 'a' }, { sourceId: 'b', targetId: 'b' }];
const plan = () => planFlow({ sources: source, targets: target, links, start: 1, duration: 1, stagger: 0.4, bend: -20 });

test('identity survives reordered representations with exact settled endpoints', () => {
  const p = plan(), first = sampleFlow(p, 0), last = sampleFlow(p, 5);
  assert.deepEqual(first.transfers.map(item => [item.sourceId, item.x, item.y]), [['a', 0, 0], ['b', 20, 10]]);
  assert.deepEqual(last.transfers.map(item => [item.targetId, item.x, item.y]), [['a', 120, 80], ['b', 100, 40]]);
  assert.ok(last.targets.every(item => item.complete));
  for (let t = 0; t <= 3; t += 1 / 60) {
    const state = sampleFlow(p, t);
    for (const item of state.transfers) {
      assert.equal(item.sourceId, item.targetId);
      assert.ok(Number.isFinite(item.x) && Number.isFinite(item.y));
      assert.ok(item.progress >= 0 && item.progress <= 1);
      assert.ok(Math.abs(item.sourceWeight + item.targetWeight - 1) < 1e-12);
    }
  }
});

test('a many-to-one target becomes complete only after its last input arrives', () => {
  const p = planFlow({ sources: source, targets: [{ id: 'group', x: 50, y: 50 }],
    links: source.map(item => ({ sourceId: item.id, targetId: 'group' })), start: 1, duration: 1, stagger: 0.7 });
  assert.equal(sampleFlow(p, 2.1).targets[0].arrived, 1);
  assert.equal(sampleFlow(p, 2.1).targets[0].complete, false);
  assert.equal(sampleFlow(p, 2.7).targets[0].complete, true);
  assert.deepEqual(arrivalEvents(p), [{ type: 'representation-arrival', targetId: 'group', seconds: 2.7, sourceIds: ['a', 'b'] }]);
});

test('one-to-many keeps source membership and independent target identities', () => {
  const p = planFlow({ sources: [source[0]], targets: target,
    links: target.map(item => ({ sourceId: 'a', targetId: item.id })), duration: 1 });
  const state = sampleFlow(p, 2);
  assert.equal(state.sources.length, 1);
  assert.equal(state.sources[0].links, 2);
  assert.deepEqual(state.transfers.map(item => item.sourceId), ['a', 'a']);
  assert.ok(state.targets.every(item => item.complete));
});

test('reduced motion keeps endpoint poses and preserves arrival timing', () => {
  const p = plan();
  for (let t = 0; t <= 3; t += 1 / 60) {
    const ordinary = sampleFlow(p, t), reduced = sampleFlow(p, t, { reducedMotion: true });
    assert.deepEqual(reduced.targets, ordinary.targets);
    for (const item of reduced.transfers) {
      assert.ok(item.progress === 0 || item.progress === 1);
      assert.equal(item.carrierVisible, false);
    }
  }
});

test('group reduction preserves membership, counts, sums and weighted total', () => {
  const items = [{ id: 'a', value: 2 }, { id: 'b', value: 8 }, { id: 'c', value: 20 }];
  const groups = [{ id: 'left', members: ['a', 'c'] }, { id: 'right', members: ['b'] }];
  assert.deepEqual(groupValues(items, groups, 'count').map(item => item.value), [2, 1]);
  assert.deepEqual(groupValues(items, groups, 'sum').map(item => item.value), [22, 8]);
  const means = groupValues(items, groups, 'mean');
  assert.deepEqual(means.map(item => item.value), [11, 8]);
  assert.equal(means.reduce((total, item) => total + item.value * item.count, 0), 30);
  assert.deepEqual(means[0].members, ['a', 'c']);
  assert.throws(() => groupValues(items, [{ id: 'x', members: ['a', 'a', 'b', 'c'] }]));
  assert.throws(() => groupValues(items, [{ id: 'x', members: ['a', 'b'] }]));
  assert.throws(() => groupValues(items, [{ id: 'x', members: ['a', 'b', 'c', 'd'] }]));
});

test('missing, duplicated and malformed mappings fail instead of fabricating a match', () => {
  const base = { sources: source, targets: target, links };
  assert.throws(() => planFlow({ ...base, links: [links[0]] }), /Unmapped/);
  assert.throws(() => planFlow({ ...base, links: [...links, links[0]] }), /Duplicate correspondence/);
  assert.throws(() => planFlow({ ...base, sources: [...source, source[0]] }), /Duplicate source/);
  assert.throws(() => planFlow({ ...base, links: [{ sourceId: 'missing', targetId: 'a' }] }), /Unknown/);
  assert.throws(() => planFlow({ ...base, duration: 0 }));
  assert.throws(() => planFlow({ ...base, stagger: -1 }));
  assert.throws(() => planFlow({ ...base, targets: [{ id: 'a', x: NaN, y: 1 }] }));
  assert.throws(() => sampleFlow(plan(), NaN));
});

test('empty bins keep zero count and sum while an empty mean remains undefined', () => {
  const items = [{ id: 'a', value: 7 }], groups = [{ id: 'empty', members: [] }, { id: 'filled', members: ['a'] }];
  assert.deepEqual(groupValues(items, groups, 'count').map(item => item.value), [0, 1]);
  assert.deepEqual(groupValues(items, groups, 'sum').map(item => item.value), [0, 7]);
  assert.deepEqual(groupValues(items, groups, 'mean').map(item => item.value), [null, 7]);
});

test('a planned layout is independent of later input mutations and has continuous boundaries', () => {
  const sources = source.map(item => ({ ...item })), targets = target.map(item => ({ ...item }));
  const p = planFlow({ sources, targets, links, start: 1, duration: 1, bend: -20 });
  sources[0].x = 999; targets[1].x = 999;
  assert.equal(sampleFlow(p, 0).transfers[0].x, 0);
  assert.equal(sampleFlow(p, 3).transfers[0].x, 120);
  for (const boundary of [1, 2]) {
    const a = sampleFlow(p, boundary - 1e-5).transfers[0], b = sampleFlow(p, boundary + 1e-5).transfers[0];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-5);
  }
});
