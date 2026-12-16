import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, writeFileSync, lstatSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, resolve } from 'node:path';

const root = process.env.XDG_CACHE_HOME || join(homedir(), '.cache');
const cache = join(root, 'motion-skills', 'astra');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const maxSize = 1024 * 1024;
const safe = p => typeof p === 'string' && p.split('/').every(s =>
  s && s !== '.' && s !== '..' && !/[\\:\x00-\x1f\x7f]/.test(s));

export function sourceUrl({repo, rev}, path, raw = false) {
  if (!safe(repo) || repo.split('/').length !== 2 || !/^[\w.-]+\/[\w.-]+$/.test(repo) ||
      !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(rev) || !safe(path)) throw Error('Invalid source pin or path.');
  const base = raw ? 'https://raw.githubusercontent.com/' + repo : 'https://github.com/' + repo + '/blob';
  return base + '/' + rev + '/' + path.split('/').map(encodeURIComponent).join('/');
}

// Only the pinned text is cached. A hit is verified again before every use.
export async function readSource(source, path, digest, {offline = false, request = fetch} = {}) {
  const url = sourceUrl(source, path, true);
  if (!/^[a-f0-9]{64}$/.test(digest)) throw Error('Invalid digest.');
  const local = join(cache, digest);
  function validate(bytes) {
    if (bytes.length > maxSize || hash(bytes) !== digest || bytes.includes(0))
      throw Error('Source integrity check failed for ' + path);
    return new TextDecoder('utf-8', {fatal:true, ignoreBOM:true}).decode(bytes);
  }
  try {
    const info = lstatSync(local);
    if (!info.isFile() || info.size > maxSize) throw Error('Invalid cache entry for ' + path);
    return validate(readFileSync(local));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  if (offline) throw Error('Offline cache miss for ' + path + '. Run without --offline once.');
  const res = await request(url, {redirect:'error', signal:AbortSignal.timeout(25000)});
  if (!res.ok) throw Error('HTTP ' + res.status + ' for ' + url);
  let length = 0;
  const chunks = [];
  for await (const bytes of res.body) {
    length += bytes.length;
    if (length > maxSize) throw Error('Oversized file ' + path);
    chunks.push(bytes);
  }
  const data = Buffer.concat(chunks);
  const text = validate(data);
  mkdirSync(cache, {recursive:true, mode:0o700});
  try { writeFileSync(local, data, {flag:'wx', mode:0o600}); }
  catch (e) { if (e.code !== 'EEXIST') throw e; }
  return text;
}

export async function makeCity(source, folder, scene = 'street', options = {}) {
  const spec = JSON.parse(readFileSync(new URL('../references/astra/city-files.json', import.meta.url)));
  if (!['street','harbour','village'].includes(scene) || !folder) throw Error('Use city NEW_DIR [street|harbour|village].');
  const dest = resolve(folder);
  try { lstatSync(dest); throw Error('Choose a new folder. Path already exists.'); }
  catch (e) { if (e.code !== 'ENOENT') throw e; }
  // The village supplies its own steam module. Resolve the override before writing.
  const files = new Map([...spec.common, ...spec[scene]].map(([name, ...data]) => [name, data]));
  const entries = [...files];
  const contents = [];
  for (let i=0; i<entries.length; i+=4) {
    await Promise.all(entries.slice(i,i+4).map(async ([name,[path,digest]]) => {
      if (!safe(name)) throw Error('Invalid project filename.');
      let text = await readSource(source, path, digest, options);
      if (name === 'render_pass.py') {
        if (!text.includes('eval(v_)')) throw Error('Recheck the render override parser.');
        text = 'import ast\n' + text.replace('eval(v_)','ast.literal_eval(v_)');
      }
      if (name.endsWith('.sh')) text = text.replaceAll('"$BLENDER" -b ', '"$BLENDER" -noaudio -b ');
      if (name === 'env.sh') {
        text += '\nif [ -z "$OIDN_LIB" ] && [ -f /usr/lib/libOpenImageDenoise.so ]; then export OIDN_LIB=/usr/lib/libOpenImageDenoise.so; fi\n';
      }
      contents.push([name,text]);
    }));
  }
  if (scene === 'street') {
    // The wide upstream camera shows the edges of the starter block.
    const entry = contents.find(([name]) => name === 'shot.json');
    const settings = JSON.parse(entry[1]);
    settings.modules = ['avenue'];
    settings.lens = 52;
    settings.camera_keys = [
      {at:0, loc:[-21,14,132], look:[4,139,0]},
      {at:1, loc:[13,84,96], look:[3,215,0]}
    ];
    entry[1] = JSON.stringify(settings, null, 2) + '\n';
    contents.push(['assets/avenue.py',readFileSync(new URL('./city/avenue.py',import.meta.url), 'utf8')]);
    contents.push(['MOTION-SKILLS-LICENSE',readFileSync(new URL('../resources/LICENSE',import.meta.url), 'utf8')]);
  }
  const cfg = JSON.parse(contents.find(([name]) => name === 'shot.json')[1]);
  if (!cfg.modules.every(m => files.has('assets/' + m + '.py') || (scene==='street' && m==='avenue')))
    throw Error('Incomplete project manifest.');
  mkdirSync(dest, {mode:0o700});
  for (const folder of ['out','qa','render','textures','refs']) mkdirSync(join(dest, folder));
  for (const [name, text] of contents) {
    const file = join(dest, name);
    mkdirSync(dirname(file), {recursive:true});
    writeFileSync(file, text, {flag:'wx'});
    if (name.endsWith('.sh')) chmodSync(file, 0o700);
  }
  const modules = cfg.modules.join(',');
  const notice = [
    'Cinematic City Blender · ' + scene,
    'https://github.com/' + source.repo + '/tree/' + source.rev,
    'Original authors and terms in LICENSE. Adapted for Motion Skills.',
    'Selected text sources only. The shot template replaces the Manhattan scene.',
    'Render overrides use literals. Headless Blender skips audio. env.sh checks system OIDN.',
    ...(scene==='street' ? ['Motion Skills adds assets/avenue.py, a 52 mm travelling shot and two moving vehicles. See MOTION-SKILLS-LICENSE.'] : []),
    'Review scripts before running them. These examples are for camera and light tests.',
    'From this new directory, generate textures and inspect the composition first.',
    "python3 -B -c 'from lib.textures import ALL; [f(768) for f in ALL]'",
    'For production maps, run python3 lib/textures.py and rebuild the scene.',
    './preview.sh ' + modules + ' out/proof.png --frame 1 --w 960 --spp 8',
    'Check the midpoint and last frame before a full render. Replace the example blocking.',
    './assemble.sh cinematic_city.blend',
    'Read the master skill for creative direction, private sources and audience review.'
  ].join('\n');
  writeFileSync(join(dest,'MOTION.txt'), notice+'\n', {flag:'wx'});
  return {dest, scene, files:contents.length, frames:cfg.frames, fps:cfg.fps, modules:cfg.modules,
    source:source.repo, rev:source.rev, next:notice, executed:false};
}
