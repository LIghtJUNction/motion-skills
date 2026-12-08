import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildBundle, checkReview, DIMENSIONS, evaluateDecision, pendingDecision, prepareReview } from '../skills/create-motion-skill/scripts/review.mjs';

const cli = fileURLToPath(new URL('./skill-review.mjs', import.meta.url));

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'motion-skill-review-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const packageDir = join(dir, 'candidate-mechanism');
  const prototypeDir = join(dir, 'prototype');
  await mkdir(prototypeDir);
  await writeFile(join(prototypeDir, 'helper.mjs'), 'export const signal = "finite state";\n');
  const content = {
    'SKILL.md': '---\nname: candidate-mechanism\ndescription: A temporary test package for the review gate.\n---\n# Candidate\n',
    'agents/openai.yaml': 'interface:\n  display_name: "Temporary test package"\n',
    'references/mechanism.md': '# Mechanism\nInspect the neutral relationship.\n',
    'assets/templates/reference.svg': '<svg xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="8"/></svg>\n',
  };
  for (const [path, data] of Object.entries(content)) {
    await mkdir(join(packageDir, path, '..'), { recursive: true });
    await writeFile(join(packageDir, path), data);
  }
  const checks = [];
  for (const id of ['a', 'b']) {
    const source = `import { signal } from './helper.mjs';\nconsole.log(${JSON.stringify(`Prototype ${id}: `)} + signal);\n`;
    await writeFile(join(prototypeDir, `demo-${id}.mjs`), source);
    const result = spawnSync(process.execPath, [join(prototypeDir, `demo-${id}.mjs`)], { encoding: 'utf8' });
    checks.push({ command: `node prototype/demo-${id}.mjs`, exitCode: result.status, summary: result.stdout.trim() });
    await writeFile(join(prototypeDir, `preview-${id}.svg`), `<svg xmlns="http://www.w3.org/2000/svg"><rect width="${id === 'a' ? 24 : 40}" height="20"/></svg>\n`);
  }
  await writeFile(join(dir, 'catalog.json'), JSON.stringify({ skills: [{ id: 'existing-mechanism' }] }));
  await writeFile(join(dir, 'validation.json'), JSON.stringify({ checks }));
  await writeFile(join(dir, 'integration.patch'), 'diff --git a/catalog.json b/catalog.json\n--- a/catalog.json\n+++ b/catalog.json\n@@ -1 +1 @@\n-old\n+reviewed integration\n');
  const proposal = {
    schemaVersion: 1, skillName: 'candidate-mechanism', goal: 'Explain a constrained relationship clearly.',
    target: { repository: 'example/motion-skills', branch: 'main' }, skillDirectory: 'candidate-mechanism',
    existingCapabilities: [{ skillId: 'existing-mechanism', overlap: 'Shows one relationship.', gap: 'Does not communicate the constraint.' }],
    concepts: [
      { id: 'constraint', mechanism: 'Move until a boundary binds.', narrative: 'Discover the limiting condition.', spatialLogic: 'A shared field with a constrained region.', cameraLogic: 'Keep the full constraint visible.', rhythm: 'Motion, contact, then a long hold.', existingDifference: 'The limiting condition becomes explicit.' },
      { id: 'exchange', mechanism: 'Exchange conserved units between regions.', narrative: 'Reconcile two changing balances.', spatialLogic: 'Two linked reservoirs.', cameraLogic: 'Alternate between total and transfer.', rhythm: 'Paired changes followed by reconciliation.', existingDifference: 'One invariant connects both sides.' },
      { id: 'dependency', mechanism: 'Release each dependent stage after its prerequisite.', narrative: 'Find why an expected result is delayed.', spatialLogic: 'A branching dependency graph.', cameraLogic: 'Follow the blocking path.', rhythm: 'Staggered starts and visible waiting.', existingDifference: 'Timing exposes the prerequisite relation.' },
    ],
    chosenConcept: 'constraint', selectionReason: 'The visible boundary answers the brief with few moving parts.',
    contract: { triggers: ['Explain a binding constraint'], inputs: ['Constraint data'], outputs: ['A readable motion study'], goodFits: ['Capacity limits', 'Physical bounds'], counterexamples: ['An identity-only logo', 'A measured comparison without constraint data'] },
    demonstrations: [
      { subject: 'A capacity limit', sourceDirectory: 'prototype', source: 'prototype/demo-a.mjs', preview: 'prototype/preview-a.svg', explanation: 'A local state reaches a bound.' },
      { subject: 'A physical boundary', sourceDirectory: 'prototype', source: 'prototype/demo-b.mjs', preview: 'prototype/preview-b.svg', explanation: 'A different geometry expresses the same rule.' },
    ],
    evidence: { catalog: 'catalog.json', validation: 'validation.json', integration: 'integration.patch' },
  };
  const proposalPath = join(dir, 'proposal.json');
  await writeFile(proposalPath, JSON.stringify(proposal, null, 2));
  return { dir, packageDir, prototypeDir, proposal, proposalPath };
}

// Synthetic records exercise validation only. They do not represent a real
// person's approval, and are created solely in temporary test directories.
function syntheticCompleteRecord(bundle) {
  const record = pendingDecision(bundle);
  record.decision = 'approved';
  record.assessmentMode = 'scored';
  record.reviewer = { kind: 'human', name: 'Synthetic test reviewer' };
  record.reviewedAt = '2026-12-08T01:00:00Z';
  record.evidence = { sourceType: 'review-system', reference: 'synthetic-test/quality/1', quote: 'Synthetic fixture only: accept this exact package for the four recorded criteria.' };
  for (const key of DIMENSIONS) record.scores[key] = { score: 3, reason: `Synthetic test evidence for ${key}: inspect both supplied demonstrations.` };
  record.authorization.commit = true;
  record.authorization.push = true;
  record.authorization.evidence = { sourceType: 'conversation', reference: 'synthetic-test/publication/1', quote: 'Synthetic fixture only: authorize commit and push of this exact package to the declared target.' };
  return record;
}

test('preparation produces a pending pack and preserves an existing decision', async t => {
  const f = await fixture(t), output = join(f.dir, 'review');
  const result = await prepareReview(f.proposalPath, output);
  assert.equal(result.status, 'pending');
  assert.equal(result.automaticGit, false);
  const decision = JSON.parse(await readFile(join(output, 'decision.json'), 'utf8'));
  assert.equal(decision.decision, 'pending');
  assert.equal(decision.reviewer.kind, null);
  assert.equal(decision.authorization.push, false);
  assert(DIMENSIONS.every(key => decision.scores[key].score === null));
  assert.match(await readFile(join(output, 'REVIEW.md'), 'utf8'), /pending human review/);
  await assert.rejects(prepareReview(f.proposalPath, output), /EEXIST/);
  assert.equal(JSON.parse(await readFile(join(output, 'decision.json'), 'utf8')).decision, 'pending');
});

test('a complete synthetic record still requires verification of its original human source', async t => {
  const f = await fixture(t), bundle = await buildBundle(f.proposalPath);
  const result = evaluateDecision(bundle, syntheticCompleteRecord(bundle));
  assert.equal(result.status, 'record-complete');
  assert.equal(result.humanSourceVerificationRequired, true);
  assert.equal(result.automaticGit, false);
  assert.deepEqual(result.reasons, []);
});

test('a short exact human statement is valid without expanding the quote', async t => {
  const f = await fixture(t), bundle = await buildBundle(f.proposalPath);
  const record = syntheticCompleteRecord(bundle);
  record.evidence.quote = '这版通过，提交推送';
  record.authorization.evidence.quote = '这版通过，提交推送';
  assert.equal(evaluateDecision(bundle, record).status, 'record-complete');
});

test('explicit human acceptance of the displayed rubric keeps all numeric scores unfilled', async t => {
  const f = await fixture(t), bundle = await buildBundle(f.proposalPath);
  const record = syntheticCompleteRecord(bundle);
  record.assessmentMode = 'rubric';
  record.rubricAccepted = true;
  record.scores = pendingDecision(bundle).scores;
  record.evidence.quote = '这版通过，提交推送';
  assert.equal(evaluateDecision(bundle, record).status, 'record-complete');
  record.scores.originality.score = 4;
  assert.equal(evaluateDecision(bundle, record).status, 'blocked');
  record.scores = pendingDecision(bundle).scores;
  record.rubricAccepted = false;
  assert.equal(evaluateDecision(bundle, record).status, 'blocked');
});

test('pending approval is blocked at the CLI with a distinct exit status', async t => {
  const f = await fixture(t), output = join(f.dir, 'review');
  await prepareReview(f.proposalPath, output);
  const result = spawnSync(process.execPath, [cli, 'check', '--proposal', f.proposalPath, '--review', join(output, 'decision.json')], { encoding: 'utf8' });
  assert.equal(result.status, 2, result.stderr);
  assert.equal(JSON.parse(result.stdout).status, 'pending');
});

test('AI review, missing provenance, low scores and incomplete publication scope all block', async t => {
  const f = await fixture(t), bundle = await buildBundle(f.proposalPath);
  const mutations = [
    [r => { r.reviewer.kind = 'model'; }, /human reviewer/],
    [r => { r.evidence.quote = null; }, /exact human statement/],
    [r => { r.evidence.reference = ''; }, /reference is required/],
    [r => { r.scores.originality.score = 2; }, /originality/],
    [r => { r.scores.technicalCorrectness.reason = null; }, /evidence-based explanation/],
    [r => { r.authorization.push = false; }, /both commit and push/],
    [r => { r.authorization.branch = 'other'; }, /repository and branch/],
    [r => { r.authorization.evidence.sourceType = 'automated-test'; }, /actual human conversation/],
    [r => { r.unresolvedIssues.push('Unreadable transition'); }, /outstanding issue/],
  ];
  for (const [mutate, reason] of mutations) {
    const record = syntheticCompleteRecord(bundle); mutate(record);
    const result = evaluateDecision(bundle, record);
    assert.equal(result.status, 'blocked');
    assert.match(result.reasons.join('\n'), reason);
  }
});

test('revised and rejected decisions remain unresolved even with sufficient numerical scores', async t => {
  const f = await fixture(t), bundle = await buildBundle(f.proposalPath);
  for (const decision of ['revise', 'rejected']) {
    const record = syntheticCompleteRecord(bundle); record.decision = decision;
    assert.equal(evaluateDecision(bundle, record).status, decision);
  }
});

test('changes to package, prototype dependency, preview, validation, integration or proposal invalidate the record', async t => {
  const f = await fixture(t), bundle = await buildBundle(f.proposalPath), record = syntheticCompleteRecord(bundle);
  const paths = [join(f.packageDir, 'references/mechanism.md'), join(f.prototypeDir, 'helper.mjs'), join(f.prototypeDir, 'preview-a.svg'), join(f.dir, 'validation.json'), join(f.dir, 'integration.patch'), f.proposalPath];
  for (const path of paths) {
    const original = await readFile(path, 'utf8');
    await writeFile(path, original + '\n');
    const current = await buildBundle(f.proposalPath);
    assert.notEqual(current.bundleDigest, bundle.bundleDigest);
    assert.equal(evaluateDecision(current, record).status, 'blocked');
    await writeFile(path, original);
  }
  await writeFile(join(f.packageDir, 'new-helper.mjs'), 'export const revised = true;\n');
  assert.equal(evaluateDecision(await buildBundle(f.proposalPath), record).status, 'blocked');
});

test('unchanged package relocation preserves content identity', async t => {
  const f = await fixture(t), before = await buildBundle(f.proposalPath);
  const destination = join(f.dir, 'accepted', 'candidate-mechanism');
  await cp(f.packageDir, destination, { recursive: true });
  const after = await buildBundle(f.proposalPath, { packageDir: destination });
  assert.equal(after.bundleDigest, before.bundleDigest);
});

test('duplicate mechanisms, repeated preview bytes and failed validation are rejected', async t => {
  const f = await fixture(t);
  const duplicate = structuredClone(f.proposal);
  duplicate.concepts[1].mechanism = duplicate.concepts[0].mechanism;
  await writeFile(f.proposalPath, JSON.stringify(duplicate));
  await assert.rejects(buildBundle(f.proposalPath), /cosmetic changes do not qualify/);
  await writeFile(f.proposalPath, JSON.stringify(f.proposal));
  const second = await readFile(join(f.prototypeDir, 'preview-b.svg'));
  await cp(join(f.prototypeDir, 'preview-a.svg'), join(f.prototypeDir, 'preview-b.svg'));
  await assert.rejects(buildBundle(f.proposalPath), /identical preview bytes/);
  await writeFile(join(f.prototypeDir, 'preview-b.svg'), second);
  await writeFile(join(f.dir, 'validation.json'), JSON.stringify({ checks: [{ command: 'node broken.mjs', exitCode: 1, summary: 'Failed to render.' }] }));
  await assert.rejects(buildBundle(f.proposalPath), /exitCode 0/);
});

test('output inside the reviewed package is rejected to prevent a self-changing digest', async t => {
  const f = await fixture(t);
  await assert.rejects(prepareReview(f.proposalPath, join(f.packageDir, 'review')), /outside the candidate package/);
  await assert.rejects(prepareReview(f.proposalPath, join(f.prototypeDir, 'review')), /outside every demonstration/);
});

test('installed helper runs from its own package without a repository root', async t => {
  const f = await fixture(t);
  const installed = join(f.dir, 'installed-package', 'scripts', 'review.mjs');
  await mkdir(join(installed, '..'), { recursive: true });
  await cp(resolve(fileURLToPath(new URL('../skills/create-motion-skill/scripts/review.mjs', import.meta.url))), installed);
  const output = join(f.dir, 'installed-review');
  const result = spawnSync(process.execPath, [installed, 'prepare', '--proposal', f.proposalPath, '--output', output], { encoding: 'utf8', cwd: tmpdir() });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).status, 'pending');
  const pending = await checkReview(f.proposalPath, join(output, 'decision.json'));
  assert.equal(pending.status, 'pending');
});
