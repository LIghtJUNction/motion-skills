import test from 'node:test';
import assert from 'node:assert/strict';
import { quietLook } from './quiet-look.mjs';

const cue = { gaze: [1, 1.25], head: [1.2, 2], gazeDeg: -13, headDeg: -9 };
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, `${x} != ${y}`);

test('head catches up without pulling the eyes off the target', () => {
  const at = quietLook(cue);
  close(at(1.1, 2).headDeg, 0);
  assert.ok(at(1.1, 2).eyeLocalDeg < 0);
  for (const fps of [24, 30, 60]) {
    for (let f = Math.ceil(1.25 * fps); f <= 3 * fps; f++) {
      const pose = at(f / fps, 2);
      close(pose.headDeg + pose.eyeLocalDeg, -13);
      assert.equal(pose.reframe, 0);
    }
  }
  assert.deepEqual(at(3, 2), { headDeg: -9, eyeLocalDeg: -4, focusM: 2, reframe: 0 });
});

test('mirroring the action flips only the angles', () => {
  const left = quietLook(cue);
  const right = quietLook({ ...cue, gazeDeg: 13, headDeg: 9 });
  for (const t of [0, 1.15, 1.75, 2.5]) {
    const a = left(t, 1);
    const b = right(t, 1);
    close(a.headDeg, -b.headDeg);
    close(a.eyeLocalDeg, -b.eyeLocalDeg);
    assert.equal(a.focusM, b.focusM);
  }
});

test('a pull follows changing eye depth and leaves framing independent', () => {
  const at = quietLook({ ...cue, focus: [0, 1], reframe: [1.5, 3] });
  const end = at(4, 1.25, 8);
  assert.equal(end.focusM, 1.25);
  assert.equal(end.reframe, 1);
  const middle = at(0.5, 2, 8);
  close(middle.focusM, 3.2);
  assert.equal(middle.reframe, 0);
  assert.equal(at(-1, 2, 8).focusM, 8);
  assert.equal(at(1, 1.5, 8).focusM, 1.5);
  close(at(2.25, 1.25, 8).reframe, 0.5);
  assert.deepEqual(at(4, 1.25, 8), end);
});

test('rejects reversed timing, nonfinite inputs and missing focus planes', () => {
  for (const edit of [{ head: [0, 2] }, { head: [1.05, 1.2] }, { focus: [2, 2] },
    { gaze: [1, NaN] }, { gaze: Array(2) }, { reframe: [3, 1] }, { headDeg: Infinity }]) {
    assert.throws(() => quietLook({ ...cue, ...edit }));
  }
  const at = quietLook({ ...cue, focus: [0, 1] });
  assert.throws(() => at(0.4, 2));
  assert.throws(() => at(1, 0, 8));
  assert.throws(() => at(NaN, 2, 8));
});
