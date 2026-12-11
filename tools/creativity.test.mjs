import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { Script, createContext } from 'node:vm';
import { PRODUCTS, validateCandidate, sampleScene, renderCandidate, svgFrame } from '../tests/creativity/renderer.mjs';
import { AXES, POLICY, loadCanvas, extractFeatures, compareFeatures, analyzeCandidates, validateReview } from './creative-metrics.mjs';
import { evaluate, htmlReport, contactSheet } from './check-creativity.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureDir = join(root, 'tests/creativity/candidates');
const candidates = await Promise.all(PRODUCTS.map(async product => JSON.parse(await readFile(join(fixtureDir, `${product}.json`), 'utf8'))));
const canvas = loadCanvas();
function reportViewer(html) {
  const elements = new Map();
  for (const id of ['timeline', 'neutral', 'play', 'speed', 'mode', 'mode-note', 'time', ...PRODUCTS.map((_, i) => `shot-${i}`)]) {
    elements.set(id, { value: id === 'speed' ? '1' : id === 'mode' ? 'native' : '0', checked: false, textContent: '', handlers: {}, attributes: {},
      addEventListener(event, fn) { this.handlers[event] = fn; }, setAttribute(key, value) { this.attributes[key] = value; } });
  }
  PRODUCTS.forEach((_, i) => elements.set(`canvas-${i}`, canvas.createCanvas(320, 180)));
  let tick;
  new Script(html.match(/<script>([\s\S]*)<\/script>/)[1]).runInContext(createContext({
    document: { getElementById: id => elements.get(id) }, requestAnimationFrame: fn => { tick = fn; },
  }));
  return { get: id => elements.get(id), frame: now => tick(now),
    fire(id, event, value) { const element = elements.get(id); if (value !== undefined) element.value = value; element.handlers[event](); } };
}

async function unequalDurationViewer() {
  const studies = structuredClone(candidates);
  studies[0].duration /= 2;
  for (const shot of studies[0].shots) { shot.start /= 2; shot.end /= 2; }
  studies.forEach(validateCandidate);
  const rendererSource = await readFile(join(root, 'tests/creativity/renderer.mjs'), 'utf8');
  const report = { automatic: { pairs: [], pass: true }, human: { status: 'pending', errors: [] }, suiteKind: 'candidate-evaluation' };
  return reportViewer(htmlReport(report, studies, rendererSource));
}
const original = extractFeatures(candidates[0], canvas);
const copy = () => { const candidate = structuredClone(candidates[0]); candidate.product = PRODUCTS[1]; candidate.title = 'Different study'; return candidate; };
const compare = candidate => compareFeatures(original, extractFeatures(candidate, canvas));
const allElements = candidate => candidate.shots.flatMap(shot => shot.elements);
const zeroVisualDistance = pair => {
  for (const axis of AXES.filter(axis => axis !== 'narrative')) assert.equal(pair.distances[axis], 0, axis);
};

test('three abstract motion studies pass every pair despite an identical palette and font', () => {
  assert.equal(new Set(candidates.map(c => JSON.stringify(c.palette))).size, 1);
  assert.equal(new Set(candidates.map(c => c.fontFamily)).size, 1);
  const report = analyzeCandidates(candidates, canvas);
  assert.equal(report.automatic.pairs.length, 3);
  assert.equal(report.automatic.pass, true, JSON.stringify(report.automatic.pairs));
  for (const pair of report.automatic.pairs) assert(pair.measuredDifferentAxes.length >= 3);
});

test('study-title substitution is rejected', () => {
  const pair = compare(copy());
  assert.equal(pair.pass, false);
  assert(Math.abs(pair.reuse.sharedCoverage - 1) < 1e-12);
  for (const axis of AXES) assert.equal(pair.distances[axis], 0);
});

test('palette, typeface, typography size and wording cannot earn difference points', () => {
  const candidate = copy();
  candidate.palette = { background: '#ffffff', foreground: '#ff0033', accent: '#00ffcc' };
  candidate.fontFamily = 'Unrelated Serif';
  for (const element of allElements(candidate)) if (element.shape === 'text') {
    element.text = 'A replacement headline with entirely different words'; element.fontSize = 0.09;
  }
  const pair = compare(candidate);
  assert.equal(pair.pass, false);
  for (const axis of AXES) assert.equal(pair.distances[axis], 0);
});

test('renaming objects and inventing editorial labels cannot bypass rendered evidence', () => {
  const candidate = copy();
  candidate.shots.forEach((shot, i) => {
    shot.id = `new-shot-${i}`; shot.purpose = 'Completely different written rationale';
    shot.beat = ['invitation', 'obstacle', 'resolution', 'question'][i % 4];
    shot.elements.forEach((element, j) => { element.id = `fresh-${i}-${j}`; });
  });
  const pair = compare(candidate);
  assert(pair.distances.narrative > POLICY.thresholds.narrative);
  zeroVisualDistance(pair);
  assert.equal(pair.pass, false);
});

test('uniform global speed change is the same structure and normalized rhythm', () => {
  const candidate = copy(); candidate.duration *= 2;
  candidate.shots.forEach(shot => { shot.start *= 2; shot.end *= 2; });
  const pair = compare(candidate);
  assert.equal(pair.pass, false);
  for (const axis of AXES) assert.equal(pair.distances[axis], 0);
});

test('reordering existing shots is caught by duration-weighted unordered reuse', () => {
  const candidate = copy(); candidate.shots.reverse();
  let cursor = 0;
  candidate.shots.forEach(shot => { const length = shot.end - shot.start; shot.start = cursor; shot.end = cursor = Number((cursor + length).toFixed(9)); });
  const pair = compare(candidate);
  assert.equal(pair.pass, false);
  assert(Math.abs(pair.reuse.sharedCoverage - 1) < 1e-12);
  assert(pair.failures.some(message => message.includes('reuse')));
});

test('one changed shot cannot conceal a copied body', () => {
  const candidate = copy();
  const shortest = candidate.shots.reduce((a, b) => a.end - a.start < b.end - b.start ? a : b);
  shortest.beat = 'invitation';
  shortest.elements = [{ id: 'changed', shape: 'ellipse', x: 0.38, y: 0.20, w: 0.24, h: 0.60, fill: true }];
  const pair = compare(candidate);
  assert.equal(pair.pass, false);
  assert(pair.reuse.sharedCoverage >= 0.65);
});

test('subtle decorative particles and offscreen geometry do not create diversity', () => {
  const candidate = copy();
  for (const shot of candidate.shots) {
    shot.elements.push({ id: 'offscreen', shape: 'rect', x: 2, y: 2, w: 0.5, h: 0.5, fill: true });
    for (let i = 0; i < 8; i++) shot.elements.push({ id: `particle-${i}`, shape: 'ellipse', x: 0.02 + i * 0.11, y: 0.94, w: 0.009, h: 0.009, fill: true,
      keyframes: [{ at: 0, opacity: 0.01 }, { at: 1, opacity: 0.01, x: 0.04 + i * 0.11 }] });
  }
  const pair = compare(candidate);
  assert.equal(pair.pass, false);
  zeroVisualDistance(pair);
});

test('small geometry jitter remains a reused structure', () => {
  const candidate = copy();
  allElements(candidate).forEach((element, i) => {
    const dx = i % 2 ? 0.002 : -0.002, dy = i % 3 ? 0.001 : -0.001;
    element.x += dx; element.y += dy;
    for (const frame of element.keyframes ?? []) {
      if (frame.x !== undefined) frame.x += dx;
      if (frame.y !== undefined) frame.y += dy;
    }
  });
  const pair = compare(candidate);
  assert.equal(pair.pass, false);
  assert(pair.reuse.sharedCoverage >= 0.65);
});

test('decorative noise plus narrative relabeling cannot manufacture a third passing axis', () => {
  const candidate = copy();
  let seed = 123;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  for (const shot of candidate.shots) {
    shot.beat = 'invitation';
    for (let i = 0; i < 80; i++) {
      const x = random(), y = random();
      shot.elements.push({ id: `decor-${i}`, shape: 'rect', x, y, w: 0.014, h: 0.014, fill: true,
        keyframes: [{ at: 0, x, y }, { at: 0.5, x: x + (random() - 0.5) * 0.06, y: y + (random() - 0.5) * 0.06 },
          { at: 1, x: x + (random() - 0.5) * 0.06, y: y + (random() - 0.5) * 0.06 }] });
    }
  }
  const pair = compare(candidate);
  assert(pair.distances.narrative >= POLICY.thresholds.narrative);
  assert.equal(pair.pass, false);
  assert(pair.measuredDifferentAxes.length < 3);
});

test('one distinct film cannot hide the other two being copies', () => {
  const report = analyzeCandidates([candidates[0], copy(), candidates[2]], canvas);
  assert.equal(report.automatic.pass, false);
  assert.equal(report.automatic.pairs.find(pair => pair.products.includes(PRODUCTS[0]) && pair.products.includes(PRODUCTS[1])).pass, false);
});

test('numeric camera movement is measured from the transform that draws the pixels', () => {
  const candidate = copy();
  for (const shot of candidate.shots) shot.camera.to = { x: 0.70, y: 0.44, zoom: 1.8, rotation: 0.3 };
  const pair = compare(candidate);
  assert(pair.distances.camera >= POLICY.thresholds.camera);
  assert(pair.distances.composition > 0);
  assert.equal(pair.distances.narrative, 0);
});

test('a blank or text-only work is invalid rather than maximally different', () => {
  const blank = copy();
  for (const element of allElements(blank)) element.keyframes = [{ at: 0, opacity: 0 }, { at: 1, opacity: 0 }];
  assert.throws(() => extractFeatures(blank, canvas), /visible non-text geometry/);
  const textOnly = copy();
  textOnly.shots.forEach(shot => { shot.elements = shot.elements.filter(element => element.shape === 'text'); });
  assert.throws(() => extractFeatures(textOnly, canvas), /non-text geometry/);
});

test('black-on-black and near-invisible ordinary films fail a separate visibility gate', () => {
  for (const ink of ['#000000', '#090909']) {
    const candidate = copy();
    candidate.palette = { background: '#000000', foreground: ink, accent: ink };
    assert.throws(() => extractFeatures(candidate, canvas), /visible contrast/);
  }
});

test('incomplete or malformed timelines fail closed', () => {
  const changes = [
    c => { c.duration = 0; }, c => { c.duration = Infinity; }, c => { c.shots = []; },
    c => { c.shots[0].start = 0.1; }, c => { c.shots[1].start -= 0.1; },
    c => { c.shots[0].start = 1e-9; }, c => { c.shots[1].start += 1e-9; },
    c => { c.shots.at(-1).end -= 0.1; }, c => { c.shots[0].end = c.shots[0].start; },
    c => { c.shots[0].camera.from.zoom = NaN; }, c => { c.shots[0].camera.to.zoom = 0; },
    c => { c.shots[1].id = c.shots[0].id; }, c => { c.shots[0].elements[0].x = NaN; },
    c => { c.shots[0].beat = 'unique'; }, c => { delete c.shots[0].camera; },
    c => { c.shots[0].elements[0].keyframes = [{ at: 0.2 }, { at: 1 }]; },
    c => { c.shots[0].elements[0].keyframes = [{ at: 0 }, { at: 0 }, { at: 1 }]; },
  ];
  for (const change of changes) { const candidate = copy(); change(candidate); assert.throws(() => validateCandidate(candidate)); }
  assert.throws(() => analyzeCandidates(candidates.slice(1), canvas), /exactly one/);
  assert.throws(() => analyzeCandidates([candidates[0], candidates[0], candidates[2]], canvas), /duplicate/);
});

test('normal and neutral render paths share deterministic shot states, including endpoints', () => {
  const surface = canvas.createCanvas(320, 180), ctx = surface.getContext('2d');
  for (const candidate of candidates) {
    for (const seconds of [0, ...candidate.shots.map(shot => shot.end)]) {
      const normal = renderCandidate(ctx, candidate, seconds, 320, 180);
      const neutral = renderCandidate(ctx, candidate, seconds, 320, 180, { canonical: true });
      assert.deepEqual(normal, neutral);
      const first = Buffer.from(surface.data());
      renderCandidate(ctx, candidate, candidate.duration / 3, 320, 180, { canonical: true });
      renderCandidate(ctx, candidate, seconds, 320, 180, { canonical: true });
      assert(first.equals(Buffer.from(surface.data())));
      assert(svgFrame(candidate, seconds, 320, 180).startsWith('<svg'));
      assert.equal(sampleScene(candidate, seconds).shot.id, normal.shot.id);
    }
  }
});

test('nested SVG frames crop transformed geometry to the same viewport as Canvas', async () => {
  const frame = svgFrame(candidates[1], 7, 280, 158).replace('<svg ', '<svg x="60" y="50" ');
  const document = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280"><rect width="400" height="280" fill="#000"/>${frame}</svg>`;
  const image = await canvas.loadImage(Buffer.from(document));
  const surface = canvas.createCanvas(400, 280), ctx = surface.getContext('2d');
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, 400, 280).data;
  for (let y = 0; y < 280; y++) for (let x = 0; x < 400; x++) {
    if (x >= 60 && x < 340 && y >= 50 && y < 208) continue;
    assert.equal(pixels[(y * 400 + x) * 4], 0, `Geometry leaked outside the frame at ${x},${y}`);
  }
});

test('report keeps a missing visual review pending and escapes candidate text in HTML', async () => {
  const { report, candidates: sorted, rendererSource } = await evaluate({ candidates: fixtureDir });
  assert.equal(report.human.status, 'pending'); assert.equal(report.accepted, false);
  const evil = structuredClone(sorted); evil[0].title = '</script><script>alert(1)</script>';
  const html = htmlReport(report, evil, rendererSource);
  assert(!html.includes(evil[0].title));
  assert.equal([...html.matchAll(/<script>/g)].length, 1);
  const viewer = reportViewer(html);
  assert.match(viewer.get('shot-0').textContent, /^0.00 s/);
  viewer.fire('timeline', 'input', '500');
  assert.match(viewer.get('shot-1').textContent, /^9.00 s/);
  viewer.get('neutral').checked = true; viewer.fire('neutral', 'change');
  viewer.fire('play', 'click'); viewer.frame(1000); viewer.frame(1500);
  assert(Number(viewer.get('timeline').value) > 500);
  assert.equal(viewer.get('play').textContent, 'Pause');
  assert(contactSheet(sorted, { canonical: true }).includes('Neutral geometry'));
});

test('report plays unequal durations at native speed, holds the short ending and replays', async () => {
  const viewer = await unequalDurationViewer();
  assert.equal(viewer.get('timeline').attributes['aria-label'], 'Shared elapsed time');
  assert.match(viewer.get('mode-note').textContent, /original speed/);
  viewer.fire('play', 'click'); viewer.frame(0); viewer.frame(4500);
  for (let i = 0; i < 3; i++) assert.match(viewer.get(`shot-${i}`).textContent, /^4.50 s/);
  assert.equal(viewer.get('time').textContent, '4.50 / 18.00 s');
  viewer.frame(9000);
  const finalFrame = viewer.get('canvas-0').toBuffer('image/png');
  assert.match(viewer.get('shot-0').textContent, /Ended — holding final frame/);
  assert.doesNotMatch(viewer.get('shot-1').textContent, /Ended/);
  viewer.frame(13500);
  assert.match(viewer.get('shot-0').textContent, /^9.00 s/);
  assert.deepEqual(viewer.get('canvas-0').toBuffer('image/png'), finalFrame);
  assert.match(viewer.get('shot-1').textContent, /^13.50 s/);
  viewer.frame(18000); viewer.frame(25000);
  assert.equal(viewer.get('timeline').value, 1000);
  for (let i = 0; i < 3; i++) assert.match(viewer.get(`shot-${i}`).textContent, /Ended/);
  assert.equal(viewer.get('play').textContent, 'Replay together');
  viewer.fire('play', 'click');
  assert.equal(viewer.get('timeline').value, 0);
  assert.doesNotMatch(viewer.get('shot-0').textContent, /Ended/);
  viewer.frame(30000); viewer.frame(31000);
  assert.match(viewer.get('shot-0').textContent, /^1.00 s/);
});

test('report pause, seeks and rate changes preserve the clock; diagnostic mode is explicit', async () => {
  const viewer = await unequalDurationViewer();
  viewer.fire('play', 'click'); viewer.frame(0); viewer.frame(4500);
  viewer.fire('play', 'click'); viewer.frame(15000);
  assert.match(viewer.get('shot-0').textContent, /^4.50 s/);
  viewer.fire('play', 'click'); viewer.frame(30000); viewer.frame(31000);
  assert.match(viewer.get('shot-0').textContent, /^5.50 s/);
  viewer.fire('timeline', 'input', '250'); viewer.frame(40000); viewer.frame(41000);
  assert.match(viewer.get('shot-0').textContent, /^5.50 s/);
  assert.equal(viewer.get('play').textContent, 'Pause');
  viewer.fire('speed', 'change', '0.5'); viewer.frame(50000); viewer.frame(51000);
  assert.match(viewer.get('shot-0').textContent, /^6.00 s/);
  viewer.fire('timeline', 'input', '1000'); viewer.frame(60000);
  assert.equal(viewer.get('play').textContent, 'Replay together');
  viewer.fire('timeline', 'input', '250'); viewer.frame(61000);
  assert.match(viewer.get('shot-0').textContent, /^4.50 s/);
  assert.equal(viewer.get('play').textContent, 'Play together');
  viewer.fire('play', 'click');
  viewer.fire('mode', 'change', 'normalized');
  assert.equal(viewer.get('play').textContent, 'Play together');
  assert.equal(viewer.get('timeline').value, 0);
  assert.equal(viewer.get('timeline').attributes['aria-label'], 'Shared relative progress');
  assert.match(viewer.get('mode-note').textContent, /Diagnostic only.*stretches shorter films/);
  viewer.fire('speed', 'change', '1');
  viewer.fire('play', 'click'); viewer.frame(70000); viewer.frame(74500);
  assert.match(viewer.get('shot-0').textContent, /^2.25 s/);
  assert.match(viewer.get('shot-1').textContent, /^4.50 s/);
  assert.equal(viewer.get('time').textContent, '25%');
  viewer.fire('timeline', 'input', '500');
  assert.match(viewer.get('shot-0').textContent, /^4.50 s/);
  assert.match(viewer.get('shot-1').textContent, /^9.00 s/);
  viewer.fire('mode', 'change', 'native'); viewer.frame(80000);
  assert.equal(viewer.get('play').textContent, 'Play together');
  assert.match(viewer.get('shot-0').textContent, /^0.00 s/);
  assert.equal(viewer.get('time').textContent, '0.00 / 18.00 s');
});

test('visual review requires current digests, all pairs, study gates and timestamped reasons', async () => {
  const { report } = await evaluate({ candidates: fixtureDir });
  const review = JSON.parse(await readFile(join(root, 'tests/creativity/review-template.json'), 'utf8'));
  assert.equal(validateReview(review, report, candidates).pass, false);
  Object.assign(review, { candidateDigest: report.candidateDigest, rendererDigest: report.rendererDigest, reviewer: 'Test-only synthetic reviewer', reviewedAt: '2026-12-08T00:00:00Z' });
  for (const item of Object.values(review.products)) Object.assign(item, { accurate: true, readable: true, productSpecific: true, notes: 'Synthetic validation input; never published as a real review.' });
  for (const pair of review.pairs) for (const axis of AXES) {
    pair.scores[axis] = axis === 'camera' ? 0 : 4;
    pair.evidence[axis] = { left: [1], right: [2], reason: 'Synthetic schema-validation evidence.' };
  }
  assert.equal(validateReview(review, report, candidates).pass, true);
  for (const mutate of [r => { r.candidateDigest = 'stale'; }, r => { r.rendererDigest = 'stale'; }, r => { r.products[PRODUCTS[1]].readable = false; },
    r => { r.pairs[0].scores.narrative = 2; }, r => { r.pairs[0].evidence.rhythm.left = [Infinity]; },
    r => { r.pairs[0].evidence.rhythm.right = [18]; }, r => { r.pairs[0].evidence.camera.reason = ''; },
    r => { r.pairs[1] = r.pairs[0]; }, r => { r.pairs.pop(); }]) {
    const invalid = structuredClone(review); mutate(invalid); assert.equal(validateReview(invalid, report, candidates).pass, false);
  }
});

test('CLI emits actionable nonzero status for invalid input and duplicate structures', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'creative-regression-'));
  const command = args => spawnSync(process.execPath, [join(root, 'tools/check-creativity.mjs'), ...args], { encoding: 'utf8' });
  try {
    assert.equal(command(['--unknown']).status, 2);
    for (const product of PRODUCTS) { const candidate = copy(); candidate.product = product; await writeFile(join(dir, `${product}.json`), JSON.stringify(candidate)); }
    const output = command(['--candidates', dir, '--output', join(dir, 'report')]);
    assert.equal(output.status, 1, output.stderr);
    const report = JSON.parse(await readFile(join(dir, 'report/report.json'), 'utf8'));
    assert.equal(report.automatic.pass, false); assert.equal(report.human.status, 'pending');
    await writeFile(join(dir, `${PRODUCTS[0]}.json`), '{ invalid json');
    assert.equal(command(['--candidates', dir, '--output', join(dir, 'report')]).status, 2);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('editing candidate source invalidates the review identity even for unchanged pixels', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'creative-digest-'));
  try {
    for (const product of PRODUCTS) await writeFile(join(dir, `${product}.json`), await readFile(join(fixtureDir, `${product}.json`)));
    const before = await evaluate({ candidates: dir });
    const changed = structuredClone(candidates[0]); changed.title = 'Revised study title';
    await writeFile(join(dir, `${PRODUCTS[0]}.json`), JSON.stringify(changed));
    const after = await evaluate({ candidates: dir });
    assert.notEqual(before.report.candidateDigest, after.report.candidateDigest);
    assert.equal(before.report.rendererDigest, after.report.rendererDigest);
    assert.deepEqual(before.report.automatic, after.report.automatic);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
