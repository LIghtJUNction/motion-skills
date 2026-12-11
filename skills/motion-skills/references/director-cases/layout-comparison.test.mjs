import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleLayout, render } from './layout-comparison.mjs';

test('changing copy can conceal identical layout in all three shots', () => {
  const states = [.2, 2.2, 4.2].map(t => sampleLayout(t, 'repeated'));
  assert.equal(new Set(states.map(s => s.word)).size, 3);
  assert.equal(new Set(states.map(s => JSON.stringify([s.center, s.label]))).size, 1);
  const event = [.2, 2.2, 4.2].map(t => sampleLayout(t, 'event'));
  assert.equal(new Set(event.map(s => JSON.stringify([s.center, s.label]))).size, 3);
});
test('comparison preserves action, holds, timing and independent seek state', () => {
  for (let i = 0; i <= 180; i++) {
    const t = i / 30, a = sampleLayout(t, 'repeated'), b = sampleLayout(t, 'event');
    for (const key of ['shot', 'local', 'word', 'gap']) assert.deepEqual(a[key], b[key]);
    sampleLayout(5.9, 'event');
    assert.deepEqual(sampleLayout(t, 'event'), b);
  }
  assert.equal(sampleLayout(2.1, 'event').gap, sampleLayout(2.4, 'event').gap);
  assert.equal(sampleLayout(3.2, 'event').gap, sampleLayout(3.9, 'event').gap);
  // Independent numeric anchors: a constant gap must not pass the comparison.
  for (const variant of ['repeated', 'event']) {
    for (const [t, gap] of [[0, 35], [2.4, 35], [2.8, 90], [3.2, 145],
      [4.4, 145], [4.8, 90], [5.2, 35], [6, 35]]) {
      assert.ok(Math.abs(sampleLayout(t, variant).gap - gap) < 1e-9, `${variant} at ${t}s`);
    }
  }
  assert.equal(sampleLayout(6, 'event').shot, 2);
  assert.throws(() => sampleLayout(NaN, 'event'));
});
function recordingContext() {
  const stack = [], calls = { scales: [], translations: [], labels: [], boxes: [] };
  const ctx = {
    fillStyle: 'initial-ink', font: 'initial-font', textAlign: 'right',
    save(){ stack.push([this.fillStyle, this.font, this.textAlign]); },
    restore(){ [this.fillStyle, this.font, this.textAlign] = stack.pop(); },
    scale(...args){ calls.scales.push(args); },
    translate(...args){ calls.translations.push(args); },
    fillRect(...args){ calls.boxes.push(args); },
    fillText(...args){ calls.labels.push(args); }
  };
  return { ctx, calls, stack };
}
test('actual render scales and places both panels and draws sampled square positions', () => {
  const { ctx, calls, stack } = recordingContext();
  render(ctx, 2.8, 640, 200);
  assert.equal(stack.length, 0);
  assert.deepEqual(calls.scales, [[.5, .5]]);
  assert.deepEqual(calls.translations, [[0, 40], [640, 40]]);
  assert.equal(calls.boxes.length, 7);
  // At the separation midpoint gap=90; panel-local centers are (320,190)/(320,140).
  const rounded = boxes => boxes.map(box => box.map(v => Math.round(v * 1e9) / 1e9));
  assert.deepEqual(rounded(calls.boxes.slice(1, 3)), [[210, 170, 40, 40], [390, 170, 40, 40]]);
  assert.deepEqual(rounded(calls.boxes.slice(4, 6)), [[210, 120, 40, 40], [390, 120, 40, 40]]);
  assert.equal(calls.labels[0][0], calls.labels[1][0]);
  assert.notDeepEqual(calls.labels[0].slice(1), calls.labels[1].slice(1));
});
test('render restores caller state after invalid time and drawing errors, then can be reused', () => {
  for (const failure of ['invalid-time', 'drawing']) {
    const { ctx, stack } = recordingContext();
    const before = [ctx.fillStyle, ctx.font, ctx.textAlign];
    const original = ctx.fillText;
    if (failure === 'drawing') ctx.fillText = () => { throw new Error('drawing failed'); };
    assert.throws(() => render(ctx, failure === 'invalid-time' ? NaN : 2.8, 640, 200),
      failure === 'invalid-time' ? /seconds must be finite/ : /drawing failed/);
    assert.equal(stack.length, 0);
    assert.deepEqual([ctx.fillStyle, ctx.font, ctx.textAlign], before);
    ctx.fillText = original;
    render(ctx, 2.8, 640, 200);
    assert.equal(stack.length, 0);
    assert.deepEqual([ctx.fillStyle, ctx.font, ctx.textAlign], before);
  }
});
