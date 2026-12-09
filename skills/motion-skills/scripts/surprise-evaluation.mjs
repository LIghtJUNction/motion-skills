#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// This is a fixed-study decision aid, not an aesthetic or population-wide score.
// Wilson/Newcombe: https://pubmed.ncbi.nlm.nih.gov/9595617/
const Z95 = 1.959963984540054;
export const MINIMUM_CONFIRMATORY_PER_ARM = 20; // Engineering guard, not a power guarantee.
const sources = ['human', 'synthetic'];
const designs = ['randomized-first-exposure', 'observational-first-exposure'];
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const identifier = value => text(value) && value === value.trim();
const integer = value => Number.isSafeInteger(value) && value >= 0;
const rating = value => Number.isInteger(value) && value >= 1 && value <= 5;
const clamp = (value, lower, upper) => Math.max(lower, Math.min(upper, value));

export function wilson(successes, total) {
  assert(integer(total) && total > 0 && integer(successes) && successes <= total,
    'Wilson inputs must be integer successes and a positive total.');
  const p = successes / total, z2 = Z95 ** 2, denominator = 1 + z2 / total;
  const center = (p + z2 / (2 * total)) / denominator;
  const half = Z95 * Math.sqrt(p * (1 - p) / total + z2 / (4 * total ** 2)) / denominator;
  return [clamp(center - half, 0, 1), clamp(center + half, 0, 1)];
}

export function newcombe(candidateSuccesses, candidateTotal, baselineSuccesses, baselineTotal) {
  const c = candidateSuccesses / candidateTotal, b = baselineSuccesses / baselineTotal;
  const [cl, cu] = wilson(candidateSuccesses, candidateTotal);
  const [bl, bu] = wilson(baselineSuccesses, baselineTotal);
  return [clamp(c - b - Math.hypot(c - cl, bu - b), -1, 1),
    clamp(c - b + Math.hypot(cu - c, b - bl), -1, 1)];
}

function validate(input) {
  assert(object(input) && input.schemaVersion === 1, 'schemaVersion must be 1.');
  const { study, variants, responses } = input;
  assert(object(study), 'study must be an object.');
  for (const key of ['id', 'audience', 'question']) assert(text(study[key]), `study.${key} is required.`);
  assert(designs.includes(study.design), `study.design must be one of ${designs.join(', ')}.`);
  assert(sources.includes(study.provenance), 'study.provenance must be human or synthetic.');
  assert(typeof study.preregistered === 'boolean', 'study.preregistered must be a boolean.');
  assert(integer(study.plannedPerArm) && study.plannedPerArm > 0, 'study.plannedPerArm must be a positive integer.');
  assert(Number.isFinite(study.minimumLift) && study.minimumLift >= 0 && study.minimumLift <= 1,
    'study.minimumLift must be between 0 and 1.');
  assert(object(study.endpoint) && study.endpoint.name === 'meaningful-surprise',
    'study.endpoint.name must be meaningful-surprise.');
  for (const key of ['surpriseAtLeast', 'valueAtLeast']) {
    assert(rating(study.endpoint[key]), `study.endpoint.${key} must be an integer from 1 to 5.`);
  }
  assert(object(variants), 'variants must contain baseline and candidate.');
  for (const role of ['baseline', 'candidate']) {
    assert(object(variants[role]) && identifier(variants[role].id) && text(variants[role].version),
      `variants.${role} needs an id without surrounding whitespace and an exact video version.`);
  }
  assert(variants.baseline.id !== variants.candidate.id, 'Variant IDs must be distinct.');
  assert(Array.isArray(responses), 'responses must contain ALL assigned viewers, including missing outcomes.');
  const viewers = new Set();
  const versions = new Map(['baseline', 'candidate'].map(role => [variants[role].id, variants[role].version]));
  for (const [index, row] of responses.entries()) {
    const at = `responses[${index}]`;
    assert(object(row) && identifier(row.viewerId), `${at}.viewerId must be nonempty without surrounding whitespace.`);
    assert(!viewers.has(row.viewerId), `${at}: duplicate viewerId; each viewer sees one version only.`);
    viewers.add(row.viewerId);
    assert(identifier(row.variantId) && versions.has(row.variantId), `${at}: unknown variantId or surrounding whitespace.`);
    assert(row.version === versions.get(row.variantId), `${at}: video version mismatch.`);
    assert(row.source === study.provenance, `${at}: source must match study.provenance; never mix human and synthetic rows.`);
    assert(typeof row.firstExposure === 'boolean', `${at}.firstExposure must be boolean.`);
    for (const key of ['surprise', 'value']) {
      assert(row[key] === null || rating(row[key]), `${at}.${key} must be 1–5 or null for missing.`);
    }
    assert([null, 'correct', 'incorrect'].includes(row.comprehension),
      `${at}.comprehension must be correct, incorrect or null for unscored/missing.`);
  }
  if (input.predictionPanel !== undefined) validatePrediction(input.predictionPanel);
}

function validatePrediction(panel) {
  assert(object(panel), 'predictionPanel must be an object.');
  assert(sources.includes(panel.source), 'predictionPanel.source must be human or synthetic.');
  assert(panel.independent === true, 'Use a separate independent prediction panel to avoid priming the viewing study.');
  assert(text(panel.context), 'predictionPanel.context is required.');
  assert(object(panel.categories), 'predictionPanel.categories must map predeclared category names to counts.');
  const entries = Object.entries(panel.categories);
  assert(entries.length >= 2 && entries.every(([category, count]) => text(category) && integer(count)),
    'Use at least two predeclared categories with nonnegative integer counts.');
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  assert(Number.isSafeInteger(total) && total > 0, 'predictionPanel needs at least one prediction and a safe integer total.');
  assert(text(panel.observedCategory) && Object.hasOwn(panel.categories, panel.observedCategory),
    'predictionPanel.observedCategory must be one of the predeclared categories.');
}

function predictionReport(panel) {
  if (panel === undefined) return null;
  const total = Object.values(panel.categories).reduce((sum, count) => sum + count, 0);
  const categories = Object.keys(panel.categories).length, count = panel.categories[panel.observedCategory];
  const alpha = 0.5, probability = (count + alpha) / (total + categories * alpha);
  return {
    source: panel.source, independent: panel.independent, context: panel.context,
    total, categories, observedCategory: panel.observedCategory, observedCount: count,
    alpha, estimatedProbability: probability, surprisalBits: -Math.log2(probability),
    scope: 'Smoothed categorical prediction rarity for this context; no human feeling, quality or Bayesian belief update is inferred.',
    provenanceVerified: false,
  };
}

function armReport(rows, variant, endpoint) {
  const total = rows.length;
  const histogram = key => [1, 2, 3, 4, 5].map(score => rows.filter(row => row[key] === score).length);
  const complete = row => row.surprise !== null && row.value !== null && row.comprehension !== null;
  const success = row => row.surprise >= endpoint.surpriseAtLeast && row.value >= endpoint.valueAtLeast
    && row.comprehension === 'correct';
  const failed = row => (row.surprise !== null && row.surprise < endpoint.surpriseAtLeast)
    || (row.value !== null && row.value < endpoint.valueAtLeast) || row.comprehension === 'incorrect';
  const successes = rows.filter(success).length, failures = rows.filter(failed).length;
  const unknown = total - successes - failures, missingRows = rows.filter(row => !complete(row)).length;
  const bounds = (yes, missing) => total ? [yes / total, (yes + missing) / total] : null;
  const marginal = (key, passes) => {
    const yes = rows.filter(row => row[key] !== null && passes(row[key])).length;
    const missing = rows.filter(row => row[key] === null).length;
    return { met: yes, missing, assignedDenominator: total, rateBounds: bounds(yes, missing),
      wilson95: total && !missing ? wilson(yes, total) : null };
  };
  return {
    id: variant.id, version: variant.version, assigned: total, completed: total - missingRows,
    missingRows, repeatedExposure: rows.filter(row => !row.firstExposure).length,
    meaningfulSurprise: { successes, failures, unknown, assignedDenominator: total,
      rateBounds: bounds(successes, unknown), wilson95: total && !missingRows ? wilson(successes, total) : null },
    surprise: { ...marginal('surprise', score => score >= endpoint.surpriseAtLeast), histogram: histogram('surprise') },
    value: { ...marginal('value', score => score >= endpoint.valueAtLeast), histogram: histogram('value') },
    comprehension: marginal('comprehension', answer => answer === 'correct'),
  };
}

export function evaluate(input) {
  validate(input);
  const { study, variants, responses } = input;
  const arms = Object.fromEntries(['baseline', 'candidate'].map(role => [role,
    armReport(responses.filter(row => row.variantId === variants[role].id), variants[role], study.endpoint)]));
  const { baseline: b, candidate: c } = arms;
  const reasons = [];
  if (study.provenance !== 'human') reasons.push('Synthetic fixtures are diagnostics; human audience evidence is absent.');
  if (study.design !== 'randomized-first-exposure') reasons.push('Assignment is observational; causal comparison remains descriptive.');
  if (!study.preregistered) reasons.push('The endpoint, versions, sample size and margin were not declared preregistered.');
  if (study.plannedPerArm < MINIMUM_CONFIRMATORY_PER_ARM) {
    reasons.push(`The planned sample is below the ${MINIMUM_CONFIRMATORY_PER_ARM}-per-arm engineering guard; no power guarantee is implied by this guard.`);
  }
  if ([b, c].some(arm => arm.assigned !== study.plannedPerArm)) {
    reasons.push('Assigned counts must equal the fixed planned sample in each arm; under-enrolment and overrun remain descriptive.');
  }
  if ([b, c].some(arm => arm.missingRows)) reasons.push('Missing outcomes remain in assigned denominators; interval-based support is withheld.');
  if ([b, c].some(arm => arm.repeatedExposure)) reasons.push('A viewer has already seen the premise or reveal; first-exposure inference is withheld.');
  const both = b.assigned > 0 && c.assigned > 0;
  const complete = both && !b.missingRows && !c.missingRows;
  const ci95 = complete ? newcombe(c.meaningfulSurprise.successes, c.assigned,
    b.meaningfulSurprise.successes, b.assigned) : null;
  const bounds = both ? [c.meaningfulSurprise.rateBounds[0] - b.meaningfulSurprise.rateBounds[1],
    c.meaningfulSurprise.rateBounds[1] - b.meaningfulSurprise.rateBounds[0]] : null;
  const eligible = reasons.length === 0;
  const supported = eligible && ci95[0] > study.minimumLift;
  const status = responses.length === 0 ? 'plan' : !eligible ? 'pilot' : supported ? 'candidate-supported' : 'inconclusive';
  return {
    schemaVersion: 1, studyId: study.id, status,
    endpoint: { ...study.endpoint, comprehension: 'correct',
      scope: 'A predeclared operational endpoint for this study; not a universal measure of beauty or surprise.' },
    declaredProtocol: { audience: study.audience, question: study.question, design: study.design,
      provenance: study.provenance, preregistered: study.preregistered,
      plannedPerArm: study.plannedPerArm, minimumLift: study.minimumLift, stoppingRule: 'fixed-sample',
      independentAudit: 'Not performed; provenance, randomization, exposure, registration and completeness are self-declared.' },
    arms,
    comparison: { direction: 'candidate-minus-baseline', estimatedLift: complete ? bounds[0] : null,
      missingDataBounds: bounds, newcombe95: ci95,
      interpretation: eligible ? 'Fixed-sample comparison under the declared protocol.' : 'Descriptive only; no confirmatory support.',
      exceedsMinimumLift: supported },
    prediction: predictionReport(input.predictionPanel), reasons,
    limitations: [
      'All assigned viewers must be recorded. The tool cannot discover omitted rows or detect a changed stopping rule.',
      'The 20-viewer floor is an engineering guard; plan sample size for the desired effect and uncertainty before recruitment.',
      'Intervals are approximate 95% Wilson/Newcombe intervals. One viewer contributes one independent observation.',
      'Do not pool repeated viewers, multiple videos or many selected comparisons into this two-arm analysis.',
      'Results concern these video versions and recruited audience. Creative acceptance, understanding and aesthetic judgment still need review.',
    ],
  };
}

export function template() {
  return {
    schemaVersion: 1,
    study: { id: 'replace-with-study-id', audience: 'Describe the intended first-time audience',
      question: 'Does the candidate increase meaningful surprise for this audience?',
      design: 'randomized-first-exposure', provenance: 'human', preregistered: false,
      plannedPerArm: 50, minimumLift: 0.1,
      endpoint: { name: 'meaningful-surprise', surpriseAtLeast: 4, valueAtLeast: 4 } },
    variants: { baseline: { id: 'baseline', version: 'replace-with-exact-baseline-version' },
      candidate: { id: 'candidate', version: 'replace-with-exact-candidate-version' } },
    responses: [],
  };
}

async function main(args) {
  if (args.length === 1 && args[0] === '--template') return template();
  assert(args.length === 1 && !args[0].startsWith('--'),
    'Usage: node surprise-evaluation.mjs --template | node surprise-evaluation.mjs /absolute/study.json');
  return evaluate(JSON.parse(await readFile(args[0], 'utf8')));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(report => process.stdout.write(`${JSON.stringify(report, null, 2)}\n`))
    .catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
}
