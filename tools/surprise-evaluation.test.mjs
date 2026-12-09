import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { evaluate, template, wilson, newcombe } from '../skills/motion-skills/scripts/surprise-evaluation.mjs';

// All observations in this file are fictional fixtures. They are never audience evidence.
function fixture({ count = 50, baselineSuccesses = 10, candidateSuccesses = 40 } = {}) {
  const input = template();
  input.study.id = 'synthetic-regression';
  input.study.provenance = 'synthetic';
  input.study.preregistered = true;
  input.study.plannedPerArm = count;
  input.variants.baseline.version = 'fixture-baseline-v1';
  input.variants.candidate.version = 'fixture-candidate-v1';
  for (const [role, successes] of [['baseline', baselineSuccesses], ['candidate', candidateSuccesses]]) {
    for (let i = 0; i < count; i++) {
      input.responses.push({ viewerId: `fictional-${role}-${i}`, variantId: role,
        version: input.variants[role].version, source: 'synthetic', firstExposure: true,
        surprise: i < successes ? 5 : 2, value: 4, comprehension: 'correct' });
    }
  }
  return input;
}
const near = (actual, expected, tolerance = 0.000051) => assert.ok(Math.abs(actual - expected) < tolerance,
  `${actual} should be within ${tolerance} of ${expected}`);

test('Newcombe 1998 Table II independent numerical reference cases', () => {
  // Source: https://pubmed.ncbi.nlm.nih.gov/9595617/ ; method 10, no continuity correction.
  for (const [a, m, b, n, expected] of [
    [56, 70, 48, 80, [0.0524, 0.3339]],
    [9, 10, 3, 10, [0.1705, 0.8090]],
    [0, 10, 0, 20, [-0.1611, 0.2775]],
    [10, 10, 0, 20, [0.6791, 1]],
  ]) {
    const result = newcombe(a, m, b, n);
    result.forEach((bound, i) => near(bound, expected[i]));
  }
});

test('Wilson handles all and none without zero-width certainty', () => {
  const none = wilson(0, 10), all = wilson(10, 10);
  near(none[0], 0); near(none[1], 0.2775);
  near(all[0], 0.7225); near(all[1], 1);
  assert.throws(() => wilson(0, 0), /positive total/);
  assert.throws(() => wilson(11, 10), /positive total/);
});

test('an empty template remains a plan and contains no fabricated viewers', () => {
  const input = template(), report = evaluate(input);
  assert.equal(input.study.preregistered, false);
  assert.deepEqual(input.responses, []);
  assert.equal(report.status, 'plan');
  assert.equal(report.comparison.newcombe95, null);
  assert.equal(report.arms.baseline.meaningfulSurprise.rateBounds, null);
});

test('a large synthetic lift is reported descriptively and never accepted', () => {
  const result = evaluate(fixture());
  assert.equal(result.status, 'pilot');
  assert.ok(result.comparison.newcombe95[0] > 0.1);
  assert.equal(result.comparison.exceedsMinimumLift, false);
  near(result.comparison.estimatedLift, 0.6, 1e-12);
  assert.ok(result.reasons.some(reason => /Synthetic/.test(reason)));
});

test('fictional input declaring human provenance exercises support and inconclusive decisions only', () => {
  // Simulate declarations to test parser/decision branches; these are NOT audience evidence.
  // The ordinary synthetic-provenance fixture above must still never receive support.
  const input = fixture();
  input.study.provenance = 'human';
  for (const row of input.responses) row.source = 'human';
  const supported = evaluate(input);
  assert.equal(supported.status, 'candidate-supported');
  assert.equal(supported.comparison.exceedsMinimumLift, true);
  assert.deepEqual(supported.reasons, []);
  const lower = supported.comparison.newcombe95[0];
  assert.ok(lower > input.study.minimumLift);

  // Equality does not clear a strictly-greater-than decision threshold.
  input.study.minimumLift = lower;
  const equal = evaluate(input);
  assert.equal(equal.status, 'inconclusive');
  assert.equal(equal.comparison.exceedsMinimumLift, false);

  input.study.minimumLift = lower + 0.01;
  assert.equal(evaluate(input).status, 'inconclusive');
  input.study.minimumLift = lower - 1e-12;
  assert.equal(evaluate(input).status, 'candidate-supported');
});

test('all tied successes or failures preserve uncertainty and component counts', () => {
  for (const successes of [0, 50]) {
    const result = evaluate(fixture({ baselineSuccesses: successes, candidateSuccesses: successes }));
    near(result.comparison.estimatedLift, 0);
    assert.ok(result.comparison.newcombe95[0] < 0 && result.comparison.newcombe95[1] > 0);
    assert.equal(result.arms.candidate.comprehension.met, 50);
    assert.equal(result.arms.candidate.meaningfulSurprise.successes, successes);
  }
});

test('missing rows stay in denominators and joint outcomes use three states', () => {
  const input = fixture({ count: 3, baselineSuccesses: 3, candidateSuccesses: 3 });
  const rows = input.responses.filter(row => row.variantId === 'candidate');
  rows[0].surprise = null; // All other criteria pass: joint outcome remains unknown.
  rows[1].surprise = 2; rows[1].value = null; // A known failed criterion establishes failure.
  const result = evaluate(input), arm = result.arms.candidate;
  assert.equal(arm.assigned, 3);
  assert.equal(arm.completed, 1);
  assert.deepEqual(arm.meaningfulSurprise, { successes: 1, failures: 1, unknown: 1,
    assignedDenominator: 3, rateBounds: [1 / 3, 2 / 3], wilson95: null });
  assert.equal(result.comparison.newcombe95, null);
  assert.equal(result.comparison.estimatedLift, null);
  assert.deepEqual(result.comparison.missingDataBounds, [1 / 3 - 1, 2 / 3 - 1]);
  assert.equal(arm.surprise.wilson95, null);
  assert.ok(arm.comprehension.wilson95);
});

test('all missing outcomes yield full possible-rate bounds and no interval', () => {
  const input = fixture({ count: 1 });
  for (const row of input.responses) Object.assign(row, { surprise: null, value: null, comprehension: null });
  const result = evaluate(input);
  assert.deepEqual(result.arms.candidate.meaningfulSurprise.rateBounds, [0, 1]);
  assert.deepEqual(result.comparison.missingDataBounds, [-1, 1]);
  assert.equal(result.comparison.newcombe95, null);
});

test('small, unfinished, overrun, nonrandom, unregistered and exposed studies remain pilots', () => {
  const variants = [
    input => { input.study.plannedPerArm = 10; input.responses = input.responses.filter(row => Number(row.viewerId.split('-').at(-1)) < 10); },
    input => { input.responses.pop(); },
    input => { input.study.plannedPerArm = 49; },
    input => { input.study.design = 'observational-first-exposure'; },
    input => { input.study.preregistered = false; },
    input => { input.responses[0].firstExposure = false; },
  ];
  const markers = [/engineering guard/, /Assigned counts/, /Assigned counts/, /observational/, /not declared preregistered/, /already seen/];
  variants.forEach((mutate, index) => {
    const input = fixture(); mutate(input);
    const result = evaluate(input);
    assert.equal(result.status, 'pilot');
    assert.ok(result.reasons.some(reason => markers[index].test(reason)));
    assert.equal(result.comparison.exceedsMinimumLift, false);
  });
});

test('duplicate viewers, wrong versions, mixed provenance and malformed outcomes reject', () => {
  for (const [mutate, message] of [
    [input => { input.responses[50].viewerId = input.responses[0].viewerId; }, /duplicate viewerId/],
    [input => { input.responses[50].viewerId = ` ${input.responses[0].viewerId} `; }, /surrounding whitespace/],
    [input => { input.responses[0].variantId = ' baseline'; }, /surrounding whitespace/],
    [input => { input.variants.baseline.id = 'baseline '; }, /surrounding whitespace/],
    [input => { input.responses[0].version = 'another-cut'; }, /version mismatch/],
    [input => { input.responses[0].source = 'human'; }, /never mix/],
    [input => { input.responses[0].surprise = 6; }, /1–5/],
    [input => { delete input.responses[0].value; }, /null for missing/],
    [input => { input.responses[0].comprehension = true; }, /comprehension/],
    [input => { input.responses[0].variantId = 'unregistered-cut'; }, /unknown variantId/],
  ]) {
    const input = fixture(); mutate(input); assert.throws(() => evaluate(input), message);
  }
});

test('zero-hit predictions use finite Dirichlet smoothing and remain a separate diagnostic', () => {
  const input = fixture();
  input.predictionPanel = { source: 'synthetic', independent: true, context: 'Fictional prefix-only test',
    categories: { expected: 10, reveal: 0 }, observedCategory: 'reveal' };
  const result = evaluate(input), p = result.prediction;
  near(p.estimatedProbability, 0.5 / 11, 1e-12);
  near(p.surprisalBits, -Math.log2(0.5 / 11), 1e-12);
  assert.equal(p.provenanceVerified, false);
  assert.equal(result.status, 'pilot');
  for (const mutate of [
    panel => { panel.categories.reveal = -1; },
    panel => { panel.categories.expected = 0; },
    panel => { panel.observedCategory = 'post-hoc-category'; },
    panel => { panel.independent = false; },
    panel => { panel.categories.expected = 1.5; },
  ]) {
    const changed = structuredClone(input); mutate(changed.predictionPanel);
    assert.throws(() => evaluate(changed));
  }
});

test('CLI template produces valid JSON and errors use a nonzero exit', () => {
  const script = fileURLToPath(new URL('../skills/motion-skills/scripts/surprise-evaluation.mjs', import.meta.url));
  const good = spawnSync(process.execPath, [script, '--template'], { encoding: 'utf8' });
  assert.equal(good.status, 0);
  assert.equal(evaluate(JSON.parse(good.stdout)).status, 'plan');
  const bad = spawnSync(process.execPath, [script, '--unknown'], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Usage/);
});
