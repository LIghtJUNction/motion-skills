import test from 'node:test';
import assert from 'node:assert/strict';
import { screenLattice, focusEnvelope, sampleBackdrop, drawHalftoneStage } from './halftone-stage.mjs';

test('nondivisible delivery sizes and negative origins cover the full image', () => {
  for (const [width, height, pitch, origin] of [[1279, 719, 7, [0, 0]], [513, 287, 6, [-3, -8]]]) {
    const grid = screenLattice(width, height, pitch, origin);
    assert.ok(grid.x0 <= 0 && grid.y0 <= 0);
    assert.ok(grid.x0 + grid.columns * pitch >= width);
    assert.ok(grid.y0 + grid.rows * pitch >= height);
    assert.deepEqual(grid, screenLattice(width, height, pitch, origin.map(value => value + pitch)));
  }
  assert.throws(() => screenLattice(1280, 720, 0), RangeError);
});

test('focus boundaries have continuous holds and support out-of-order rendering', () => {
  const options = { enter: [1, 2], leave: [5, 6] };
  const times = [0, 1, 1.5, 2, 4, 5, 5.5, 6, 8];
  const values = times.map(t => focusEnvelope(t, options));
  assert.deepEqual(values, [0, 0, 0.5, 1, 1, 1, 0.5, 0, 0]);
  for (const t of [...times].reverse()) assert.equal(focusEnvelope(t, options), values[times.indexOf(t)]);
  for (const boundary of [1, 2, 5, 6]) assert.ok(Math.abs(focusEnvelope(boundary - 1e-4, options) - focusEnvelope(boundary + 1e-4, options)) < 1e-6);
  assert.throws(() => focusEnvelope(0, { enter: [1, 3], leave: [2, 4] }), RangeError);
});

test('spatial filter preserves a constant color and never samples beyond image bounds', () => {
  const sampler = (u, v) => {
    assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1);
    return [30, 120, 240];
  };
  for (const [u, v] of [[0, 0], [1, 1], [0.5, 0.5]]) assert.deepEqual(sampleBackdrop(sampler, u, v, 0, 24, 1280, 720), [30, 120, 240]);
  assert.throws(() => sampleBackdrop(() => [NaN, 1, 2], 0.5, 0.5, 0, 0, 100, 100), TypeError);
});

function stateContext() {
  const stack = [];
  return {
    globalAlpha: 0.72, filter: 'blur(2px)', fillStyle: '#abc',
    save() { stack.push([this.globalAlpha, this.filter, this.fillStyle]); },
    restore() { [this.globalAlpha, this.filter, this.fillStyle] = stack.pop(); },
    beginPath() {}, rect() {}, clip() {}, fillRect() {}, arc() {}, fill() {},
  };
}

test('background state cannot leak into the next foreground pass, even on sampler failure', () => {
  const ctx = stateContext();
  assert.throws(() => drawHalftoneStage(ctx, { width: 30, height: 20, sample: () => [1, Infinity, 2] }), TypeError);
  assert.equal(ctx.globalAlpha, 0.72); assert.equal(ctx.filter, 'blur(2px)'); assert.equal(ctx.fillStyle, '#abc');
});

test('reduced motion fixes sampler time and focus for any requested playback time', () => {
  const seen = [];
  const options = { width: 32, height: 24, reducedMotion: true, sample: (u, v, t) => { seen.push(t); return [100, 120, 130]; } };
  const a = drawHalftoneStage(stateContext(), { ...options, time: 0 });
  const b = drawHalftoneStage(stateContext(), { ...options, time: 7.7 });
  assert.deepEqual(a, b); assert.equal(a.focus, 1); assert.ok(seen.every(t => t === 0));
});
