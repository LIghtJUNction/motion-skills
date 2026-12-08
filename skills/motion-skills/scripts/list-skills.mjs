#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { resolveSkills } from './resolve-skills.mjs';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const index = JSON.parse(readFileSync(join(here, 'references/catalog.json'), 'utf8'));
const siblings = dirname(here);
const availability = new Map(resolveSkills(index, siblings, { resourcesRoot: join(here, 'resources') }).map(item => [item.id, item]));
const skills = index.skills.filter(item => item.id !== 'motion-skills').map(item => ({
  ...availability.get(item.id), description: item.description, tags: item.tags, routing: item.routing,
}));
console.log(JSON.stringify(skills, null, 2));
