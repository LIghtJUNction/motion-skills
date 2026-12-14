#!/usr/bin/env node
import { readFile, readdir, lstat, mkdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hash = value => createHash('sha256').update(value).digest('hex');
const posix = path => path.split(sep).join('/');
const inside = (root, path) => path === root || path.startsWith(root + sep);
const licenseNames = ['LICENSE', 'LICENSE-MIT'];
const standaloneName = name => `MOTION-SKILLS-${name}`;
const licenseNotice = '**License / 许可:** [Current terms](MOTION-SKILLS-LICENSE) · [Prior MIT grants](MOTION-SKILLS-LICENSE-MIT). Read the current terms before downstream modification or redistribution.';
const ignored = name => name.startsWith('.') || ['agents', '__pycache__', 'node_modules', 'dist', 'renders', 'coverage'].includes(name);

async function filesAt(root, prefix = '', source = true) {
  const result = [];
  for (const entry of (await readdir(join(root, prefix), { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    if (source && (ignored(entry.name) || (!prefix && licenseNames.some(name => standaloneName(name) === entry.name)))) continue;
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) throw new Error(`Technique resources must be ordinary files, not symlinks: ${join(root, name)}`);
    if (entry.isDirectory()) result.push(...await filesAt(root, name, source));
    else if (entry.isFile()) result.push(name);
  }
  return result;
}

// The source packages remain independently installable. The director carries
// reference copies, not nested registered skills or a second source of truth.
export async function buildMasterResources(root = repository) {
  root = resolve(root);
  const master = join(root, 'skills/motion-skills');
  const resources = join(master, 'resources');
  const catalog = JSON.parse(await readFile(join(root, 'catalog.json'), 'utf8'));
  const children = catalog.skills.filter(item => item.kind !== 'orchestrator');
  const licenses = new Map(await Promise.all(licenseNames.map(async name => [name, await readFile(join(root, name))])));
  const locations = new Map();
  for (const child of children) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(child.id) || child.path !== `skills/${child.id}` || locations.has(child.id)) {
      throw new Error(`Invalid or duplicate catalog child: ${child.id}`);
    }
    locations.set(child.id, {
      source: join(root, child.path),
      destination: join(resources, 'techniques', child.id),
    });
  }
  function relocated(path) {
    // References back to the director and its bundled catalog stay available.
    if (inside(master, path)) return path;
    if (path === join(root, 'catalog.json')) return join(master, 'references/catalog.json');
    for (const { source, destination } of locations.values()) {
      if (inside(source, path)) {
        const suffix = relative(source, path);
        const license = licenseNames.find(name => standaloneName(name) === suffix);
        if (license) return join(resources, license);
        return join(destination, suffix === 'SKILL.md' ? 'REFERENCE.md' : suffix);
      }
    }
    throw new Error(`A technique depends on a file outside the portable package: ${relative(root, path)}`);
  }
  function rewriteLinks(body, sourcePath, outputPath) {
    return body.replace(/(!?\[[^\]]*\]\()([^)]*)(\))/g, (all, before, destination, after) => {
      const parsed = destination.trim().match(/^(?:<([^>]+)>|(\S+?))(\s+["'][\s\S]*)?$/);
      if (!parsed) return all;
      const target = parsed[1] ?? parsed[2];
      if (/^(?:[a-z]+:|#|\/\/)/i.test(target)) return all;
      const split = target.match(/^([^?#]*)([?#][\s\S]*)?$/);
      if (!split[1]) return all;
      let sourceTarget;
      try { sourceTarget = resolve(dirname(sourcePath), decodeURIComponent(split[1])); }
      catch { throw new Error(`Invalid local link in ${relative(root, sourcePath)}: ${target}`); }
      const linked = posix(relative(dirname(outputPath), relocated(sourceTarget))) || '.';
      const rewritten = linked + (split[2] ?? '');
      return before + (parsed[1] ? `<${rewritten}>` : rewritten) + (parsed[3] ?? '') + after;
    });
  }
  const output = new Map(), techniques = [];
  for (const child of children) {
    const { source, destination } = locations.get(child.id);
    const files = [];
    for (const name of await filesAt(source)) {
      if (name.endsWith('/SKILL.md')) throw new Error(`${child.id}: nested SKILL.md would be registered as another skill.`);
      const target = name === 'SKILL.md' ? 'REFERENCE.md' : name;
      const original = await readFile(join(source, name));
      let content = original;
      if (name.endsWith('.md')) {
        let body = original.toString('utf8');
        if (name === 'SKILL.md') {
          if (!/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.test(body)) throw new Error(`${child.id}: missing instruction frontmatter.`);
          if (!body.split(/\r?\n/).includes(licenseNotice)) throw new Error(`${child.id}: missing standalone license links.`);
          body = body.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '');
          body = `<!-- Generated technique reference. Edit ${child.path}/SKILL.md and run npm run bundle:sync. -->\n\n${body.trimStart()}`;
        }
        content = Buffer.from(rewriteLinks(body, join(source, name), join(destination, target)));
      }
      const outputName = `techniques/${child.id}/${target}`;
      output.set(outputName, content);
      files.push({ path: target, sha256: hash(content), source: name, sourceSha256: hash(original) });
    }
    if (!files.some(file => file.path === 'REFERENCE.md')) throw new Error(`${child.id}: SKILL.md is required.`);
    techniques.push({ id: child.id, version: child.version, entry: `techniques/${child.id}/REFERENCE.md`, files });
  }
  for (const [name, content] of licenses) output.set(name, content);
  output.set('manifest.json', Buffer.from(JSON.stringify({ schemaVersion: 1, catalogDigest: hash(JSON.stringify(catalog)), techniques }, null, 2) + '\n'));
  return { resources, output, standalone: [...locations.values()].map(({ source }) => source), licenses };
}

export async function syncMasterResources({ root = repository, check = false } = {}) {
  const { resources, output, standalone, licenses } = await buildMasterResources(root);
  const differences = [];
  for (const directory of standalone) {
    for (const [name, expected] of licenses) {
      const path = join(directory, standaloneName(name));
      if (!check) {
        const existing = await lstat(path).catch(error => {
          if (error.code !== 'ENOENT') throw error;
        });
        if (existing && !existing.isFile()) throw new Error(`Not an ordinary license file: ${path}`);
        await writeFile(path, expected);
        continue;
      }
      const label = posix(relative(root, path));
      try {
        if (!(await lstat(path)).isFile() || !(await readFile(path)).equals(expected)) differences.push(`stale: ${label}`);
      } catch (error) {
        if (error.code === 'ENOENT') differences.push(`missing: ${label}`);
        else throw error;
      }
    }
  }
  if (check) {
    for (const [name, expected] of output) {
      try {
        if (!(await readFile(join(resources, name))).equals(expected)) differences.push(`stale: ${name}`);
      } catch (error) {
        if (error.code === 'ENOENT') differences.push(`missing: ${name}`);
        else throw error;
      }
    }
    try {
      for (const name of await filesAt(join(resources, 'techniques'), '', false)) {
        if (!output.has(`techniques/${name}`)) differences.push(`unexpected: techniques/${name}`);
      }
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (differences.length) throw new Error(`Director resource bundle is stale; run npm run bundle:sync.\n${differences.join('\n')}`);
  } else {
    // This subtree is generated and has a single authoring source in skills/*.
    await rm(join(resources, 'techniques'), { recursive: true, force: true });
    for (const [name, content] of output) {
      await mkdir(dirname(join(resources, name)), { recursive: true });
      await writeFile(join(resources, name), content);
    }
  }
  return { files: output.size, bytes: [...output.values()].reduce((total, content) => total + content.length, 0) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--check') || args.length > 1) {
    process.stderr.write('Usage: node tools/sync-master-resources.mjs [--check]\n');
    process.exitCode = 1;
  } else {
    syncMasterResources({ check: args.includes('--check') }).then(result => {
      process.stdout.write(`${args.includes('--check') ? 'Verified' : 'Synchronized'} ${result.files} director resource files (${result.bytes} bytes).\n`);
    }).catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
  }
}
