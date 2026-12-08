import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { routeBrief } from '../skills/motion-skills/scripts/route-skills.mjs';
import { resolveSkills } from '../skills/motion-skills/scripts/resolve-skills.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(readFileSync(join(root, 'catalog.json'), 'utf8'));
const available = catalog.skills.map(item => ({ id: item.id, installed: true, status: 'installed', path: join(root, item.path, 'SKILL.md') }));
const asset = (type, status = 'available') => ({ id: type, type, status });
const route = brief => routeBrief(brief, catalog, available);

test('reveals and feature annotations require inspected geometry or tracks', () => {
  const goals = ['layer-reveal', 'feature-annotation'];
  assert.deepEqual(route({ goals, assets: [] }).proposals, []);
  assert.deepEqual(route({ goals, assets: [asset('layered-content', 'planned'), asset('tracked-footage', 'planned')] }).proposals, []);
  const result = route({ goals, assets: [asset('layered-content'), asset('subject-model')] });
  assert.deepEqual(ids(result), ['layered-mask-reveal', 'subject-registered-overlays']);
  assert.deepEqual(ids(route({ goals: ['comparison'], assets: [asset('category-measurements')] })), ['synchronized-comparison']);
  assert.deepEqual(ids(route({ goals: ['contrast-boundary'], assets: [] })), []);
  assert.deepEqual(ids(route({ goals: ['contrast-boundary'], assets: [asset('contrast-model')] })), ['figure-ground-inversion']);
});
const ids = result => result.proposals.flatMap(item => item.candidates.map(candidate => candidate.id));

test('different products route from editorial goals and evidence, preserving goal order', () => {
  const compare = route({ goals: ['interaction', 'comparison'], assets: [asset('ui-capture'), asset('paired-measurements')] });
  const explain = route({ goals: ['spatial-navigation', 'mechanism'], assets: [asset('semantic-map'), asset('equation-model')] });
  const feedback = route({ goals: ['interaction-feedback'], assets: [asset('feedback-events')] });
  const montage = route({ goals: ['visual-coherence'], assets: [asset('curated-media-set')] });
  assert.deepEqual(ids(compare), ['cursor-led-ui-demo', 'synchronized-comparison']);
  assert.deepEqual(ids(explain), ['semantic-atlas-camera', 'causal-scan-trace']);
  assert.deepEqual(ids(feedback), ['reactive-icon-field']);
  assert.deepEqual(ids(montage), ['palette-led-montage']);
});

test('missing and planned evidence never produces a comparison or a generic hero', () => {
  for (const assets of [[], [asset('paired-measurements', 'planned')]]) {
    const result = route({ goals: ['comparison'], assets });
    assert.deepEqual(ids(result), []);
    assert.equal(result.blocked_goals[0].goal, 'comparison');
    assert(result.requirements.some(item => item.includes('primary scene')));
  }
});

test('production cannot select publication through an explicit child request', () => {
  const result = route({ goals: ['interaction'], assets: [asset('ui-capture'), asset('finished-video')], requested_skills: ['github-video-embed'] });
  assert.deepEqual(ids(result), ['cursor-led-ui-demo']);
  assert.equal(result.explicit_requests[0].eligible, false);
});

test('existing-film delivery requires authorization and never routes visual production', () => {
  const brief = { mode: 'publish-existing', goals: ['abstract-identity'], assets: [asset('finished-video'), asset('custom-geometry')] };
  assert.deepEqual(ids(route(brief)), []);
  assert.deepEqual(ids(route({ ...brief, publication_authorized: true })), ['github-video-embed']);
  assert.deepEqual(ids(route({ ...brief, assets: [], publication_authorized: true })), []);
});

test('missing packages and exclusions remain visible without silent fallback', () => {
  const brief = { goals: ['interaction'], assets: [asset('ui-capture')], requested_skills: ['cursor-led-ui-demo'] };
  const missing = available.map(item => item.id === 'cursor-led-ui-demo' ? { ...item, installed: false, status: 'missing', path: null } : item);
  assert.deepEqual(ids(routeBrief(brief, catalog, missing)), []);
  const result = route({ ...brief, avoid_skills: ['cursor-led-ui-demo'] });
  assert.deepEqual(ids(result), []);
  assert.equal(result.explicit_requests[0].eligible, false);
});

test('supporting typography cannot supply an entire product narrative', () => {
  const result = route({ goals: ['typography'], reduced_motion: true });
  assert.deepEqual(ids(result), ['soft-type-reveals']);
  assert.equal(result.reduced_motion, true);
  assert(result.requirements.some(item => item.includes('primary scene')));
});

test('unknown goals and invalid inputs do not silently become stock scenes', () => {
  assert.deepEqual(ids(route({ goals: ['unknown-goal'] })), []);
  assert.throws(() => route({ goals: 'comparison' }), /goals/);
  assert.throws(() => route({ publication_authorized: 'yes' }), /boolean/);
  assert.throws(() => route({ assets: [asset('ui-capture'), asset('ui-capture')] }), /Duplicate/);
});

test('discovery handles renamed packages and refuses duplicate identities', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-discovery-'));
  const write = (folder, name) => {
    mkdirSync(join(dir, folder), { recursive: true });
    writeFileSync(join(dir, folder, 'SKILL.md'), `---\nname: ${name}\ndescription: Local test\n---\n`);
  };
  try {
    write('skill-renamed', 'cursor-led-ui-demo');
    write('uninstalled/skill-disabled', 'semantic-atlas-camera');
    let found = resolveSkills(catalog, dir);
    assert.equal(found.find(item => item.id === 'cursor-led-ui-demo').installed, true);
    assert.equal(found.find(item => item.id === 'semantic-atlas-camera').status, 'missing');
    write('cursor-led-ui-demo', 'cursor-led-ui-demo');
    found = resolveSkills(catalog, dir);
    assert.equal(found.find(item => item.id === 'cursor-led-ui-demo').status, 'ambiguous');
    assert.equal(found.find(item => item.id === 'cursor-led-ui-demo').path, null);
    assert.throws(() => resolveSkills({ skills: [{ id: '../escape' }] }, dir), /Invalid/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the exact Fable request and explicit aliases select the new style', () => {
  for (const brief of [
    { prompt: '做一个 fable 宣传片风格的视频' },
    { prompt: '给这个产品做 Fable 风格宣传片' },
    { prompt: 'Make a Fable-style promo for this project' },
    { style: 'fable' }, { style: 'fable-promo' }, { style: 'Fable 宣传片风格' },
  ]) assert.deepEqual(ids(route(brief)), ['fable-promo']);
  const explicit = route({ requested_skills: ['fable-promo'] });
  assert.equal(explicit.explicit_requests[0].eligible, true);
});

test('a requested Fable style composes with evidence-based child goals', () => {
  const result = route({ prompt: '做一个 fable 宣传片风格的视频', goals: ['mechanism', 'typography'], assets: [asset('process-trace')] });
  assert.deepEqual(ids(result), ['fable-promo', 'causal-scan-trace', 'soft-type-reveals']);
});

test('unrelated names, negative requests and excluded Fable packages do not select it', () => {
  for (const prompt of ['Make a video about the Fable compiler', '做一个宣传片', '不要做 Fable 风格的视频', 'Make a promo without Fable style', 'Explain the Fable compiler']) {
    assert.deepEqual(ids(route({ prompt })), []);
  }
  assert.deepEqual(ids(route({ style: 'unknown-style' })), []);
  const excluded = route({ style: 'fable', avoid_skills: ['fable-promo'] });
  assert.deepEqual(ids(excluded), []);
  assert.equal(excluded.blocked_goals[0].candidates[0].eligible, false);
  const absent = available.map(item => item.id === 'fable-promo' ? { ...item, installed: false, status: 'missing', path: null } : item);
  assert.deepEqual(ids(routeBrief({ style: 'fable' }, catalog, absent)), []);
});

test('style requests cannot turn existing-video delivery into production', () => {
  const result = route({ mode: 'publish-existing', prompt: '做一个 fable 宣传片风格的视频', assets: [asset('finished-video')], publication_authorized: true });
  assert.deepEqual(ids(result), ['github-video-embed']);
  assert.throws(() => route({ style: ['fable'] }), /style must be a string/);
  assert.throws(() => route({ prompt: {} }), /prompt must be a string/);
});
