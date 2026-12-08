#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveSkills } from './resolve-skills.mjs';

function strings(value, field) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || !item.trim())) {
    throw new Error(`${field} must be an array of nonempty strings.`);
  }
  return [...new Set(value)];
}

export function routeBrief(brief, catalog, availability) {
  if (!brief || typeof brief !== 'object' || Array.isArray(brief)) throw new Error('Brief must be an object.');
  const mode = brief.mode ?? 'produce';
  if (!['produce', 'list', 'publish-existing'].includes(mode)) throw new Error(`Unknown mode: ${mode}`);
  const goals = strings(brief.goals, 'goals');
  const requested = strings(brief.requested_skills, 'requested_skills');
  const avoided = strings(brief.avoid_skills, 'avoid_skills');
  for (const key of ['reduced_motion', 'publication_authorized']) {
    if (brief[key] !== undefined && typeof brief[key] !== 'boolean') throw new Error(`${key} must be boolean.`);
  }
  const assets = brief.assets ?? [];
  if (!Array.isArray(assets)) throw new Error('assets must be an array.');
  const assetIds = new Set();
  for (const asset of assets) {
    if (!asset || typeof asset.id !== 'string' || !asset.id.trim() ||
        typeof asset.type !== 'string' || !asset.type.trim() ||
        !['available', 'planned'].includes(asset.status)) {
      throw new Error('Each asset requires a nonempty id, type, and available/planned status.');
    }
    if (assetIds.has(asset.id)) throw new Error(`Duplicate asset id: ${asset.id}`);
    assetIds.add(asset.id);
  }
  const ready = assets.filter(asset => asset.status === 'available');
  const types = new Set(ready.map(asset => asset.type));
  const installed = new Map(availability.map(item => [item.id, item]));
  const entries = catalog.skills.filter(item => item.kind !== 'orchestrator');
  function inspect(item) {
    const found = installed.get(item.id);
    const missing = (item.routing?.requires_any ?? []).filter(group => !group.some(type => types.has(type)));
    const reasons = [];
    if (!found?.installed) reasons.push(`Package ${found?.status ?? 'missing'}`);
    if (avoided.includes(item.id)) reasons.push('Excluded by the brief');
    if (missing.length) reasons.push(...missing.map(group => `Needs one of: ${group.join(', ')}`));
    return {
      id: item.id, role: item.routing?.role ?? item.kind, path: found?.path ?? null,
      eligible: reasons.length === 0, reasons,
      evidence_assets: ready.filter(asset => (item.routing?.requires_any ?? []).flat().includes(asset.type)).map(asset => asset.id),
    };
  }
  const candidates = entries.map(inspect);
  const result = {
    mode, proposals: [], blocked_goals: [], explicit_requests: [], requirements: [],
    reduced_motion: brief.reduced_motion === true,
    note: 'Declared readiness only. Inspect evidence and design a product-specific narrative before production.',
  };
  if (mode === 'list') return { ...result, capabilities: candidates };
  if (mode === 'publish-existing') {
    if (brief.publication_authorized !== true) result.requirements.push('Explicit publication authorization is required.');
    if (!types.has('finished-video')) result.requirements.push('An inspected finished-video asset is required.');
    const delivery = candidates.find(item => item.id === 'github-video-embed');
    if (!delivery?.eligible) result.requirements.push(...(delivery?.reasons ?? ['Delivery package is missing.']));
    if (!result.requirements.length) result.proposals.push({ goal: 'delivery', candidates: [delivery] });
    return result;
  }
  for (const id of requested) {
    const item = candidates.find(candidate => candidate.id === id);
    if (!item) result.explicit_requests.push({ id, eligible: false, reasons: ['Unknown child skill'] });
    else if (entries.find(entry => entry.id === id)?.kind === 'delivery') {
      result.explicit_requests.push({ ...item, eligible: false, reasons: ['Run the delivery stage after production and authorization.'] });
    } else result.explicit_requests.push(item);
  }
  for (const goal of goals) {
    const matching = entries.filter(item => item.kind === 'visual' && item.routing?.goals?.includes(goal)).map(inspect);
    const eligible = matching.filter(item => item.eligible);
    if (eligible.length) result.proposals.push({ goal, candidates: eligible });
    else result.blocked_goals.push({ goal, candidates: matching, reason: matching.length ? 'No ready candidate' : 'No registered technique for this goal' });
  }
  if (!goals.length && !requested.length) result.requirements.push('Derive editorial goals from the product brief.');
  const hasPrimary = [...result.proposals.flatMap(item => item.candidates), ...result.explicit_requests]
    .some(item => item.eligible && item.role === 'primary');
  if (!hasPrimary) result.requirements.push('Choose a product-specific primary scene; no generic hero fallback is selected.');
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node route-skills.mjs /absolute/brief.json');
    const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
    const catalog = JSON.parse(readFileSync(join(here, 'references/catalog.json'), 'utf8'));
    const brief = JSON.parse(readFileSync(resolve(process.argv[2]), 'utf8'));
    console.log(JSON.stringify(routeBrief(brief, catalog, resolveSkills(catalog, dirname(here))), null, 2));
  } catch (error) {
    console.error(`Routing failed: ${error.message}`);
    process.exitCode = 1;
  }
}
