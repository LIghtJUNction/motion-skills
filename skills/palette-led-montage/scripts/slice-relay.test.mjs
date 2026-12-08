import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSliceRelay, sliceRelayPlan} from './slice-relay.mjs';

const base = {sourceWidth: 317, sourceHeight: 181, width: 411, height: 229, amount: 0.7};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);

test('zero endpoint samples the full image exactly once', () => {
  assert.deepEqual(sliceRelayPlan({...base, amount: 0, bands: 17}), [
    {sx: 0, sy: 0, sw: 317, sh: 181, dx: 0, dy: 0, dw: 411, dh: 229},
  ]);
});

test('both axes cover the complete target without gaps or source overflow', () => {
  for (const axis of ['x', 'y']) for (const amount of [0.001, 0.3, 1]) {
    for (const [width, height, bands] of [[411, 229, 8], [11, 7, 101], [8.25, 0.5, 6]]) {
      const plan = sliceRelayPlan({...base, width, height, bands, amount, axis});
      let edge = 0;
      for (const r of plan) {
        assert.ok(r.sx >= 0 && r.sy >= 0 && r.sw > 0 && r.sh > 0);
        assert.ok(r.sx + r.sw <= base.sourceWidth + 1e-8);
        assert.ok(r.sy + r.sh <= base.sourceHeight + 1e-8);
        if (axis === 'x') {
          near(r.dy, edge); near(r.dx, 0); near(r.dw, width); edge += r.dh;
        } else {
          near(r.dx, edge); near(r.dy, 0); near(r.dh, height); edge += r.dw;
        }
      }
      near(edge, axis === 'x' ? height : width);
    }
  }
});

test('repeat calls are deterministic and peak fraction matches the requested crop', () => {
  assert.deepEqual(sliceRelayPlan(base), sliceRelayPlan(base));
  for (const axis of ['x', 'y']) {
    for (const r of sliceRelayPlan({...base, axis, amount: 1, minSourceFraction: 0.05})) {
      near(axis === 'x' ? r.sw : r.sh, (axis === 'x' ? 317 : 181) * 0.05);
    }
  }
});

test('invalid parameters fail before any drawing', () => {
  for (const invalid of [{amount: -1}, {amount: NaN}, {amount: 1.01}, {amount: undefined},
    {width: 0}, {height: Infinity}, {sourceWidth: -2}, {axis: 'z'}, {bands: 0},
    {bands: 1.5}, {focus: -0.01}, {focus: '0.5'}, {minSourceFraction: 0}]) {
    assert.throws(() => sliceRelayPlan({...base, ...invalid}), RangeError);
  }
});

test('draw honors intrinsic dimension precedence and restores on errors', () => {
  const calls = [];
  const ctx = {canvas: {}, save: () => calls.push('save'), restore: () => calls.push('restore'),
    drawImage: (...args) => calls.push(args)};
  const image = {naturalWidth: 40, naturalHeight: 20, videoWidth: 90, videoHeight: 60,
    width: 400, height: 200};
  drawSliceRelay(ctx, image, {amount: 0});
  assert.deepEqual(calls, ['save', [image, 0, 0, 40, 20, 0, 0, 40, 20], 'restore']);
  assert.throws(() => drawSliceRelay(ctx, {naturalWidth: 0, naturalHeight: 0, width: 9, height: 9},
    {amount: 1}), RangeError);
  assert.throws(() => drawSliceRelay(ctx, ctx.canvas, {amount: 0}), /snapshot/);
  const video = {videoWidth: 64, videoHeight: 36, width: 640, height: 360};
  assert.equal(drawSliceRelay(ctx, video, {amount: 0})[0].sw, 64);
  calls.length = 0;
  ctx.drawImage = () => {throw new Error('render failed');};
  assert.throws(() => drawSliceRelay(ctx, image, {amount: 0}), /render failed/);
  assert.deepEqual(calls, ['save', 'restore']);
});
