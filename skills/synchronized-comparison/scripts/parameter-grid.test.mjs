import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleParameterGrid, focusOpacity } from './parameter-grid.mjs';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);

test('every lane receives the same frozen input and remains in declared order', () => {
  const inputs = [];
  const result = sampleParameterGrid(1, { period: 4, panels: [
    { id: 'rotate', evaluate(input) { inputs.push(input); return [[input.cos, -input.sin], [input.sin, input.cos]]; } },
    { id: 'shear', evaluate(input) { inputs.push(input); return [[1, input.sin], [0, 1]]; } },
  ] });
  assert.equal(inputs[0], inputs[1]); assert.equal(inputs[0], result.input);
  assert.ok(Object.isFrozen(result.input)); assert.ok(Object.isFrozen(result.panels));
  assert.deepEqual(result.panels.map(panel => panel.id), ['rotate', 'shear']);
  close(result.panels[0].value[1][0], result.panels[1].value[0][1]);
  close(result.input.theta, Math.PI / 2);
});

test('seeking and repeated periods reproduce the parameter without frame integration', () => {
  const options = { period: 6, panels: [{ id: 'wave', evaluate: input => input.sin }] };
  const first = sampleParameterGrid(1.5, options);
  sampleParameterGrid(35, options);
  assert.deepEqual(sampleParameterGrid(1.5, options), first);
  close(sampleParameterGrid(601.5, options).input.theta, first.input.theta);
  close(sampleParameterGrid(6, options).input.theta, 0);
});

test('a lane cannot overwrite the input seen by subsequent lanes', () => {
  const result = sampleParameterGrid(0.4, { period: 4, panels: [
    { id: 'attempt', evaluate(input) { assert.throws(() => { input.sin = 99; }, TypeError); return input.sin; } },
    { id: 'reader', evaluate: input => input.sin },
  ] });
  close(result.panels[0].value, result.panels[1].value);
});

test('phase uses radians, wraps negative values, and keeps large finite clocks finite', () => {
  const panels = [{ id: 'a', evaluate: input => input.theta }];
  close(sampleParameterGrid(0, { period: 4, phase: -Math.PI / 2, panels }).input.theta, Math.PI * 1.5);
  assert.ok(sampleParameterGrid(0, { period: 4, phase: -Number.EPSILON, panels }).input.theta < Math.PI * 2);
  const { theta } = sampleParameterGrid(Number.MAX_VALUE, { period: 0.1, phase: Number.MAX_VALUE, panels }).input;
  assert.ok(Number.isFinite(theta) && theta >= 0 && theta < Math.PI * 2);
});

test('invalid panel contracts are rejected before any evaluator runs', () => {
  let calls = 0;
  const panel = { id: 'same', evaluate() { calls++; } };
  assert.throws(() => sampleParameterGrid(0, { period: 4, panels: [panel, panel] }), /Duplicate/);
  assert.equal(calls, 0);
  assert.throws(() => sampleParameterGrid(0, { panels: [panel] }), /period/);
  assert.throws(() => sampleParameterGrid(0, { period: 0, panels: [panel] }), /positive/);
  assert.throws(() => sampleParameterGrid(-1, { period: 4, panels: [panel] }), /nonnegative/);
  assert.throws(() => sampleParameterGrid(0, { period: 4, panels: [] }), /nonempty/);
});

test('focus opacity preserves a complete reading hold and fades only outside it', () => {
  const options = { start: 2, end: 4, fadeSeconds: 0.5, dimTo: 0.2 };
  close(focusOpacity(1, options), 0.2);
  close(focusOpacity(1.75, options), 0.6);
  close(focusOpacity(2, options), 1);
  close(focusOpacity(4, options), 1);
  close(focusOpacity(4.25, options), 0.6);
  close(focusOpacity(4.5, options), 0.2);
  close(focusOpacity(0, { ...options, start: 0 }), 1);
  assert.throws(() => focusOpacity(0, { ...options, end: 1 }), /greater/);
  assert.throws(() => focusOpacity(0, { ...options, dimTo: 2 }), /within/);
});

test('dimmed panels keep advancing through the same periodic model', () => {
  const seen = [];
  const options = { period: 4, panels: [{ id: 'dimmed', evaluate(input) { seen.push(input.theta); return input.sin; } }] };
  for (const seconds of [0, 0.5, 1]) {
    const state = sampleParameterGrid(seconds, options);
    assert.equal(focusOpacity(seconds, { start: 3, end: 4 }), 0.25);
    close(state.panels[0].value, Math.sin(state.input.theta));
  }
  assert.equal(new Set(seen).size, 3);
});
