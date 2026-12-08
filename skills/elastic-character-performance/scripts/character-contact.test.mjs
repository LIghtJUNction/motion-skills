import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rigid, compose, inverse, transformPoint, supportTarget,
  captureAttachment, attachedPose, twoBoneIK, measureContact,
} from './character-contact.mjs';

const close = (actual, expected, tolerance = 1e-9) => {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) <= tolerance, `${actual} != ${expected}`));
};
const length = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
const quarterTurn = [0, 0, Math.SQRT1_2, Math.SQRT1_2];
const movingSupport = t => rigid([2 * t, 0, -t], [0, Math.sin(t * Math.PI / 4), 0, Math.cos(t * Math.PI / 4)]);

test('rigid composition follows declared order and quaternion convention', () => {
  const parent = rigid([2, 3, 4], quarterTurn), local = rigid([1, 0, 0]);
  close(transformPoint(parent, [1, 0, 0]), [2, 4, 4]);
  close(compose(parent, local).position, [2, 4, 4]);
  close(transformPoint(inverse(parent), [2, 4, 4]), [1, 0, 0]);
  close(compose(inverse(parent), parent).position, [0, 0, 0]);
  close(transformPoint(rigid([0, 0, 0], quarterTurn.map(v => v * 4)), [1, 0, 0]), [0, 1, 0]);
});

test('locked foot follows translating and rotating support at arbitrary seeks', () => {
  close(supportTarget(movingSupport, [1, 0, 0], 0), [1, 0, 0]);
  close(supportTarget(movingSupport, [1, 0, 0], 1), [2, 0, -2]);
  const shuffled = [1, 0.3, 0, 0.7, 0.3];
  const results = shuffled.map(t => supportTarget(movingSupport, [1, 0, 0], t));
  close(results[1], results[4]);
  close(results[2], [1, 0, 0]);
});

test('attachment captures the actual world offset without a position or orientation jump', () => {
  const hand = rigid([2, 1, 0], quarterTurn);
  const prop = rigid([3, 2, -1], [0, Math.SQRT1_2, 0, Math.SQRT1_2]);
  const binding = captureAttachment(prop, hand), held = attachedPose(hand, binding);
  close(held.position, prop.position);
  for (const axis of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) close(transformPoint(held, axis), transformPoint(prop, axis));
  const moved = attachedPose(rigid([4, 1, 0], quarterTurn), binding);
  close(moved.position, [5, 2, -1]);
  const released = attachedPose(hand, binding);
  attachedPose(rigid([100, 0, 0]), binding);
  close(released.position, [3, 2, -1]);
  close(prop.position, [3, 2, -1]);
});

test('two-bone IK solves a known 3-4-5 triangle and preserves the authored pole side', () => {
  const a = twoBoneIK({ root: [0, 0, 0], target: [5, 0, 0], pole: [0, 0, 10], upper: 3, lower: 4 });
  close(a.joint, [1.8, 0, 2.4]);
  close(a.end, [5, 0, 0]);
  assert.ok(a.reachable);
  assert.equal(a.usedFallback, false);
  const b = twoBoneIK({ root: [0, 0, 0], target: [5, 0, 0], pole: [0, 0, -10], upper: 3, lower: 4 });
  close(b.joint, [1.8, 0, -2.4]);
  assert.ok(Math.abs(length(a.joint, a.end) - 4) < 1e-9);
});

test('unreachable and coincident targets retain bone lengths and report residuals', () => {
  const args = { root: [0, 0, 0], pole: [0, 1, 0], upper: 3, lower: 4 };
  const far = twoBoneIK({ ...args, target: [10, 0, 0] });
  close(far.end, [7, 0, 0]);
  assert.equal(far.reachable, false);
  assert.equal(far.error, 3);
  const near = twoBoneIK({ ...args, target: [0, 0, 0] });
  assert.equal(near.reachable, false);
  assert.equal(near.error, 1);
  assert.ok(Math.abs(length(near.joint, args.root) - 3) < 1e-9);
  assert.ok(Math.abs(length(near.joint, near.end) - 4) < 1e-9);
  const folded = twoBoneIK({ ...args, lower: 3, target: [0, 0, 0] });
  close(folded.end, [0, 0, 0]);
  close(folded.joint, [0, 3, 0]);
  assert.ok(folded.reachable);
});

test('collinear pole has a deterministic fallback without hidden frame history', () => {
  const args = { root: [0, 0, 0], target: [4, 0, 0], pole: [1, 0, 0], upper: 3, lower: 3, bendHint: [0, 0, 1] };
  const a = twoBoneIK(args);
  assert.ok(a.usedFallback);
  assert.ok(a.joint[2] > 0);
  close(a.joint, twoBoneIK(args).joint);
  const bothCollinear = twoBoneIK({ ...args, bendHint: [1, 0, 0] });
  assert.ok(bothCollinear.joint.every(Number.isFinite));
});

test('contact measurements distinguish carried contact from world-frozen sliding', () => {
  const anchor = [1, 0, 0], times = [0, 0.5, 1];
  const samples = times.map(time => ({ time, support: movingSupport(time), targetLocal: anchor, actualWorld: supportTarget(movingSupport, anchor, time) }));
  const perfect = measureContact(samples, { maxPositionError: 1e-8, maxGap: 1e-8, maxPenetration: 1e-8, maxSlip: 1e-8 });
  assert.equal(perfect.withinTolerances, true);
  const frozen = measureContact(times.map(time => ({ time, support: rigid([time, 0, 0]), targetLocal: [0, 0, 0], actualWorld: [0, 0, 0] })), { maxSlip: 0.01 });
  assert.equal(frozen.withinTolerances, false);
  assert.equal(frozen.summary.totalSlip, 1);
  assert.equal(frozen.summary.maxPositionError, 1);
});

test('local contact errors separate gap, penetration and cumulative tangential slip', () => {
  const samples = [0, 0.5, 1].map(time => ({ time, support: movingSupport(time), targetLocal: [0, 0, 0], actualWorld: transformPoint(movingSupport(time), [0.1 * time, 0.02, 0]) }));
  const result = measureContact(samples, { maxGap: 0.01, maxSlip: 0.05 });
  assert.equal(result.withinTolerances, false);
  close([result.summary.maxGap, result.summary.totalSlip, result.summary.maxSlipSpeed], [0.02, 0.1, 0.1]);
  assert.equal(result.summary.maxPenetration, 0);
  const below = measureContact([{ time: 0, support: rigid(), targetLocal: [0, 0, 0], actualWorld: [0, -0.03, 0] }], { maxPenetration: 0.01 });
  assert.equal(below.withinTolerances, false);
  assert.equal(below.summary.maxPenetration, 0.03);
  assert.equal(measureContact(samples).withinTolerances, null);
});

test('invalid transforms, bone lengths, normals and sample times fail explicitly', () => {
  assert.throws(() => rigid([0, 0, 0], [0, 0, 0, 0]), /rotation/);
  assert.throws(() => rigid([0, NaN, 0]), /finite/);
  assert.throws(() => transformPoint({}, [0, 0, 0]), /requires position and rotation/);
  assert.throws(() => twoBoneIK({ root: [0, 0, 0], target: [1, 0, 0], pole: [0, 1, 0], upper: 0, lower: 1 }), /positive/);
  const sample = { time: 0, support: rigid(), targetLocal: [0, 0, 0], actualWorld: [0, 0, 0] };
  assert.throws(() => measureContact([sample, sample]), /strictly increase/);
  assert.throws(() => measureContact([sample], { normalLocal: [0, 0, 0] }), /nonzero/);
  assert.throws(() => measureContact([sample], { maxGap: -1 }), /nonnegative/);
});
