#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { resolveSkills } from './resolve-skills.mjs';

const [flag, ...terms] = process.argv.slice(2);
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[-_\s]+/g, ' ').trim();
const query = normalize(terms.join(' '));
if (flag !== undefined && (flag !== '--find' || !query)) {
  console.error('Usage: node scripts/list-skills.mjs [--find <term>]');
  process.exit(2);
}

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(readFileSync(join(here, 'references/catalog.json'), 'utf8'));
const include = item => item.kind !== 'orchestrator' && (!query || [
  item.id, item.name, ...item.tags, ...item.routing.goals, ...(item.style_aliases ?? []),
].some(value => normalize(value).includes(query)));

const results = resolveSkills(catalog, dirname(here), { resourcesRoot: join(here, 'resources'), include });
const entries = new Map(catalog.skills.map(item => [item.id, item]));
const skills = results.map(result => {
  if (query) {
    const { id, status, path, reason, candidates } = result;
    return { id, status, path, reason, candidates };
  }
  const { description, tags, routing } = entries.get(result.id);
  return { ...result, description, tags, routing };
});
console.log(JSON.stringify(skills, null, 2));
