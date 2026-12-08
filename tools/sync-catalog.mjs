#!/usr/bin/env node
import { copyFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
await copyFile(join(root, 'catalog.json'), join(root, 'skills/motion-skills/references/catalog.json'));
console.log('Synchronized the manual entry point catalog.');
