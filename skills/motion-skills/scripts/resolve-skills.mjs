import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Read names only from catalog-named or host-renamed sibling packages.
// Disabled packages in nested directories are deliberately excluded.
export function resolveSkills(catalog, skillsRoot) {
  const ids = new Set(catalog.skills.map(item => item.id));
  for (const id of ids) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error(`Invalid catalog identifier: ${id}`);
  }
  const matches = new Map([...ids].map(id => [id, []]));
  for (const entry of readdirSync(skillsRoot, { withFileTypes: true })) {
    if (!ids.has(entry.name) && !entry.name.startsWith('skill-')) continue;
    const file = join(skillsRoot, entry.name, 'SKILL.md');
    let body;
    try {
      if (!statSync(file).isFile()) continue;
      body = readFileSync(file, 'utf8');
    } catch (error) {
      if (['ENOENT', 'ENOTDIR'].includes(error.code)) continue;
      throw error;
    }
    const front = body.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
    const name = front?.match(/^name:\s*["']?([a-z0-9-]+)["']?\s*$/m)?.[1];
    if (matches.has(name)) matches.get(name).push(file);
  }
  return catalog.skills.map(item => {
    const paths = matches.get(item.id);
    return {
      id: item.id,
      installed: paths.length === 1,
      status: paths.length === 1 ? 'installed' : paths.length ? 'ambiguous' : 'missing',
      path: paths.length === 1 ? paths[0] : null,
      ...(paths.length > 1 ? { candidates: paths } : {}),
    };
  });
}
