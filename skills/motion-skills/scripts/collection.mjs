import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveSkills } from './resolve-skills.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const catalog = JSON.parse(readFileSync(join(root, 'references/catalog.json'), 'utf8'));
export const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[-_\s]+/g, ' ').trim();
export const terms = item => [item.id, item.name, item.zh, ...item.tags, ...item.routing.goals, ...(item.style_aliases ?? [])].filter(Boolean);

export function locate(include) {
  return resolveSkills(catalog, dirname(root), { resourcesRoot: join(root, 'resources'), include });
}

// Only offer ordinary project resources. Ignore generated caches, tests and hidden files.
function files(folder, prefix) {
  let entries;
  try { entries = readdirSync(join(folder, prefix), { withFileTypes: true }); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  return entries.flatMap(entry => {
    if (/^(\.|__|test_|node_modules$)|\.test\.|\.pyc$/.test(entry.name)) return [];
    const name = prefix + '/' + entry.name;
    if (entry.isDirectory()) return files(folder, name);
    return entry.isFile() ? [name] : [];
  }).sort();
}

export function records(id) {
  const entries = new Map(catalog.skills.map(item => [item.id, item]));
  const matches = locate(item => item.kind !== 'orchestrator' && (!id || item.id === id));
  if (!matches.length) throw new Error('Unknown technique. Use find to see IDs.');
  return matches.map(match => {
    if (!match.installed) throw new Error(match.reason || match.id + ' is ' + match.status);
    const item = entries.get(match.id);
    const assets = files(match.package_root, 'assets');
    const scripts = files(match.package_root, 'scripts');
    const notes = files(match.package_root, 'references');
    const keywords = [...terms(item), item.example, ...assets, ...scripts, ...notes].join(' ');
    const preview = item.preview.slice(item.path.length + 1);
    return { ...match, name: item.name, zh: item.zh, kind: item.kind, example: item.example,
      preview, assets, scripts, notes, keywords: normalize(keywords) };
  });
}
