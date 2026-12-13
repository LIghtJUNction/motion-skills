#!/usr/bin/env node
import { copyFile, writeFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
await copyFile(join(root, 'catalog.json'), join(root, 'skills/motion-skills/references/catalog.json'));
// Load the resource list only after updating the portable catalog.
const { resourceIndex } = await import('./resource-index.mjs');
await writeFile(join(root, 'docs/resources.md'), resourceIndex());
console.log('Synchronized the catalog and resource index.');
