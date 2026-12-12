import { readFileSync, readdirSync, statSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve, sep } from 'node:path';

const digest = value => createHash('sha256').update(value).digest('hex');
const inside = (root, path) => path === root || path.startsWith(root + sep);

function bundledSkills(catalog, resourcesRoot) {
  let manifest;
  try { manifest = JSON.parse(readFileSync(join(resourcesRoot, 'manifest.json'), 'utf8')); }
  catch (error) {
    if (error.code === 'ENOENT') return new Map();
    throw new Error(`Cannot read bundled techniques: ${error.message}`);
  }
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.techniques) ||
      manifest.catalogDigest !== digest(JSON.stringify(catalog))) {
    throw new Error('Bundled techniques and catalog disagree; reinstall the complete motion-skills package.');
  }
  const root = realpathSync(resourcesRoot), entries = new Map();
  for (const item of manifest.techniques) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) || entries.has(item.id) ||
        item.entry !== `techniques/${item.id}/REFERENCE.md` || !Array.isArray(item.files) || !item.files.length) {
      throw new Error('Invalid bundled technique manifest.');
    }
    const files = new Set();
    for (const file of item.files) {
      if (typeof file.path !== 'string' || file.path.includes('\\') || file.path.startsWith('/') ||
          file.path.split('/').some(part => !part || part === '.' || part === '..') ||
          file.path.split('/').at(-1) === 'SKILL.md' || files.has(file.path) || !/^[a-f0-9]{64}$/.test(file.sha256)) {
        throw new Error(`Invalid bundled file manifest for ${item.id}.`);
      }
      files.add(file.path);
    }
    if (!files.has('REFERENCE.md')) throw new Error(`Bundled instructions are missing for ${item.id}.`);
    entries.set(item.id, { ...item, root });
  }
  return entries;
}

function resolveBundle(item, bundled) {
  const entry = bundled.get(item.id);
  if (!entry) return null;
  const packageRoot = resolve(entry.root, 'techniques', item.id);
  try {
    if (entry.version !== item.version) throw new Error('Catalog and technique versions differ');
    for (const file of entry.files) {
      const path = realpathSync(join(packageRoot, file.path));
      if (!inside(packageRoot, path) || !statSync(path).isFile() || digest(readFileSync(path)) !== file.sha256) {
        throw new Error(`Bundled file does not match its manifest: ${file.path}`);
      }
    }
    return { id: item.id, installed: true, status: 'bundled', source: 'bundled',
      path: join(packageRoot, 'REFERENCE.md'), package_root: packageRoot };
  } catch (error) {
    return { id: item.id, installed: false, status: 'invalid-bundle', source: 'bundled',
      path: null, reason: `${item.id}: ${error.message}` };
  }
}

// Read names only from catalog-named or host-renamed sibling packages.
// Disabled packages in nested directories are deliberately excluded.
// A single installed director also carries non-registering, offline resources.
export function resolveSkills(catalog, skillsRoot, {
  resourcesRoot = join(skillsRoot, 'motion-skills', 'resources'),
  include = () => true,
} = {}) {
  // Resolve just the requested files. The manifest still checks the full catalog digest.
  const selected = catalog.skills.filter(include);
  if (!selected.length) return [];
  const ids = new Set(selected.map(item => item.id));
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
  let bundled;
  return selected.map(item => {
    const paths = matches.get(item.id);
    // An explicit duplicate installation remains ambiguous; a bundled copy must
    // not silently decide which user-installed version should be used.
    if (!paths.length && item.kind !== 'orchestrator') {
      bundled ??= bundledSkills(catalog, resourcesRoot);
      const found = resolveBundle(item, bundled);
      if (found) return found;
    }
    return {
      id: item.id,
      installed: paths.length === 1,
      status: paths.length === 1 ? 'installed' : paths.length ? 'ambiguous' : 'missing',
      source: paths.length ? 'sibling' : null,
      path: paths.length === 1 ? paths[0] : null,
      ...(paths.length === 1 ? { package_root: dirname(paths[0]) } : {}),
      ...(paths.length > 1 ? { candidates: paths } : {}),
    };
  });
}
