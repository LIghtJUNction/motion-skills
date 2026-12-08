import test from 'node:test';
import assert from 'node:assert/strict';
import { sample, inspectContacts } from './state.mjs';
import { inverse, transformPoint } from '../../skills/elastic-character-performance/scripts/character-contact.mjs';

const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('rendered limb endpoints reach the declared contacts throughout both scenes', () => {
  for (let frame = 0; frame < 720; frame++) {
    const state = sample(frame / 60);
    for (const limb of [...state.arms, ...state.legs]) {
      assert.ok(limb.reachable, `${state.scene} ${state.localTime}: unreachable limb`);
      assert.ok(limb.error < 1e-8);
    }
  }
  const reports = inspectContacts(60);
  assert.equal(reports.length, 8);
  for (const report of reports) {
    assert.equal(report.withinTolerances, true, `${report.interval} ${report.side}`);
    assert.ok(report.summary.maxPositionError < 1e-8);
  }
});

test('maintenance feet follow the moving platform while retaining local anchors', () => {
  const a = sample(6.5), b = sample(9.5);
  assert.ok(distance(a.actualFeet[0], b.actualFeet[0]) > 1, 'support actually moves');
  for (let i = 0; i < 2; i++) {
    assert.ok(distance(transformPoint(inverse(a.support), a.actualFeet[i]),
      transformPoint(inverse(b.support), b.actualFeet[i])) < 1e-8);
  }
});

test('plant ownership changes keep the pose continuous and the result persists', () => {
  const start = sample(0).pot, end = sample(5.9).pot;
  assert.ok(distance(start.position, sample(1.64).pot.position) < 1e-8);
  assert.ok(distance(end.position, sample(4.26).pot.position) < 1e-8);
  assert.ok(distance(start.position, end.position) > 150, 'action changes the world state');
  for (const time of [1.65, 4.25]) {
    assert.ok(distance(sample(time - 1e-6).pot.position, sample(time + 1e-6).pot.position) < 1e-5);
  }
  assert.ok(sample(2.3).pot.position[1] < start.position[1] - 30, 'lift clears the support');
});

test('valve response follows manipulation, and arbitrary seeks reproduce state', () => {
  assert.equal(sample(7.24).flow, 0);
  assert.equal(sample(7.64).wheelAngle, 0);
  assert.ok(sample(10).wheelAngle > 1);
  assert.equal(sample(11.9).flow, 1);
  for (const time of [10.4, 0.2, 4.25, 8.17, 2.33, 11.99]) {
    const first = sample(time);
    sample(5.5); sample(0); sample(11);
    assert.deepEqual(sample(time), first);
  }
});


test('elbow and knee bends stay continuous through reaches and circular controls', () => {
  for (const start of [0, 6]) {
    let previous = sample(start);
    for (let frame = 1; frame < 360; frame++) {
      const current = sample(start + frame / 60);
      for (const type of ['arms', 'legs']) {
        current[type].forEach((limb, side) => {
          assert.ok(distance(limb.joint, previous[type][side].joint) < 10,
            `${current.scene} ${current.localTime}: ${type}[${side}] bend jumps`);
        });
      }
      previous = current;
    }
  }
});


test('resting hands visibly clear the pot before approach and after release', () => {
  for (const time of [0, 5.5, 5.9]) {
    const s = sample(time), [x, y] = s.pot.position;
    for (const arm of s.arms) {
      const [hx, hy] = arm.end;
      // Conservative full pot/rim rectangle, including the encoded hand outline.
      const dx = Math.max(x - 48 - hx, 0, hx - (x + 48));
      const dy = Math.max(y - 82 - hy, 0, hy - (y + 10));
      assert.ok(Math.hypot(dx, dy) > 17, 'idle palm overlaps the prop silhouette');
    }
  }
});


test('maintenance resting hands clear the wheel before approach and after release', () => {
  for (const time of [6, 11.6, 11.9]) {
    const state = sample(time);
    for (const arm of state.arms) {
      assert.ok(Math.hypot(arm.end[0] - 730, arm.end[1] - 450) > 103,
        'resting palm overlaps the wheel rim');
    }
  }
});
