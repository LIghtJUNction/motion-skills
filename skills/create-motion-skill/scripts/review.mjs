#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIMENSIONS = ['originality', 'clarity', 'reusability', 'technicalCorrectness'];
const here = fileURLToPath(import.meta.url);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = value => typeof value === 'string' && value.trim().length > 0;
const normalized = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const within = (base, path) => {
  const rel = relative(base, path);
  return rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`));
};

function strings(value, field, minimum = 1) {
  assert(Array.isArray(value) && value.length >= minimum && value.every(text), `${field} needs at least ${minimum} nonempty entries.`);
  assert(new Set(value.map(normalized)).size === value.length, `${field} contains duplicate entries.`);
}

export function validateProposal(p) {
  assert(p?.schemaVersion === 1, 'proposal.schemaVersion must be 1.');
  assert(typeof p.skillName === 'string' && slug.test(p.skillName) && p.skillName.length <= 64, 'skillName must be a lowercase hyphenated identifier.');
  for (const key of ['goal', 'skillDirectory', 'chosenConcept', 'selectionReason']) assert(text(p[key]), `${key} is required.`);
  assert(text(p.target?.repository) && /^[^/\s]+\/[^/\s]+$/.test(p.target.repository), 'target.repository must be owner/name.');
  assert(text(p.target?.branch), 'target.branch is required.');
  assert(Array.isArray(p.existingCapabilities) && p.existingCapabilities.length > 0, 'Inspect at least one existing capability.');
  for (const item of p.existingCapabilities) {
    for (const key of ['skillId', 'overlap', 'gap']) assert(text(item?.[key]), `existingCapabilities.${key} is required.`);
  }
  assert(Array.isArray(p.concepts) && p.concepts.length >= 3, 'Develop at least three directions.');
  const conceptKeys = ['id', 'mechanism', 'narrative', 'spatialLogic', 'cameraLogic', 'rhythm', 'existingDifference'];
  for (const item of p.concepts) for (const key of conceptKeys) assert(text(item?.[key]), `concepts.${key} is required.`);
  assert(new Set(p.concepts.map(item => item.id)).size === p.concepts.length, 'Concept IDs must be unique.');
  assert(p.concepts.some(item => item.id === p.chosenConcept), 'chosenConcept must identify a supplied direction.');
  for (let i = 0; i < p.concepts.length; i++) for (let j = i + 1; j < p.concepts.length; j++) {
    const a = p.concepts[i], b = p.concepts[j];
    assert(normalized(a.mechanism) !== normalized(b.mechanism) &&
      ['narrative', 'spatialLogic'].some(key => normalized(a[key]) !== normalized(b[key])),
    `Directions ${a.id} and ${b.id} need different mechanism and narrative or spatial descriptions; cosmetic changes do not qualify.`);
  }
  for (const key of ['triggers', 'inputs', 'outputs']) strings(p.contract?.[key], `contract.${key}`);
  for (const key of ['goodFits', 'counterexamples']) strings(p.contract?.[key], `contract.${key}`, 2);
  assert(Array.isArray(p.demonstrations) && p.demonstrations.length >= 2, 'Provide two distinct-subject demonstrations.');
  for (const item of p.demonstrations) for (const key of ['subject', 'sourceDirectory', 'source', 'preview', 'explanation']) assert(text(item?.[key]), `demonstrations.${key} is required.`);
  assert(new Set(p.demonstrations.map(item => normalized(item.subject))).size === p.demonstrations.length, 'Demonstration subjects must be distinct.');
  for (const key of ['catalog', 'validation', 'integration']) assert(text(p.evidence?.[key]), `evidence.${key} is required.`);
  return p;
}

async function fingerprint(path, label) {
  const info = await lstat(path);
  assert(info.isFile() && !info.isSymbolicLink(), `${label} must be a regular file, not a symlink.`);
  assert(info.size > 0, `${label} must not be empty.`);
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return { path: label, bytes: info.size, sha256: hash.digest('hex') };
}

async function treeFiles(base, label, sub = '') {
  const files = [];
  for (const entry of (await readdir(join(base, sub), { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(sub, entry.name);
    assert(!entry.isSymbolicLink(), `Reviewed source symlinks are unsupported: ${label}/${path}`);
    assert(!entry.isDirectory() || (!['.git', 'node_modules', 'dist', 'renders', 'coverage', '__pycache__'].includes(entry.name) &&
      !/^reviews?(?:[-_].*)?$/.test(entry.name)), `Keep generated and review directories outside reviewed source: ${label}/${path}`);
    if (entry.isDirectory()) files.push(...await treeFiles(base, label, path));
    else files.push(await fingerprint(join(base, path), `${label}/${path.split(sep).join('/')}`));
  }
  return files;
}

export async function buildBundle(proposalPath, { packageDir } = {}) {
  proposalPath = resolve(proposalPath);
  const base = dirname(proposalPath);
  const p = validateProposal(JSON.parse(await readFile(proposalPath, 'utf8')));
  const declaredDirectory = resolve(base, p.skillDirectory);
  const directory = resolve(packageDir || declaredDirectory);
  const artifactPath = path => {
    const absolute = resolve(base, path);
    return packageDir && within(declaredDirectory, absolute) ? join(directory, relative(declaredDirectory, absolute)) : absolute;
  };
  assert((await lstat(directory)).isDirectory(), 'skillDirectory must be a real directory.');
  const files = await treeFiles(directory, 'package');
  for (const required of ['SKILL.md', 'agents/openai.yaml', 'assets/templates/reference.svg']) {
    assert(files.some(file => file.path === `package/${required}`), `Package is missing ${required}.`);
  }
  assert(files.some(file => file.path.startsWith('package/references/')), 'Package needs a focused reference.');
  const instructions = await readFile(join(directory, 'SKILL.md'), 'utf8');
  const name = instructions.match(/^name:\s*['"]?([^'"\r\n]+)['"]?\s*$/m)?.[1]?.trim();
  assert(name === p.skillName && /^description:\s*\S/m.test(instructions), 'Package name/description must match the proposal.');
  files.push(await fingerprint(proposalPath, 'proposal.json'));
  const evidence = [];
  for (const key of ['catalog', 'validation', 'integration']) evidence.push([`evidence/${key}`, p.evidence[key]]);
  const sourceDirectories = [];
  for (const [i, demo] of p.demonstrations.entries()) {
    const sourceDirectory = artifactPath(demo.sourceDirectory);
    assert((await lstat(sourceDirectory)).isDirectory(), `demonstrations.${i}.sourceDirectory must be a real directory.`);
    assert(within(sourceDirectory, artifactPath(demo.source)), `demonstrations.${i}.source must be inside its sourceDirectory.`);
    files.push(...await treeFiles(sourceDirectory, `demonstrations/${i}/sourceDirectory`));
    sourceDirectories.push(sourceDirectory);
    evidence.push([`demonstrations/${i}/source`, demo.source], [`demonstrations/${i}/preview`, demo.preview]);
  }
  for (const [label, path] of evidence) files.push(await fingerprint(artifactPath(path), label));
  const previewHashes = files.filter(file => /^demonstrations\/\d+\/preview$/.test(file.path)).map(file => file.sha256);
  assert(new Set(previewHashes).size === previewHashes.length, 'Each subject needs its own preview; identical preview bytes are not two demonstrations.');
  const validation = JSON.parse(await readFile(artifactPath(p.evidence.validation), 'utf8'));
  assert(Array.isArray(validation?.checks) && validation.checks.length > 0, 'Validation evidence requires a nonempty checks array.');
  for (const check of validation.checks) {
    assert(text(check?.command) && check.exitCode === 0 && text(check.summary), 'Every validation check needs an actual command, exitCode 0 and result summary.');
  }
  files.push(await fingerprint(here, 'gate/review.mjs'));
  files.sort((a, b) => a.path.localeCompare(b.path));
  const bundleDigest = createHash('sha256').update(JSON.stringify({ schemaVersion: 1, files })).digest('hex');
  return { schemaVersion: 1, skillName: p.skillName, target: p.target, bundleDigest, files, proposal: p, packageDirectory: directory, sourceDirectories };
}

export function pendingDecision(bundle) {
  const emptyEvidence = () => ({ sourceType: null, reference: null, quote: null });
  return {
    schemaVersion: 1, bundleDigest: bundle.bundleDigest, decision: 'pending',
    reviewer: { kind: null, name: null }, reviewedAt: null,
    assessmentMode: null, rubricAccepted: false,
    scores: Object.fromEntries(DIMENSIONS.map(key => [key, { score: null, reason: null }])),
    unresolvedIssues: [], evidence: emptyEvidence(),
    authorization: { commit: false, push: false, repository: bundle.target.repository, branch: bundle.target.branch, evidence: emptyEvidence() },
  };
}

function reviewMarkdown(bundle) {
  const p = bundle.proposal;
  const lines = [
    `# Review: ${p.skillName}`, '', '**Status: pending human review.**', '',
    `Content digest: \`${bundle.bundleDigest}\``, '',
    `Target: \`${p.target.repository}\` on \`${p.target.branch}\`.`, '',
    '## Communication problem', '', p.goal, '',
    '## Existing capabilities', '',
  ];
  for (const item of p.existingCapabilities) lines.push(`- **${item.skillId}** — overlap: ${item.overlap}; remaining gap: ${item.gap}`);
  lines.push('', '## Directions', '');
  for (const item of p.concepts) {
    lines.push(`### ${item.id}`, '', `Mechanism: ${item.mechanism}`, '', `Narrative: ${item.narrative}`, '',
      `Space: ${item.spatialLogic}`, '', `Camera: ${item.cameraLogic}`, '', `Rhythm: ${item.rhythm}`, '', `Difference from existing work: ${item.existingDifference}`, '');
  }
  lines.push(`Selected direction: **${p.chosenConcept}**. ${p.selectionReason}`, '', '## Package contract', '');
  for (const [key, values] of Object.entries(p.contract)) lines.push(`- **${key}**: ${values.join('; ')}`);
  lines.push('', '## Demonstrations', '');
  for (const demo of p.demonstrations) lines.push(`- **${demo.subject}**: ${demo.explanation}\n  Source directory: \`${demo.sourceDirectory}\`. Entry: \`${demo.source}\`. Preview: \`${demo.preview}\`.`);
  lines.push('', '## Evidence', '', 'Paths below resolve relative to the proposal file.', '');
  for (const [key, path] of Object.entries(p.evidence)) lines.push(`- **${key}**: \`${path}\``);
  lines.push('', '## Human decision', '',
    'Watch both complete previews. Review the package, validation results and exact integration patch. Accept the current result against all four displayed criteria as a whole, or provide individual scores from 0 to 4 with reasons; each scored dimension must be at least 3.', '',
    '- Originality: a useful new capability beyond the inspected alternatives.\n- Clarity: understandable instructions, inputs, units and visible motion.\n- Reusability: transfer across two distinct subjects with clear counterexamples.\n- Technical correctness: runnable demonstrations, passing relevant checks and evidence-backed claims.', '',
    'For overall rubric acceptance, keep all numeric scores null. Never infer or assign a number the person did not provide.', '',
    'Record the real human decision and its original source in decision.json. Quality acceptance and authorization to commit/push are separate. Never manufacture reviewer identity, quotes or approval.', '',
    'The local checker verifies record consistency and current content. The publisher must verify the original human sources before submission. No part of this pack automatically commits or pushes.', '');
  return lines.join('\n');
}

export async function prepareReview(proposalPath, outputDirectory) {
  const bundle = await buildBundle(proposalPath);
  const output = resolve(outputDirectory);
  assert(!within(bundle.packageDirectory, output), 'Review output must be outside the candidate package.');
  assert(bundle.sourceDirectories.every(directory => !within(directory, output)), 'Review output must be outside every demonstration sourceDirectory.');
  await mkdir(dirname(output), { recursive: true });
  await mkdir(output); // A fresh directory keeps an existing human decision intact.
  const { packageDirectory, sourceDirectories, ...manifest } = bundle;
  await writeFile(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  await writeFile(join(output, 'REVIEW.md'), reviewMarkdown(bundle), { flag: 'wx' });
  await writeFile(join(output, 'decision.json'), JSON.stringify(pendingDecision(bundle), null, 2) + '\n', { flag: 'wx' });
  return { status: 'pending', bundleDigest: bundle.bundleDigest, reviewDirectory: output, files: bundle.files.length, automaticGit: false };
}

export function evaluateDecision(bundle, decision) {
  const reasons = [];
  const require = (condition, message) => { if (!condition) reasons.push(message); };
  const hasEvidence = (value, label) => {
    require(['conversation', 'review-system'].includes(value?.sourceType), `${label} must reference an actual human conversation or review system.`);
    require(text(value?.reference), `${label}.reference is required.`);
    require(text(value?.quote), `${label}.quote needs the exact human statement.`);
  };
  require(decision?.schemaVersion === 1, 'decision.schemaVersion must be 1.');
  require(decision?.bundleDigest === bundle.bundleDigest, 'Reviewed content is stale or belongs to another package. Prepare a new review.');
  require(decision?.decision === 'approved', 'An explicit human approval is required; pending, revised or rejected work is not accepted.');
  require(decision?.reviewer?.kind === 'human' && text(decision.reviewer.name), 'Identify the human reviewer; model or automated reviews do not qualify.');
  require(text(decision?.reviewedAt) && /^\d{4}-\d{2}-\d{2}T/.test(decision.reviewedAt) && Number.isFinite(Date.parse(decision.reviewedAt)), 'A valid reviewedAt timestamp is required.');
  require(Array.isArray(decision?.unresolvedIssues) && decision.unresolvedIssues.length === 0, 'Resolve every outstanding issue before acceptance.');
  require(['scored', 'rubric'].includes(decision?.assessmentMode), 'Choose explicit human rubric acceptance or human-provided scores.');
  if (decision?.assessmentMode === 'rubric') {
    require(decision.rubricAccepted === true, 'The human must explicitly accept the current package against the displayed four criteria.');
    for (const key of DIMENSIONS) {
      require(decision.scores?.[key]?.score === null && decision.scores?.[key]?.reason === null,
        `${key} must stay unscored when the human accepted the rubric as a whole; do not invent numerical ratings.`);
    }
  } else if (decision?.assessmentMode === 'scored') {
    for (const key of DIMENSIONS) {
      const value = decision?.scores?.[key];
      require(Number.isInteger(value?.score) && value.score >= 3 && value.score <= 4, `${key} must receive a human score of 3 or 4.`);
      require(text(value?.reason), `${key} needs a specific evidence-based explanation.`);
    }
  }
  hasEvidence(decision?.evidence, 'review evidence');
  const authorization = decision?.authorization;
  require(authorization?.commit === true && authorization.push === true, 'Explicit authorization for both commit and push is required.');
  require(authorization?.repository === bundle.target.repository && authorization?.branch === bundle.target.branch, 'Submission authorization must match the proposed repository and branch.');
  hasEvidence(authorization?.evidence, 'authorization evidence');
  const incomplete = reasons.length > 0;
  const declared = decision?.decision;
  return {
    status: incomplete ? (['pending', 'revise', 'rejected'].includes(declared) ? declared : 'blocked') : 'record-complete',
    bundleDigest: bundle.bundleDigest, reasons,
    humanSourceVerificationRequired: true, automaticGit: false,
    note: 'Record consistency does not authenticate a human or an external message. Verify the original human sources before submission.',
  };
}

export async function checkReview(proposalPath, reviewPath, options = {}) {
  const bundle = await buildBundle(proposalPath, options);
  const decision = JSON.parse(await readFile(resolve(reviewPath), 'utf8'));
  return evaluateDecision(bundle, decision);
}

const help = `Create Motion Skill — prepare and check a human review record

  node review.mjs prepare --proposal FILE --output NEW_DIRECTORY
  node review.mjs check --proposal FILE --review decision.json [--package-dir PATH]

prepare always writes a pending record and never overwrites an existing directory.
check exits 0 only for a current, complete record; verify its original human sources.
No command creates approval, executes prototype commands, commits or pushes.
`;

export async function main(argv = process.argv.slice(2)) {
  if (!argv.length || argv.includes('--help')) { process.stdout.write(help); return; }
  const [command, ...args] = argv;
  assert(['prepare', 'check'].includes(command), 'Use prepare or check.');
  const allowed = command === 'prepare' ? ['proposal', 'output'] : ['proposal', 'review', 'package-dir'];
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace(/^--/, '');
    assert(args[i].startsWith('--') && allowed.includes(key) && options[key] === undefined, `Unknown or duplicate option: ${args[i]}`);
    assert(text(args[i + 1]) && !args[i + 1].startsWith('--'), `Missing value for ${args[i]}`);
    options[key] = args[i + 1];
  }
  assert(options.proposal && (command === 'prepare' ? options.output : options.review), 'Supply a proposal and the command-specific output or review path.');
  const result = command === 'prepare' ? await prepareReview(options.proposal, options.output) :
    await checkReview(options.proposal, options.review, { packageDir: options['package-dir'] });
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  if (command === 'check' && result.status !== 'record-complete') process.exitCode = 2;
}

if (process.argv[1] && resolve(process.argv[1]) === here) {
  main().catch(error => { process.stderr.write(`Skill review failed: ${error.message}\n`); process.exitCode = 1; });
}
