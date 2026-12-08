#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const index = JSON.parse(readFileSync(join(here, 'references/catalog.json'), 'utf8'));
const siblings = dirname(here);
const skills = index.skills.filter(item => item.id !== 'motion-skills').map(item => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)) throw new Error('Invalid catalog identifier');
  const path = join(siblings, item.id, 'SKILL.md');
  const installed = existsSync(path);
  return { id: item.id, description: item.description, tags: item.tags, installed, path: installed ? path : null };
});
console.log(JSON.stringify(skills, null, 2));
