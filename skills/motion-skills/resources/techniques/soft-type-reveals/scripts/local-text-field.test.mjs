import test from 'node:test';
import assert from 'node:assert/strict';
import { cellNoise, prepareTextFieldState, sampleTextField, createTextFieldRenderer } from './local-text-field.mjs';

const state = options => prepareTextFieldState(options, [800, 480]);
const near = (a, b, tolerance = 1e-10) => assert(Math.abs(a - b) <= tolerance, `${a} differs from ${b}`);

test('resolved endpoints preserve exact state, including transparent reveal holds', () => {
  for (const mode of ['resolve', 'refract']) {
    for (const progress of [-3, 0, 1, 7]) {
      const s = state({ mode, progress, region: [100, 80, 400, 300] });
      assert.equal(s.envelope, 0);
      for (const point of [[100, 80], [101, 81], [200, 210], [499.9, 379.9]]) {
        const value = sampleTextField(point, s);
        assert.equal(value.mix, mode === 'resolve' ? Math.max(0, Math.min(1, progress)) : 0);
        assert.deepEqual(value.displacement, [0, 0]);
        assert.equal(value.accentWeight, 0);
      }
    }
  }
});

test('a local effect never changes the unchanged sentence context', () => {
  for (const mode of ['resolve', 'refract']) {
    for (const progress of [0, 0.1, 0.5, 0.9, 1]) {
      const s = state({ mode, progress, region: [100, 80, 400, 300] });
      for (const point of [[99.999, 200], [500, 200], [200, 79.999], [200, 380], [0, 0], [799, 479]]) {
        assert.deepEqual(sampleTextField(point, s), { mix: 0, displacement: [0, 0], accentWeight: 0 });
      }
    }
  }
});

test('cell transitions remain monotone and stable when frames are sampled out of order', () => {
  const points = Array.from({ length: 36 }, (_, i) => [55 + i % 9 * 80, 55 + Math.floor(i / 9) * 100]);
  const options = { mode: 'resolve', cellSize: [16, 14], seed: 0xabcdef01, direction: 'right' };
  const before = JSON.stringify(options);
  const sample = p => points.map(point => sampleTextField(point, state({ ...options, progress: p })));
  const reference = sample(0.4);
  for (const p of [0.8, 0.2, 0.9, 0.4]) {
    const result = sample(p);
    if (p === 0.4) assert.deepEqual(result, reference);
  }
  let prior = points.map(() => 0);
  for (let i = 0; i <= 100; i++) {
    const current = sample(i / 100).map(value => value.mix);
    current.forEach((value, j) => assert(value >= prior[j]));
    prior = current;
  }
  assert.equal(JSON.stringify(options), before);
  assert.notDeepEqual(points.map(([x, y]) => cellNoise([x, y], 3)), points.map(([x, y]) => cellNoise([x, y], 4)));
});

test('the pixel front follows its declared direction rather than random full-frame flicker', () => {
  const probes = { right: [[20, 200], [780, 200]], left: [[780, 200], [20, 200]],
    down: [[400, 20], [400, 460]], up: [[400, 460], [400, 20]] };
  for (const [direction, [early, late]] of Object.entries(probes)) {
    for (const seed of [0, 13, 0xffffffff]) {
      const s = state({ progress: 0.3, direction, seed });
      assert.equal(sampleTextField(early, s).mix, 1);
      assert.equal(sampleTextField(late, s).mix, 0);
    }
  }
});

test('local refractive displacement decays at the ellipse and rectangular boundary', () => {
  const s = state({ mode: 'refract', progress: 0.5, region: [200, 120, 400, 240],
    center: [200, 240], radius: [180, 100], strength: [40, 30] });
  assert.deepEqual(sampleTextField([200, 240], s).displacement, [0, 0]);
  assert.deepEqual(sampleTextField([380, 240], s).displacement, [0, 0]);
  assert.deepEqual(sampleTextField([300, 340], s).displacement, [0, 0]);
  const nearEdge = sampleTextField([200.000001, 250], s).displacement;
  assert(Math.hypot(...nearEdge) < 1e-10);
  const active = sampleTextField([270, 250], s).displacement;
  assert(Math.hypot(...active) > 1);
  assert(Math.abs(active[0]) <= 40 && Math.abs(active[1]) <= 30);
});

test('layout scaling preserves cell identity and scales the local displacement', () => {
  const options = { mode: 'refract', progress: 0.45, region: [100, 80, 400, 300],
    center: [300, 230], radius: [100, 80], strength: [40, 20], cellSize: [12, 8] };
  const a = prepareTextFieldState(options, [800, 480]);
  const b = prepareTextFieldState({ ...options,
    ...Object.fromEntries(['region', 'center', 'radius', 'strength', 'cellSize'].map(key => [key, options[key].map(x => x * 2)])) }, [1600, 960]);
  const pa = [340, 250], pb = pa.map(x => x * 2);
  sampleTextField(pa, a).displacement.forEach((v, i) => near(sampleTextField(pb, b).displacement[i], v * 2));
  assert.deepEqual(a.gridSize, b.gridSize);
  a.mode = b.mode = 'resolve';
  assert.deepEqual(sampleTextField(pa, a), sampleTextField(pb, b));
});

test('invalid inputs and unavailable WebGL report an actual failure', () => {
  for (const bad of [NaN, Infinity, -Infinity]) {
    assert.throws(() => state({ progress: bad }), /finite/);
    assert.throws(() => state({ center: [bad, 20] }), /finite/);
    assert.throws(() => state({ strength: [10, bad] }), /finite/);
  }
  for (const options of [{ radius: [0, 1] }, { cellSize: [-1, 8] }, { region: [0, 0, 801, 480] },
    { seed: -1 }, { seed: 1.2 }, { edgeWidth: -0.1 }, { accent: [1.1, 0, 0] }, { direction: 'diagonal' }, { mode: 'blur' }]) {
    assert.throws(() => state(options));
  }
  assert.throws(() => state({ center: new Array(2) }), /finite/);
  assert.throws(() => cellNoise([0, 0.5]), /int32/);
  assert.throws(() => createTextFieldRenderer({ width: 800, height: 480, getContext: () => null }), /WebGL2 is unavailable/);
});
