#!/usr/bin/env node
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, dirname, join, relative, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
function check(condition, message) { if (!condition) errors.push(message); }
function inside(path) { return path === root || path.startsWith(root + sep); }
async function exists(path) { try { return await stat(path); } catch { return null; } }
async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || ['node_modules', 'dist', 'renders', 'coverage'].includes(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

async function main() {
  let catalog;
  try { catalog = JSON.parse(await readFile(join(root, 'catalog.json'), 'utf8')); }
  catch (error) { throw new Error(`Cannot read catalog.json: ${error.message}`); }
  check(catalog.schema_version === 1, 'catalog.schema_version must equal 1.');
  check(typeof catalog.name === 'string' && catalog.name.trim(), 'catalog.name is required.');
  check(Array.isArray(catalog.skills) && catalog.skills.length > 0, 'catalog.skills must contain at least one skill.');
  const seen = new Set();
  const styleOwners = new Map();
  for (const entry of catalog.skills || []) {
    const id = entry.id || '(missing id)';
    check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id), `Invalid skill id: ${id}`);
    check(!seen.has(id), `Duplicate skill id: ${id}`); seen.add(id);
    for (const key of ['name', 'description', 'path', 'preview']) check(typeof entry[key] === 'string' && entry[key].trim(), `${id}: ${key} is required.`);
    check(/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/.test(entry.version || ''), `${id}: version must be a semantic version.`);
    check(Array.isArray(entry.tags) && entry.tags.every(tag => typeof tag === 'string'), `${id}: tags must be a string array.`);
    if (entry.style_aliases !== undefined) {
      check(entry.kind === 'visual' && Array.isArray(entry.style_aliases) &&
        entry.style_aliases.every(alias => typeof alias === 'string' && alias.trim()),
      `${id}: style_aliases must be nonempty strings on a visual package.`);
    }
    if (entry.kind === 'visual') {
      const aliases = [entry.id, entry.name, ...(Array.isArray(entry.style_aliases) ? entry.style_aliases : [])];
      for (const alias of aliases.filter(value => typeof value === 'string')) {
        const key = alias.normalize('NFKC').trim().toLowerCase().replace(/[\s_]+/g, '-');
        const owner = styleOwners.get(key);
        check(!owner || owner === id, `${id}: style alias ${alias} also selects ${owner}.`);
        styleOwners.set(key, id);
      }
    }
    check(['orchestrator', 'visual', 'audio', 'delivery', 'authoring'].includes(entry.kind), `${id}: kind must describe its production role.`);
    check(Array.isArray(entry.routing?.goals) && entry.routing.goals.every(goal => typeof goal === 'string' && goal), `${id}: routing.goals must be a string array.`);
    check(Array.isArray(entry.routing?.requires_any) && entry.routing.requires_any.every(group => Array.isArray(group) && group.length > 0 && group.every(type => typeof type === 'string' && type)), `${id}: routing.requires_any must contain nonempty alternative asset groups.`);
    const roles = entry.kind === 'visual' ? ['primary', 'support'] : entry.kind === 'audio' ? ['audio'] : entry.kind === 'delivery' ? ['delivery'] : entry.kind === 'authoring' ? ['author'] : ['director'];
    check(roles.includes(entry.routing?.role), `${id}: routing.role disagrees with kind.`);
    if (entry.routing?.primary_goals !== undefined) {
      check(entry.kind === 'visual' && entry.routing.role === 'support' &&
        Array.isArray(entry.routing.primary_goals) && entry.routing.primary_goals.length > 0 &&
        entry.routing.primary_goals.every(goal => entry.routing.goals?.includes(goal)),
      `${id}: primary_goals must name registered goals on a supporting visual package.`);
    }
    check(entry.path === `skills/${id}`, `${id}: path must equal skills/${id}.`);
    const dir = resolve(root, entry.path || '');
    if (!inside(dir) || entry.path !== `skills/${id}`) continue;
    const skillFile = join(dir, 'SKILL.md');
    if (!await exists(skillFile)) { errors.push(`${id}: SKILL.md is missing.`); continue; }
    const skill = await readFile(skillFile, 'utf8');
    const frontmatter = skill.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
    check(Boolean(frontmatter), `${id}: YAML frontmatter is missing.`);
    if (frontmatter) {
      const name = frontmatter.match(/^name:\s*['"]?([^'"\r\n]+)['"]?\s*$/m)?.[1]?.trim();
      check(name === id, `${id}: frontmatter name must match the directory id.`);
      check(/^description:\s*\S/m.test(frontmatter), `${id}: frontmatter description is missing.`);
    }
    check(skill.split('\n').length <= 500, `${id}: SKILL.md exceeds 500 lines; move details to references.`);
    const agentFile = join(dir, 'agents', 'openai.yaml');
    if (await exists(agentFile)) {
      const agent = await readFile(agentFile, 'utf8');
      const short = agent.match(/^  short_description: "(.+)"$/m)?.[1];
      check(Boolean(short) && short.length >= 25 && short.length <= 64, `${id}: short_description must contain 25–64 characters.`);
      check(agent.includes(`$${id}`), `${id}: default_prompt must invoke the skill explicitly.`);
    } else errors.push(`${id}: agents/openai.yaml is missing.`);
    const preview = resolve(root, entry.preview || '');
    check(entry.preview?.startsWith(`skills/${id}/assets/templates/`) && entry.preview.endsWith('.svg'), `${id}: preview must be an SVG template in assets/templates.`);
    if (inside(preview) && await exists(preview)) {
      const svg = await readFile(preview, 'utf8');
      check(/<svg\b/.test(svg), `${id}: preview is not an SVG document.`);
      check(!/<(?:image|script|foreignObject)\b|\bon\w+\s*=|(?:href|src)\s*=\s*['"](?:https?:|data:)/i.test(svg), `${id}: template must contain authored vectors, without embedded media, scripts, or remote resources.`);
    } else errors.push(`${id}: preview does not exist.`);
    check(Boolean(await exists(join(dir, 'references'))), `${id}: references directory is missing.`);
  }
  const master = join(root, 'skills', 'motion-skills');
  try {
    const bundled = JSON.parse(await readFile(join(master, 'references', 'catalog.json'), 'utf8'));
    check(JSON.stringify(bundled) === JSON.stringify(catalog), 'Manual entry catalog is stale; run npm run catalog:sync.');
    for (const id of ['motion-skills', 'github-video-embed', 'create-motion-skill']) {
      const pkg = join(root, 'skills', id);
      const meta = await readFile(join(pkg, 'agents', 'openai.yaml'), 'utf8');
      const doc = await readFile(join(pkg, 'SKILL.md'), 'utf8');
      check(/^  allow_implicit_invocation: false$/m.test(meta), id + ': manual invocation policy is missing.');
      check(/^disable-model-invocation: true$/m.test(doc), id + ': manual invocation frontmatter is missing.');
    }
    const listed = JSON.parse(execFileSync(process.execPath, [join(master, 'scripts', 'list-skills.mjs')], { encoding: 'utf8' }));
    const childIds = (catalog.skills || []).filter(item => item.id !== 'motion-skills').map(item => item.id);
    check(JSON.stringify(listed.map(item => item.id)) === JSON.stringify(childIds) && listed.every(item => item.installed),
      'Manual entry point must discover every registered child in the checkout.');
  } catch (error) { errors.push('Manual entry point validation failed: ' + error.message); }
  const skillDir = join(root, 'skills');
  if (await exists(skillDir)) {
    for (const entry of await readdir(skillDir, { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) check(seen.has(entry.name), `Skill directory is absent from catalog: ${entry.name}`);
    }
  }
  for (const name of ['README.md', 'LICENSE', 'package.json']) check(Boolean(await exists(join(root, name))), `Root ${name} is missing.`);
  const files = await walk(root);
  for (const file of files.filter(file => file.includes(`${sep}assets${sep}templates${sep}`) && extname(file) === '.svg')) {
    const svg = await readFile(file, 'utf8');
    const label = relative(root, file);
    check(!/<(?:image|script|foreignObject)\b|\bon\w+\s*=|@import|@font-face/i.test(svg), `${label}: only authored vector elements and local system fonts are allowed.`);
    check(!/https?:\/\//i.test(svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')), `${label}: template must not contain external URLs.`);
    for (const match of svg.matchAll(/url\(([^)]+)\)/gi)) {
      check(match[1].trim().replace(/^['"]|['"]$/g, '').startsWith('#'), `${label}: only local fragment filter references are allowed.`);
    }
    for (const match of svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)) {
      check(/^\{\{(?:TITLE|CAPTION|ITEM)\}\}$/.test(match[1].trim()), `${label}: visible text must be a generic template placeholder.`);
    }
  }
  for (const file of files.filter(file => extname(file) === '.md')) {
    const text = await readFile(file, 'utf8');
    for (const match of text.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
      let target = match[1].trim().replace(/^<|>$/g, '').split(/\s+["']/)[0];
      if (!target || /^(?:[a-z]+:|#|\/\/)/i.test(target)) continue;
      target = target.split('#')[0].split('?')[0];
      if (!target) continue;
      try { target = decodeURIComponent(target); } catch { /* Report the literal path. */ }
      const path = resolve(dirname(file), target);
      check(inside(path) && Boolean(await exists(path)), `${relative(root, file)}: broken local link ${match[1]}`);
    }
  }
  let tracked = [];
  try { tracked = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean); }
  catch { errors.push('Validation must run in the repository checkout.'); }
  const generatedMedia = /\.(?:mp4|mov|mkv|webm|wav|mp3|flac|zip|tar\.gz|png|jpe?g|gif|webp|avif|jar|dex|class)$/i;
  for (const path of tracked) check(!generatedMedia.test(path), `Generated or raster media must stay outside Git: ${path}`);
  if (errors.length) {
    process.stderr.write(`Validation failed (${errors.length}):\n${errors.map(error => `- ${error}`).join('\n')}\n`);
    process.exitCode = 1;
  } else process.stdout.write(`Validated ${seen.size} skills, catalog, template vectors, local links, and Git media hygiene.\n`);
}

main().catch(error => { process.stderr.write(`Validation failed: ${error.message}\n`); process.exitCode = 1; });
