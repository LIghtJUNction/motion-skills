import test from 'node:test';
import assert from 'node:assert/strict';
import { compileMaterialEvent, phaseAt, sampleMaterialEvent } from './event-timeline.mjs';

const specification = () => ({ id: 'tension', phases: [
  { id: 'gather', duration: 1.7 }, { id: 'release', duration: 0.8 }, { id: 'residue', duration: 4.5 },
], fragments: [{ id: 'patch', u: 0.6, detach: { phase: 'release', progress: 0.25 }, lifetime: 4 }] });
const source = (u, t) => ({ position: [u + t * t, 3 * t], velocity: [2 * t, 3] });
const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≈ ${expected}`);

test('detachment preserves parent position and velocity without a declared impulse', () => {
  const event = compileMaterialEvent(specification()), birth = event.fragments[0].birth;
  const at = sampleMaterialEvent(event, birth, source).fragments[0];
  assert.deepEqual(at.position, source(0.6, birth).position);
  assert.deepEqual(at.velocity, source(0.6, birth).velocity);
  const dt = 1e-5, after = sampleMaterialEvent(event, birth + dt, source).fragments[0];
  for (let i = 0; i < 2; i++) near((after.position[i] - at.position[i]) / dt, at.velocity[i], 1e-7);
  assert.equal(sampleMaterialEvent(event, birth - dt, source).fragments[0].state, 'attached');
  assert.equal(at.state, 'detached');
});

test('arbitrary sample order and output frame rates preserve state and fragment identity', () => {
  const event = compileMaterialEvent(specification());
  const times = [0, 2, 2.5, 4, 6.9];
  const snapshots = new Map(times.map(t => [t, sampleMaterialEvent(event, t, source)]));
  for (const t of [6.9, 2, 0, 4, 2.5, 4]) assert.deepEqual(sampleMaterialEvent(event, t, source), snapshots.get(t));
  assert.deepEqual(sampleMaterialEvent(event, 60 / 30, source), sampleMaterialEvent(event, 120 / 60, source));
  assert.equal(snapshots.get(0).fragments[0].id, snapshots.get(6.9).fragments[0].id);
});

test('custom phase boundaries and endpoint holds follow the declared clock', () => {
  const event = compileMaterialEvent(specification());
  assert.equal(phaseAt(event, 1.7).id, 'release');
  assert.equal(phaseAt(event, 2.5).id, 'residue');
  assert.equal(phaseAt(event, 7).u, 1);
  assert.equal(phaseAt(event, -2).seconds, 0);
  assert.deepEqual(sampleMaterialEvent(event, 12, source), sampleMaterialEvent(event, 7, source));
  const last = sampleMaterialEvent(event, 7, source).fragments[0];
  assert.equal(last.state, 'expired');
  assert.equal(last.opacity, 0);
});

test('ballistic fall and drag satisfy position, velocity and acceleration relationships', () => {
  const spec = specification();
  Object.assign(spec.fragments[0], { impulse: [1, -2], acceleration: [0, 2] });
  let event = compileMaterialEvent(spec), birth = event.fragments[0].birth;
  const start = sampleMaterialEvent(event, birth, source).fragments[0];
  const one = sampleMaterialEvent(event, birth + 1, source).fragments[0];
  near(one.position[0], start.position[0] + start.velocity[0]);
  near(one.position[1], start.position[1] + start.velocity[1] + 1);
  near(one.velocity[1], start.velocity[1] + 2);
  spec.fragments[0].drag = 0.8;
  event = compileMaterialEvent(spec);
  const t = birth + 0.7, h = 1e-4;
  const before = sampleMaterialEvent(event, t - h, source).fragments[0];
  const at = sampleMaterialEvent(event, t, source).fragments[0];
  const after = sampleMaterialEvent(event, t + h, source).fragments[0];
  for (let i = 0; i < 2; i++) {
    near((after.position[i] - before.position[i]) / (2 * h), at.velocity[i], 1e-6);
    near((after.velocity[i] - before.velocity[i]) / (2 * h), spec.fragments[0].acceleration[i] - 0.8 * at.velocity[i], 1e-6);
  }
});

test('invalid phase and fragment definitions fail before producing geometry', () => {
  const unknown = specification(); unknown.fragments[0].detach.phase = 'absent';
  assert.throws(() => compileMaterialEvent(unknown), /known phase/);
  const duplicate = specification(); duplicate.fragments.push({ ...duplicate.fragments[0] });
  assert.throws(() => compileMaterialEvent(duplicate), /unique/);
  const negative = specification(); negative.phases[0].duration = -1;
  assert.throws(() => compileMaterialEvent(negative), /positive/);
  const event = compileMaterialEvent(specification());
  assert.throws(() => sampleMaterialEvent(event, NaN, source), /finite/);
  assert.throws(() => sampleMaterialEvent(event, 2, () => ({ position: [0, 0], velocity: [NaN, 0] })), /finite/);
});
