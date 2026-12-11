#!/usr/bin/env node
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeCandidates, validateReview, POLICY, AXES, loadCanvas } from './creative-metrics.mjs';
import { PRODUCTS, svgFrame } from '../tests/creativity/renderer.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const defaultCandidates = join(root, 'tests/creativity/candidates');
const hash = text => createHash('sha256').update(text).digest('hex');
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const help = `Creative diversity regression — abstract motion studies

Usage:
  npm run check:creativity
  node tools/check-creativity.mjs --candidates path/to/candidates --output dist/creativity
  node tools/check-creativity.mjs --candidates path/to/candidates --review path/to/review.json

Options:
  --candidates DIR  Three candidate JSON files (default: tests/creativity/candidates)
  --output DIR      Generated report.json, report.html and contact sheets (default: dist/creativity)
  --review FILE     Require a complete, passing visual review bound to this evaluation
  --help            Show this help

Exit codes: 0 structural gate passed (human review may remain pending),
1 structural or supplied visual review failed, 2 invalid input or execution error.
The fixed candidates test the detector. They do not rerun a model or evaluate an arbitrary MP4.
`;

function parse(args) {
  const opts = { candidates: defaultCandidates, output: join(root, 'dist/creativity') };
  for (let i = 0; i < args.length; i++) {
    if (['--help', '-h'].includes(args[i])) return { help: true };
    if (!['--candidates', '--output', '--review'].includes(args[i])) throw new Error(`Unknown option: ${args[i]}`);
    const key = args[i].slice(2), value = args[++i];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for --${key}.`);
    opts[key] = resolve(value);
  }
  return opts;
}

async function sourceFiles(dir, prefix = '') {
  const files = [];
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    if (entry.name.startsWith('.') || ['node_modules', '__pycache__'].includes(entry.name)) continue;
    const path = join(dir, entry.name), name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...await sourceFiles(path, name));
    else if (entry.isFile()) files.push([name, hash(await readFile(path))]);
  }
  return files;
}

export async function evaluate(opts) {
  const names = (await readdir(opts.candidates)).filter(name => name.endsWith('.json')).sort();
  if (names.length !== 3) throw new Error('Candidate directory must contain exactly three JSON candidate files.');
  const candidateSources = await Promise.all(names.map(async name => [name, await readFile(join(opts.candidates, name), 'utf8')]));
  const candidates = candidateSources.map(([name, source]) => {
    try { return JSON.parse(source); } catch (error) { throw new Error(`${name}: invalid JSON: ${error.message}`); }
  });
  const canvas = loadCanvas();
  const report = analyzeCandidates(candidates, canvas);
  const rendererSource = await readFile(join(root, 'tests/creativity/renderer.mjs'), 'utf8');
  const briefs = await sourceFiles(join(root, 'tests/creativity/briefs'));
  const skills = await sourceFiles(join(root, 'skills'));
  report.rendererDigest = hash(rendererSource);
  report.skillsDigest = hash(JSON.stringify(skills));
  report.candidateDigest = hash(JSON.stringify({ candidateSources, briefs, rendererSource, policy: POLICY, skillsDigest: report.skillsDigest,
    detector: await readFile(join(root, 'tools/creative-metrics.mjs'), 'utf8') }));
  report.suiteKind = resolve(opts.candidates) === defaultCandidates ? 'detector-baseline' : 'candidate-evaluation';
  report.inputs = candidateSources.map(([name]) => relative(root, join(opts.candidates, name)));
  report.generatedBy = 'node tools/check-creativity.mjs';
  report.human = opts.review ? validateReview(JSON.parse(await readFile(opts.review, 'utf8')), report, candidates)
    : { status: 'pending', pass: null, reviewer: null, errors: [] };
  report.accepted = report.automatic.pass && report.human.pass === true;
  report.status = !report.automatic.pass || report.human.pass === false ? 'failed' : report.accepted ? 'accepted' : 'structural-pass-review-pending';
  return { report, candidates: PRODUCTS.map(product => candidates.find(candidate => candidate.product === product)), rendererSource, canvas };
}

export function contactSheet(candidates, { canonical = false } = {}) {
  const width = 1200, header = 92, rowHeight = 236, cardWidth = 280, cardHeight = 158;
  const rows = candidates.map((candidate, row) => {
    const y = header + row * rowHeight;
    const frames = [0, 1 / 3, 2 / 3, 1].map((progress, col) => {
      // Sample presentation time, including single-shot studies whose motion spans the whole film.
      const seconds = candidate.duration * (0.1 + progress * 0.8);
      const frame = svgFrame(candidate, seconds, cardWidth, cardHeight, { canonical }).replace('<svg ', `<svg x="${20 + col * 296}" y="${y + 28}" `);
      return `${frame}<text x="${20 + col * 296}" y="${y + 208}" fill="#a6a6a6" font-size="12">${seconds.toFixed(2)} s</text>`;
    }).join('');
    return `<text x="20" y="${y + 10}" fill="#f3f3f3" font-size="18">${escape(candidate.title)} · illustrative study</text>${frames}`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${header + 3 * rowHeight}" viewBox="0 0 ${width} ${header + 3 * rowHeight}" role="img" aria-labelledby="title desc"><title id="title">Three abstract motion studies for structural regression</title><desc id="desc">Particle assembly, continuous contours and layered depth. Same palette and font. ${canonical ? 'Neutral view removes text and color.' : 'Authored geometric studies without application examples or measurements.'}</desc><rect width="100%" height="100%" fill="#090a0b"/><g font-family="DejaVu Sans, sans-serif"><text x="20" y="35" fill="#fafafa" font-size="24">One palette. Three motion structures.</text><text x="20" y="62" fill="#aaa" font-size="14">${canonical ? 'Neutral geometry · no text or color contributes to the structural comparison' : 'Detector fixtures · fixed examples for regression, never production templates'}</text>${rows}</g></svg>\n`;
}

export function htmlReport(report, candidates, rendererSource) {
  const rows = report.automatic.pairs.map(pair => `<tr><th>${pair.products.map(escape).join(' / ')}</th>${AXES.map(axis => `<td class="${pair.differentAxes.includes(axis) ? 'clear' : ''}">${pair.distances[axis].toFixed(3)}</td>`).join('')}<td>${Math.round(pair.reuse.sharedCoverage * 100)}%</td><td>${pair.pass ? 'Pass' : 'Fail'}</td></tr>`).join('');
  const panels = candidates.map((candidate, i) => `<article><h2>${escape(candidate.title)}</h2><canvas id="canvas-${i}" width="960" height="540" aria-label="${escape(candidate.title)} illustration"></canvas><p id="shot-${i}"></p><p class="muted">Abstract motion study; no application, measured performance or live telemetry.</p></article>`).join('');
  const failures = [...report.automatic.pairs.flatMap(pair => pair.failures.map(error => `${pair.products.join(' / ')}: ${error}`)), ...report.human.errors];
  // The renderer is local, dependency-free source; data is serialized separately and HTML-escaped.
  const browserRenderer = rendererSource.replace(/^export\s+/gm, '').replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Creative diversity evidence</title>
<style>body{margin:0;background:#0c0d0e;color:#eee;font:15px/1.6 system-ui,sans-serif}main{max-width:1440px;margin:auto;padding:36px 24px}h1{font-size:30px;letter-spacing:-.03em;margin:0}h2{font-size:17px;font-weight:500}p{max-width:100ch}.muted{color:#aaa;font-size:13px}.controls{display:flex;gap:18px;align-items:center;flex-wrap:wrap;padding:18px 0 28px}input[type=range]{flex:1;min-width:220px}button,select{background:#252729;color:#fff;border:1px solid #555;border-radius:5px;padding:8px 14px}.films{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}canvas{width:100%;height:auto;background:#000}table{border-collapse:collapse;margin:28px 0;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:10px 14px;border-bottom:1px solid #333}.clear{font-weight:750;color:#fff}code{overflow-wrap:anywhere;font-size:12px}details{margin:24px 0}.table{overflow:auto}@media(max-width:850px){.films{grid-template-columns:1fr}main{padding:22px 16px}}</style>
<main><h1>Creative diversity evidence</h1><p>Automatic structure: <strong>${report.automatic.pass ? 'passed' : 'failed'}</strong>. Visual review: <strong>${escape(report.human.status)}</strong>. Suite: ${escape(report.suiteKind)}.</p><p class="muted">The fixed examples test this detector. For a skill change, author three new candidates from the same briefs, inspect the complete playback and complete the visual review. Distances below are engineering indicators, not originality or aesthetic scores.</p>
<div class="controls"><label>Playback <select id="mode" aria-label="Playback mode"><option value="native" selected>Original timing</option><option value="normalized">Equal progress (diagnostic)</option></select></label><button id="play" type="button">Play together</button><input id="timeline" aria-label="Shared elapsed time" type="range" min="0" max="1000" value="0"><output id="time">0.00 s</output><label><input type="checkbox" id="neutral"> Neutral geometry</label><label>Clock rate <select id="speed" aria-label="Clock rate"><option value="0.5">0.5×</option><option value="1" selected>1×</option></select></label></div><p id="mode-note" class="muted"></p><section class="films">${panels}</section>
<div class="table"><table><caption>Pairwise distance, 0 = same, 1 = most different. Bold cells clear their threshold.</caption><thead><tr><th>Pair</th>${AXES.map(axis => `<th>${escape(axis)}<br><span class="muted">≥ ${POLICY.thresholds[axis].toFixed(2)}</span></th>`).join('')}<th>Shot reuse</th><th>Structure</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>Every pair needs at least ${POLICY.minimumMeasuredAxes} of the four measured axes above threshold, including rendered composition or shape structure. Narrative annotations are reported for review and never supply a passing vote. Shared shot coverage ≥ ${POLICY.maximumReusedDuration * 100}% fails even when shots are reordered. Text, color, font and prose labels do not add visual difference.</p>
${failures.length ? `<h2>Findings</h2><ul>${failures.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}
<h2>Visual review</h2><p>Score narrative, composition, visual language, camera and rhythm from 0–4 for all three pairs. Each pair needs ≥15/20, narrative ≥3 and two other axes ≥3. Attach timestamps from both films and a reason to every score. Independently approve each study's fidelity to its brief, readability and specific geometric construction. The legacy productSpecific field records that brief-specific check. A shared static camera may score zero; stronger differences must carry the pair.</p><p class="muted">Full anchors and the editable review form are in docs/creative-diversity.md and tests/creativity/review-template.json. No review is pre-approved.</p>
<details><summary>Evidence identity and machine report</summary><p>candidateDigest <code>${report.candidateDigest}</code></p><p>rendererDigest <code>${report.rendererDigest}</code></p><pre style="white-space:pre-wrap">${escape(JSON.stringify(report, null, 2))}</pre></details></main>
<script>${browserRenderer}
const candidates = ${json(candidates)};
const slider = document.getElementById('timeline'), neutral = document.getElementById('neutral');
const play = document.getElementById('play'), speed = document.getElementById('speed'), mode = document.getElementById('mode');
const longest = Math.max(...candidates.map(c => c.duration));
let running = false, progress = 0, previous = null;
function draw() {
  const normalized = mode.value === 'normalized';
  candidates.forEach((candidate, i) => {
    const canvas = document.getElementById('canvas-' + i);
    const seconds = normalized ? progress * candidate.duration : Math.min(progress * longest, candidate.duration);
    const sample = renderCandidate(canvas.getContext('2d'), candidate, seconds, canvas.width, canvas.height, {canonical:neutral.checked});
    document.getElementById('shot-' + i).textContent = seconds.toFixed(2) + ' s · ' + sample.shot.beat + ' · ' + sample.shot.purpose + (seconds === candidate.duration ? ' · Ended — holding final frame' : '');
  });
  slider.value = Math.round(progress * 1000);
  slider.setAttribute('aria-label', normalized ? 'Shared relative progress' : 'Shared elapsed time');
  const time = normalized ? Math.round(progress * 100) + '%' : (progress * longest).toFixed(2) + ' / ' + longest.toFixed(2) + ' s';
  slider.setAttribute('aria-valuetext', time); document.getElementById('time').textContent = time;
  document.getElementById('mode-note').textContent = normalized
    ? 'Diagnostic only: equal progress stretches shorter films to the longest duration. Judge rhythm using Original timing at 1×. Switching playback mode pauses and restarts all films.'
    : 'At 1×, every film plays at its original speed. Shorter films hold their final frame. Switching playback mode pauses and restarts all films.';
  play.textContent = running ? 'Pause' : progress === 1 ? 'Replay together' : 'Play together';
}
play.addEventListener('click', () => {running = !running; if (progress === 1) progress = 0; previous = null; draw();});
slider.addEventListener('input', () => {progress = Number(slider.value) / 1000; if (progress === 1) running = false; previous = null; draw();});
mode.addEventListener('change', () => {running = false; progress = 0; previous = null; draw();});
speed.addEventListener('change', () => {previous = null;});
neutral.addEventListener('change', draw);
function tick(now) {
  if (running && previous !== null) {
    progress = Math.min(1, progress + (now - previous) / 1000 / longest * Number(speed.value));
    if (progress === 1) running = false;
    draw();
  }
  previous = now; requestAnimationFrame(tick);
}
draw(); requestAnimationFrame(tick);
</script></html>\n`;
}

export async function main(args = process.argv.slice(2)) {
  const opts = parse(args);
  if (opts.help) { process.stdout.write(help); return 0; }
  const { report, candidates, rendererSource } = await evaluate(opts);
  await mkdir(opts.output, { recursive: true });
  await writeFile(join(opts.output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(join(opts.output, 'report.html'), htmlReport(report, candidates, rendererSource));
  await writeFile(join(opts.output, 'contact-sheet.svg'), contactSheet(candidates));
  await writeFile(join(opts.output, 'neutral-contact-sheet.svg'), contactSheet(candidates, { canonical: true }));
  for (const pair of report.automatic.pairs) process.stdout.write(`${pair.pass ? 'PASS' : 'FAIL'} ${pair.products.join(' / ')}: ${AXES.map(axis => `${axis}=${pair.distances[axis].toFixed(3)}`).join(', ')}; shared shots=${Math.round(pair.reuse.sharedCoverage * 100)}%\n`);
  process.stdout.write(`Visual review: ${report.human.status}. Report: ${relative(process.cwd(), join(opts.output, 'report.html'))}\n`);
  for (const pair of report.automatic.pairs) for (const error of pair.failures) process.stderr.write(`${pair.products.join(' / ')}: ${error}\n`);
  for (const error of report.human.errors) process.stderr.write(`${error}\n`);
  return report.automatic.pass && report.human.pass !== false ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(code => { process.exitCode = code; }).catch(error => { process.stderr.write(`Creative diversity check failed: ${error.message}\n`); process.exitCode = 2; });
}
