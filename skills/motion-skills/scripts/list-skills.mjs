#!/usr/bin/env node
import { catalog, locate, normalize, terms } from './collection.mjs';

const [flag, ...words] = process.argv.slice(2);
const query = normalize(words.join(' '));
if (flag !== undefined && (flag !== '--find' || !query)) {
  console.error('Usage: node scripts/list-skills.mjs [--find <term>]');
  process.exit(2);
}

const results = locate(item => item.kind !== 'orchestrator' &&
  (!query || terms(item).some(value => normalize(value).includes(query))));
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
