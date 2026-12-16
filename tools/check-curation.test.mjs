import test from 'node:test';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateCuration} from './check-curation.mjs';
import {assertGalleryEligible} from './gallery-disposition.mjs';
import {checkCompactReadme} from './compact-gallery-layout.mjs';

test('the README meter is separate from gallery media and cannot hide extra images', async () => {
  const root = dirname(dirname(fileURLToPath(import.meta.url)));
  const manifest = JSON.parse(readFileSync(join(root, 'studio/gallery/manifest.json'), 'utf8'));
  const file = 'README.md';
  const plain = readFileSync(join(root, file), 'utf8').replace(/<!-- readmeter:views -->[\s\S]*?<!-- \/readmeter:views -->/, '');
  const meter = [
    '<!-- readmeter:views -->',
    '![README](https://github.com/LIghtJUNction/gh-readmeter/releases/download/portfolio-readmeters/repo-1.gif)' +
      '![README views (estimated)](https://img.shields.io/badge/dynamic/json?url=example)',
    '<!-- /readmeter:views -->',
  ].join('\n');
  const source = meter + '\n' + plain;
  const check = html => checkCompactReadme(root, manifest, file, html);
  await check(source);
  await check(plain);
  for (const extra of ['![extra](extra.gif)', '<img src="extra.png" />', meter]) {
    await assert.rejects(check(source + '\n' + extra), /exactly one/);
    await assert.rejects(check(source.replace('<!-- /readmeter:views -->', extra + '\n<!-- /readmeter:views -->')), /exactly one/);
  }
  await assert.rejects(check(source.replace('gh-readmeter/', 'another-project/')), /exactly one/);
});

test('gallery checks identify rejected films by content and keep other cuts independent', () => {
  const read = name => JSON.parse(readFileSync(new URL(
    '../skills/motion-skills/references/feedback/' + name + '.json', import.meta.url)));
  const hybrid = read('hybrid-lyric-mv');
  assert.equal(hybrid.status, 'rejected');
  assert.equal(hybrid.classification, 'negative-example');
  assert.equal(hybrid.recommendation_eligible, false);
  assert.equal(hybrid.owner_feedback.numeric_rating, null);
  assert.equal(hybrid.artifacts, undefined);
  assert.equal(hybrid.owner_feedback.quote, undefined);
  const city = read('blue-city');
  assert.equal(city.status, 'rejected');
  assert.equal(city.recommendation_eligible, false);
  assert.equal(city.artifacts, undefined);
  assert.equal(city.owner_feedback.quote, undefined);
  assert.equal(read('lyric-motion').status, 'approved');
  const montage = read('sound-led-montage');
  assert.equal(montage.status, 'approved');
  assert.equal(montage.classification, 'positive-example');
  assert.equal(montage.recommendation_eligible, true);
  assert.equal(montage.owner_feedback.preference, 'strong');
  assert.equal(montage.owner_feedback.numeric_rating, null);
  assert.equal(montage.artifacts, undefined);
  assert.equal(montage.owner_feedback.quote, undefined);
  const material = read('material-performance');
  assert.equal(material.classification, 'positive-example');
  assert.equal(material.status, 'approved');
  assert.equal(material.recommendation_eligible, true);
  assert.equal(material.owner_feedback.preference, 'strong');
  assert.equal(material.owner_feedback.numeric_rating, null);
  assert.equal(material.owner_feedback.quote, undefined);
  assert.equal(material.artifacts, undefined);
  assert.match(material.artifact_scope, /private reference only/i);
  const poster = read('lyric-poster');
  assert.equal(poster.classification, 'positive-example');
  assert.equal(poster.status, 'approved');
  assert.equal(poster.recommendation_eligible, true);
  assert.equal(poster.owner_feedback.numeric_rating, null);
  assert.equal(poster.artifacts, undefined);
  assert.equal(poster.owner_feedback.quote, undefined);
  const fatigue = read('style-fatigue');
  assert.equal(fatigue.status, 'rejected');
  assert.equal(fatigue.recommendation_eligible, false);
  assert.equal(fatigue.artifacts, undefined);
  assert.equal(fatigue.owner_feedback.quote, undefined);
  const rejected = read('voice-casting');
  assert.equal(rejected.recommendation_eligible, false);
  const film = rejected.artifacts.find(item => item.role === 'rejected-film');
  const check = asset => assertGalleryEligible({release: 'fresh-cut', assets: [asset]});
  assert.throws(() => check(film), /Rejected film/);
  assert.throws(() => check({name: 'renamed.mp4', digest: 'sha256:' + film.sha256}), /Rejected film/);
  const approved = read('cloud-nine').artifacts.find(item => item.role === 'approved-film');
  assert.doesNotThrow(() => check({name: film.name, sha256: approved.sha256}));
});

test('private rejections prevent renamed uploads without disclosing the record', t => {
  const state = mkdtempSync(join(tmpdir(), 'gallery-state-'));
  t.after(() => rmSync(state, {recursive: true, force: true}));
  const dir = join(state, 'motion-skills/rejections');
  const script = fileURLToPath(new URL('./gallery-disposition.mjs', import.meta.url));
  const report = join(state, 'report.json');
  const run = hash => {
    writeFileSync(report, JSON.stringify({assets: [{name: 'private-cut', digest: 'sha256:' + hash}]}));
    return spawnSync(process.execPath, [script, report], {
      encoding: 'utf8', env: {...process.env, XDG_STATE_HOME: state}
    });
  };
  const hash = 'a'.repeat(64);
  assert.equal(run(hash).status, 0);
  mkdirSync(dir, {recursive: true});
  const file = join(dir, 'private-record.json');
  writeFileSync(file, JSON.stringify({status: 'rejected', artifacts: [{role: 'rejected-film', sha256: hash}]}));
  const denied = run(hash.toUpperCase());
  assert.notEqual(denied.status, 0);
  assert.match(denied.stderr, /Rejected film/);
  assert.doesNotMatch(denied.stderr, /private-cut|private-record|a{64}/i);
  assert.equal(run('b'.repeat(64)).status, 0);
  writeFileSync(file, 'private-record incomplete');
  const malformed = run(hash);
  assert.notEqual(malformed.status, 0);
  assert.doesNotMatch(malformed.stderr, /private-record/);
});

const plan = {video: {audio: 'required'}, shots: [{id: 'fold', start: 0, end: 3}]};
const fresh = () => ({
  schema_version: 1,
  artifact: {path: 'dist/film.mp4', sha256: 'a'.repeat(64)},
  reviewer: 'reviewer', intent: 'A face rises around its common edge.',
  calibration: 'No user examples were supplied; follow the brief.',
  comparison: 'The oblique view preserves the shared edge.',
  subtraction: 'Removing the repeat preserves the action.',
  reviews: {
    visual: {status: 'complete', method: 'encoded-frames', evidence: 'Frames at 1.5 s show separate faces and an attached hinge.'},
    playback: {status: 'pending', reason: 'No complete playback review recorded.'},
    audio: {status: 'pending', reason: 'No listening review recorded.'},
  },
  shots: [{id: 'fold', decision: 'keep', reviewed: true, reason: 'Shows how the surface gains depth.',
    samples: [{at: 1.5, file: 'frame-45.png', observation: 'The shared edge is continuous.'}], issues: []}],
});
const checkFailure = (record, pattern) => {
  const result = validateCuration(plan, record);
  assert.equal(result.valid, false);
  assert.match(result.errors.join('\n'), pattern);
};

const reviewed = () => {
  const record = fresh();
  record.reviews.playback = {status: 'complete', method: 'complete-normal-speed', evidence: 'The hinge holds through the turn.'};
  record.reviews.audio = {status: 'complete', method: 'heard-full-mix', evidence: 'The rustling stops just before the fold.'};
  record.reviews.expression = {
    status: 'complete', shot: 'fold',
    retelling: 'I thought the paper had torn. The two halves still move together.',
    connection: 'The lifted corner tugs the other half along the crease, so I can see they are still attached.',
    wording: 'The tug answers the question without speech or labels.',
  };
  return record;
};

test('earlier records remain readable with expression review pending', () => {
  const result = validateCuration(plan, fresh());
  assert.equal(result.valid, true);
  assert.deepEqual(result.pending, ['playback', 'audio', 'expression']);
});
test('a whole-film finding needs playback, the mix, a real shot and a plain retelling', () => {
  assert.deepEqual(validateCuration(plan, reviewed()), {valid: true, errors: [], pending: []});
  for (const scope of ['playback', 'audio']) {
    const record = reviewed();
    record.reviews[scope] = fresh().reviews[scope];
    checkFailure(record, /normal-speed playback|full mix/);
  }
  for (const key of ['retelling', 'connection', 'wording', 'shot']) {
    const record = reviewed();
    record.reviews.expression[key] = key === 'shot' ? 'deleted' : '  ';
    checkFailure(record, /Retell|detail|lines|final plan/);
  }
});
test('polished individual shots cannot override a failed or unperformed expression review', () => {
  const record = reviewed();
  record.reviews.expression = {status: 'rework', reason: 'Only the glow registered. The fold got lost.'};
  checkFailure(record, /Rework/);
  record.reviews.expression = {status: 'pending'};
  checkFailure(record, /needs its reason/);
  record.reviews.expression.reason = 'The new cut awaits review.';
  assert.deepEqual(validateCuration(plan, record).pending, ['expression']);
});
test('a silent single shot can carry a complete thought without copy or music', () => {
  const record = reviewed();
  record.reviews.audio = {status: 'not-applicable', reason: 'Silent study.'};
  assert.deepEqual(validateCuration({...plan, video: {audio: 'forbidden'}}, record),
    {valid: true, errors: [], pending: []});
});
test('every included shot needs review coverage', () => {
  const record = fresh(); record.shots = [];
  checkFailure(record, /Missing review/);
});
test('a keep label does not replace a reviewed sample', () => {
  const record = fresh(); record.shots[0].reviewed = false;
  checkFailure(record, /has not been reviewed/);
});
test('an unresolved issue blocks an included shot', () => {
  const record = fresh(); record.shots[0].issues = [{status: 'open', observation: 'Hinge detaches.'}];
  checkFailure(record, /unresolved issue/);
});
test('an included rework or delete decision blocks the record', () => {
  for (const decision of ['rework', 'delete']) {
    const record = fresh(); record.shots[0].decision = decision;
    checkFailure(record, /unresolved decision/);
  }
});
test('a resolved issue requires reviewed correction evidence', () => {
  const record = fresh(); record.shots[0].issues = [{status: 'resolved', observation: 'Hinge detaches.', resolution: 'Corrected the pivot.'}];
  checkFailure(record, /correction and its reviewed evidence/);
});
test('contact sheets cannot be declared a complete playback review', () => {
  const record = fresh(); record.reviews.playback = {status: 'complete', method: 'contact-sheet', evidence: 'All thumbnails viewed.'};
  checkFailure(record, /playback cannot be completed/);
});
test('required sound cannot silently skip listening scope', () => {
  const record = fresh(); record.reviews.audio = {status: 'not-applicable', reason: 'Waveform inspected.'};
  checkFailure(record, /forbidden audio/);
});
test('evidence must belong to the named shot', () => {
  const record = fresh(); record.shots[0].samples[0].at = 3;
  checkFailure(record, /evidence time/);
});
test('CLI binds the review to the supplied file and rejects changed bytes', () => {
  const directory = mkdtempSync(join(dirname(fileURLToPath(import.meta.url)), '.curation-test-'));
  try {
    const media = join(directory, 'encoded-fixture.txt');
    const planPath = join(directory, 'plan.json'), reviewPath = join(directory, 'review.json');
    const record = reviewed(), bytes = Buffer.from('fixture for file identity, not media decoding');
    const expression = record.reviews.expression;
    delete record.reviews.expression;
    record.artifact.sha256 = createHash('sha256').update(bytes).digest('hex');
    writeFileSync(media, bytes);
    writeFileSync(planPath, JSON.stringify(plan)); writeFileSync(reviewPath, JSON.stringify(record));
    const run = () => spawnSync(process.execPath, [fileURLToPath(new URL('./check-curation.mjs', import.meta.url)),
      '--plan', planPath, '--review', reviewPath, '--video', media], {encoding: 'utf8'});
    const pending = run();
    assert.equal(pending.status, 2);
    assert.deepEqual(JSON.parse(pending.stdout).pending, ['expression']);
    record.reviews.expression = expression;
    writeFileSync(reviewPath, JSON.stringify(record));
    assert.equal(run().status, 0);
    writeFileSync(media, 'changed render bytes');
    const changed = run();
    assert.equal(changed.status, 1);
    assert.match(changed.stdout, /differs from the reviewed artifact/);
  } finally { rmSync(directory, {recursive: true, force: true}); }
});
