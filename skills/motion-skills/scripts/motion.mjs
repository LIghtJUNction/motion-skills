#!/usr/bin/env node
import { copyFileSync, constants, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { buildSongbook } from './songbook.mjs';
import { review } from './audience-review.mjs';
import { reviewFootage } from './footage.mjs';
import { searchCommons } from './source.mjs';
import { normalize, records, root } from './collection.mjs';

const help = `Motion Skills · Node 20+
  astra COMMAND              Route video briefs, read pinned skills, or create a Blender city project
  find [words] [--json]      Match names, aliases, examples and filenames
  source TYPE words          Search Commons for video, audio or image metadata (online, JSON)
  review new                 Print a private audience review template
  review card FILE.json      Check timestamped observations and viewing scope
  review demo-new FILM.mp4   Bind private demonstration notes to a local MP4
  review demo FILM.mp4 FILE  Check observations, picture and caption timing
  review pairs PAIRS.json    Compare hidden-count predictions with public counts
  review study FILE [MIN]    Check public signals across unseen authors (JSON or -)
  review fit BALLOT.json ... Compare human preferences across held-out films
  footage check FILE.json    Screen and rank local footage without recording it
  footage record FILE.json   Remember only the originals in a locked cut
  show ID [--json]           List editable assets, scripts and notes
  ssmcp [OPTIONS]            Render a type and signal study with video-shell (Python, Skia)
  instruments COMMAND        List, play, compare or export instruments (Python, NumPy, SciPy)
  songs BOOK.json NEW_DIR    Check toplines, export guide scores, LRC and a listening ballot
  board NEW.html             Browse local files without a server
  get ID NEW.svg             Copy the main vector
  get ID FILE NEW_FILE       Copy an asset or script listed by show
  demo score|foley|vfx DIR   Render stems, timed effects or six composite frames
  demo umbra DIR [--draft]   Render a film with Python, NumPy, SciPy, g++ and FFmpeg
Use a new path for each output.`;

function item(id) {
  if (!id) throw new Error('Supply a technique ID.');
  return records(id)[0];
}

function asset(row, name) {
  if (![...row.assets, ...row.scripts].includes(name)) throw new Error('Choose a listed asset or script.');
  return join(row.package_root, name);
}

function board() {
  const esc = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const link = path => esc(pathToFileURL(path).href);
  const cards = records().map(row => {
    const vector = asset(row, row.preview);
    const src = link(vector);
    const artwork = readFileSync(vector, 'utf8').replaceAll('{{TITLE}}', 'Motion')
      .replaceAll('{{CAPTION}}', esc(row.name)).replaceAll('{{ITEM}}', 'A');
    const thumbnail = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artwork);
    const extra = [...row.assets, ...row.scripts, ...row.notes].map(name =>
      `<a href="${link(join(row.package_root, name))}">${esc(name)}</a>`).join('\n');
    return `<article data-kind="${esc(row.kind)}" data-key="${esc(row.keywords)}">
      <a href="${src}"><img loading="lazy" src="${thumbnail}" alt="${esc(row.name)}"></a>
      <h2>${esc(row.zh)}<small>${esc(row.name)}</small></h2><p>${esc(row.example)}</p>
      <footer><a href="${src}" download="${esc(row.id)}.svg">↓ SVG</a><a href="${link(row.path)}">参考 / Reference</a></footer>
      <details><summary>${esc(row.id)}</summary>${extra}</details>
    </article>`;
  });
  return readFileSync(join(root, 'assets/board.html'), 'utf8').replace('<!-- items -->', () => cards.join('\n'));
}

function demo(name, dir, draft) {
  const run = (...args) => execFileSync(process.execPath, args, { stdio: 'inherit' });
  switch (name) {
    case 'foley':
      return run(asset(item('motion-sound-design'), 'scripts/sound-smoke.cjs'), dir);
    case 'score': {
      const score = item('motion-soundtrack');
      mkdirSync(dir);
      const file = join(dir, 'score.json');
      copyFileSync(asset(score, 'assets/score.example.json'), file, constants.COPYFILE_EXCL);
      return run(asset(score, 'scripts/render-score.mjs'), file, join(dir, 'score'));
    }
    case 'vfx':
      mkdirSync(dir);
      return run(join(root, 'scripts/vfx-compositing/smoke.mjs'), dir);
    case 'umbra':
      return run(join(root, 'assets/umbra/render.mjs'), dir, ...draft);
    default: throw new Error(help);
  }
}

async function main([command, ...args]) {
  if (!command || ['-h', '--help'].includes(command)) return console.log(help);
  if (command === 'astra' || (command === 'show' && args[0]?.startsWith('astra:'))) {
    const { astra } = await import('./astra.mjs');
    return astra(command === 'astra' ? args : ['show', args[0].slice(6), ...args.slice(1)]);
  }
  if (command === 'review') {
    if (args[0] === 'demo-new' || args[0] === 'demo') {
      const { demo } = await import('./demo-review.mjs');
      return console.log(JSON.stringify(await demo(args), null, 2));
    }
    return console.log(JSON.stringify(review(args), null, 2));
  }
  if (command === 'ssmcp') {
    execFileSync('python3', ['-B', join(root, 'scripts/ssmcp_promo.py'), ...args], { stdio: 'inherit' });
    return;
  }
  if (command === 'instruments') {
    execFileSync('python3', ['-B', join(root, 'scripts/instruments.py'), ...args], { stdio: 'inherit' });
    return;
  }
  if (command === 'songs' && args.length === 2) {
    const review = buildSongbook(...args);
    console.log(join(resolve(args[1]), 'index.html'));
    if (review.compare.length) console.log('Compare these hooks (track, seconds):', JSON.stringify(review.compare));
    return;
  }
  if (command === 'footage' && args.length === 2) {
    return console.log(JSON.stringify(await reviewFootage(...args), null, 2));
  }
  if (command === 'source') {
    const result = await searchCommons(args[0], args.slice(1));
    return console.log(JSON.stringify(result, null, 2));
  }
  const json = ['find', 'show'].includes(command) && args.at(-1) === '--json';
  if (json) args.pop();
  const [id, file, out] = args;
  // A named treatment belongs to the director, not the registered technique catalog.
  const query = normalize(args.join(' ')).replaceAll(' ', '');
  const named = ['ssmcp', 'ssmcp风格宣传片', 'ssmcpstylepromo', 'ssmcppromo'].includes(query);
  if (named && (command === 'find' || command === 'show')) {
    const row = {
      id: 'ssmcp-promo', zh: 'ssmcp风格宣传片', kind: 'treatment',
      example: '首帧介绍项目，用一个动作带出结果，最后以无旁白图解解释原理。',
      path: join(root, 'references/ssmcp-promo.md'),
      scripts: ['scripts/ssmcp_promo.py'], notes: ['references/ssmcp-promo.md'], assets: []
    };
    if (json) console.log(JSON.stringify(command === 'find' ? [row] : row));
    else console.log(row.id, '·', row.zh, '—', row.example, '\n' + row.path,
      '\nnode scripts/motion.mjs ssmcp --help');
    return;
  }
  if (command === 'find') {
    const words = normalize(args.join(' ')).split(' ');
    const rows = records().filter(r => words.every(w => r.keywords.includes(w)))
      .map(({ id, zh, example, path }) => ({ id, zh, example, path }));
    if (!rows.length && args.length) {
      const { externalFind } = await import('./astra.mjs');
      rows.push(...externalFind(args.join(' ')));
    }
    if (json) return console.log(JSON.stringify(rows));
    for (const row of rows) console.log(row.id, '·', row.zh, '—', row.example);
    if (!rows.length) console.log('No matches.');
  } else if (command === 'show' && args.length === 1) {
    const { keywords, ...row } = item(id);
    if (json) return console.log(JSON.stringify(row));
    console.log(row.name, '·', row.zh, '\n' + row.example, '\n' + row.path);
    for (const name of [...row.assets, ...row.scripts, ...row.notes]) console.log(' ', name);
  } else if (command === 'get' && [2, 3].includes(args.length)) {
    const row = item(id);
    copyFileSync(asset(row, out ? file : row.preview), out || file, constants.COPYFILE_EXCL);
    console.log(resolve(out || file));
  } else if (command === 'board' && args.length === 1 && /\.html$/i.test(id)) {
    writeFileSync(id, board(), { flag: 'wx' });
    console.log(resolve(id));
  } else if (command === 'demo' && (args.length === 2 ||
             (args.length === 3 && id === 'umbra' && out === '--draft'))) {
    demo(id, resolve(file), args.slice(2));
  } else throw new Error(help);
}

try { await main(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
