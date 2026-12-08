import test from 'node:test';
import assert from 'node:assert/strict';
import { compileMaterialRemoval, sampleMaterialRemoval, removalEvents } from './material-removal.mjs';

const input = () => ({
  id: 'socket', start: 1, duration: 2, lifetime: 1, fade: 0.25, acceleration: [0, -2, 0],
  samples: [
    { id: 'body', position: [0, 0, 0], retained: true },
    { id: 'rim', position: [1, 2, 0], retained: false, remove: 0.5 },
    { id: 'bore', position: [0, 1, 0], retained: false, remove: 1, impulse: [0, 0, 0.5] },
  ],
});
const movingSource = (p, t) => ({ position: [p[0] + 2 * t, p[1], p[2]], velocity: [2, 0, 0] });

test('retained material stays on the solid before, during and after removal', () => {
  const plan = compileMaterialRemoval(input());
  for (const t of [-1, 1, 2, 3, 20]) {
    const sample = sampleMaterialRemoval(plan, t, movingSource).samples[0];
    assert.equal(sample.state, 'retained');
    assert.equal(sample.removeAt, null);
    assert.equal(sample.opacity, 1);
    assert.deepEqual(sample.position, [2 * t, 0, 0]);
  }
  const bad = input(); bad.samples[0].remove = 0;
  assert.throws(() => compileMaterialRemoval(bad), /Retained material/);
});

test('solid and debris ownership switch exactly at the shared removal time', () => {
  const plan = compileMaterialRemoval(input());
  for (const [t, expected] of [[1.999, 'attached'], [2, 'debris'], [2.999, 'debris'], [3, 'expired']]) {
    const state = sampleMaterialRemoval(plan, t);
    assert.equal(state.samples.filter(s => s.id === 'rim').length, 1);
    assert.equal(state.samples.find(s => s.id === 'rim').state, expected);
  }
  assert.equal(sampleMaterialRemoval(plan, 3).samples.find(s => s.id === 'bore').state, 'debris');
});

test('release uses the parent transform at birth, including inherited velocity and declared impulse', () => {
  const plan = compileMaterialRemoval(input());
  const birth = sampleMaterialRemoval(plan, 3, movingSource).samples.find(s => s.id === 'bore');
  assert.deepEqual(birth.position, [6, 1, 0]);
  assert.deepEqual(birth.velocity, [2, 0, 0.5]);
  const later = sampleMaterialRemoval(plan, 3.5, movingSource).samples.find(s => s.id === 'bore');
  assert.deepEqual(later.position, [7, 0.75, 0.25]);
  assert.deepEqual(later.velocity, [2, -1, 0.5]);
  const before = sampleMaterialRemoval(plan, 3 - 1e-7, movingSource).samples.find(s => s.id === 'bore');
  assert.ok(Math.abs(birth.position[0] - before.position[0]) < 1e-6);
});

test('nonsequential sampling has the same geometry, identity and audio events', () => {
  const plan = compileMaterialRemoval(input());
  const times = [0, 1.5, 2, 2.4, 3, 3.5, 4];
  const sequential = new Map(times.map(t => [t, sampleMaterialRemoval(plan, t, movingSource)]));
  for (const t of [4, 2.4, 0, 3.5, 2, 1.5, 3, 2.4]) {
    assert.deepEqual(sampleMaterialRemoval(plan, t, movingSource), sequential.get(t));
  }
  assert.deepEqual(removalEvents(plan).map(e => [e.sampleId, e.at]), [['rim', 2], ['bore', 3]]);
  assert.equal(new Set(removalEvents(plan).map(e => e.id)).size, 2);
});

test('lifetime and fading leave an explicit expired state with no rendered residue', () => {
  const plan = compileMaterialRemoval(input());
  const at = t => sampleMaterialRemoval(plan, t).samples.find(s => s.id === 'rim');
  assert.equal(at(2.75).opacity, 1);
  assert.equal(at(2.875).opacity, 0.5);
  assert.equal(at(3).opacity, 0);
  assert.equal(at(20).state, 'expired');
  assert.deepEqual(at(20).position, at(3).position);
});

test('compiled sample positions cannot be changed by the caller or callback', () => {
  const spec = input();
  const plan = compileMaterialRemoval(spec);
  spec.samples[1].position[0] = 123;
  assert.equal(plan.samples[1].position[0], 1);
  assert.throws(() => { plan.samples[1].position[0] = 123; }, TypeError);
  assert.throws(() => sampleMaterialRemoval(plan, 1, p => { p[0] = 123; return movingSource(p, 1); }), TypeError);
});

test('invalid geometry, identities, timing and source output fail at their boundary', () => {
  const changes = [
    s => { s.duration = NaN; },
    s => { s.duration = 0; },
    s => { s.start = -1; },
    s => { s.lifetime = 0; },
    s => { s.fade = 2; },
    s => { s.acceleration = [0, Infinity, 0]; },
    s => { s.samples[1].position = [1, 2]; },
    s => { s.samples[1].remove = Infinity; },
    s => { s.samples[1].remove = -0.1; },
    s => { s.samples[1].remove = 1.1; },
    s => { s.samples[1].id = 'body'; },
    s => { delete s.samples[1].retained; },
    s => { s.samples[0].impulse = [1, 0, 0]; },
  ];
  for (const change of changes) {
    const spec = input(); change(spec);
    assert.throws(() => compileMaterialRemoval(spec));
  }
  const plan = compileMaterialRemoval(input());
  assert.throws(() => sampleMaterialRemoval(plan, NaN), /Time/);
  assert.throws(() => sampleMaterialRemoval(plan, 2, () => ({ position: [0, 0, 0], velocity: [0, NaN, 0] })), /Source velocity/);
  assert.throws(() => sampleMaterialRemoval(plan, 2, () => ({ position: [Infinity, 0, 0], velocity: [0, 0, 0] })), /Source position/);
});
