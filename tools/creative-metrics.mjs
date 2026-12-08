import { createRequire } from 'node:module';
import { join } from 'node:path';
import { validateCandidate, sampleScene, renderCandidate, PRODUCTS } from '../tests/creativity/renderer.mjs';

// These are regression guardrails for the included studies, not originality probabilities.
export const POLICY = Object.freeze({
  version: 1,
  width: 160,
  height: 90,
  samples: 72,
  thresholds: { narrative: 0.30, composition: 0.22, visualLanguage: 0.16, camera: 0.12, rhythm: 0.25 },
  minimumMeasuredAxes: 3,
  reusedShotDistance: 0.10,
  maximumReusedDuration: 0.65,
  minimumForeground: 0.004,
  minimumActiveFrames: 0.70,
});
export const AXES = Object.keys(POLICY.thresholds);

export function loadCanvas() {
  const require = createRequire(import.meta.url);
  try { return require('@napi-rs/canvas'); }
  catch (error) {
    if (error.code === 'MODULE_NOT_FOUND' && process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) {
      return require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas'));
    }
    throw new Error('Canvas is unavailable; run npm ci.', { cause: error });
  }
}

const clamp = x => Math.max(0, Math.min(1, x));
const sum = xs => xs.reduce((a, b) => a + b, 0);
const mean = xs => xs.length ? sum(xs) / xs.length : 0;
const distribution = xs => { const n = sum(xs); return n ? xs.map(x => x / n) : xs.map(() => 0); };
const l1 = (a, b) => sum(a.map((v, i) => Math.abs(v - b[i])));
const tv = (a, b) => clamp(l1(a, b) / 2);

// Use the rendered monochrome geometry. Text, palette and font never enter this function.
export function describePixels(rgba, width, height) {
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i++) mask[i] = rgba[i * 4] >= 64 ? 1 : 0;
  const layout = Array(32).fill(0), sizes = Array(5).fill(0), aspects = Array(3).fill(0);
  let foreground = 0, horizontal = 0, vertical = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x, value = mask[index];
      if (value) { foreground++; layout[Math.min(3, Math.floor(y * 4 / height)) * 8 + Math.min(7, Math.floor(x * 8 / width))]++; }
      if (x && value !== mask[index - 1]) horizontal++;
      if (y && value !== mask[index - width]) vertical++;
    }
  }
  const visited = new Uint8Array(mask.length), queue = new Int32Array(mask.length);
  let components = 0, largest = 0;
  for (let first = 0; first < mask.length; first++) {
    if (!mask[first] || visited[first]) continue;
    let head = 0, tail = 1, area = 0;
    let left = width, right = 0, top = height, bottom = 0;
    queue[0] = first; visited[first] = 1;
    while (head < tail) {
      const index = queue[head++], x = index % width, y = Math.floor(index / width);
      area++; left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
      for (const next of [x ? index - 1 : -1, x + 1 < width ? index + 1 : -1, y ? index - width : -1, y + 1 < height ? index + width : -1]) {
        if (next >= 0 && mask[next] && !visited[next]) { visited[next] = 1; queue[tail++] = next; }
      }
    }
    // Subpixel specks carry almost no structural meaning at the diagnostic resolution.
    if (area < 4) continue;
    components++; largest = Math.max(largest, area);
    sizes[area < 16 ? 0 : area < 64 ? 1 : area < 256 ? 2 : area < 1024 ? 3 : 4] += area;
    const aspect = ((right - left + 1) / width) / ((bottom - top + 1) / height);
    aspects[aspect < 0.67 ? 0 : aspect > 1.5 ? 2 : 1] += area;
  }
  return {
    mask,
    layout: distribution(layout),
    foreground: foreground / mask.length,
    language: {
      sizes: distribution(sizes), aspects: distribution(aspects),
      components: Math.min(components, 40) / 40,
      largest: foreground ? largest / foreground : 0,
      edgeDensity: foreground ? clamp((horizontal + vertical) / (foreground * 2)) : 0,
      orientation: horizontal + vertical ? horizontal / (horizontal + vertical) : 0,
    },
  };
}

function languageDistance(a, b) {
  return 0.35 * tv(a.sizes, b.sizes) + 0.20 * tv(a.aspects, b.aspects)
    + 0.15 * Math.abs(a.components - b.components) + 0.10 * Math.abs(a.largest - b.largest)
    + 0.10 * Math.abs(a.edgeDensity - b.edgeDensity) + 0.10 * Math.abs(a.orientation - b.orientation);
}
function layoutDistance(a, b) {
  return 0.85 * tv(a.layout, b.layout) + 0.15 * clamp(Math.abs(a.foreground - b.foreground) / Math.max(0.03, a.foreground, b.foreground));
}
function pixelChange(a, b) {
  let different = 0;
  for (let i = 0; i < a.length; i++) different += a[i] !== b[i] ? 1 : 0;
  return different / a.length;
}
function editDistance(a, b) {
  let row = b.map((_, i) => i + 1); row.unshift(0);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++) next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + (a[i] === b[j] ? 0 : 1)));
    row = next;
  }
  return row[b.length] / Math.max(a.length, b.length, 1);
}
function cameraDistance(a, b) {
  const angle = Math.atan2(Math.sin(a.rotation - b.rotation), Math.cos(a.rotation - b.rotation));
  return clamp(Math.sqrt(((a.x - b.x) / 0.5) ** 2 + ((a.y - b.y) / 0.5) ** 2
    + (Math.log2(a.zoom / b.zoom) / 2) ** 2 + (angle / Math.PI) ** 2) / 2);
}
function binEvents(events, bins = 12) {
  const result = Array(bins).fill(0);
  for (const event of events) result[Math.min(bins - 1, Math.floor(event.at * bins))] += event.weight;
  return distribution(result);
}

export function extractFeatures(candidate, canvasApi = loadCanvas()) {
  validateCandidate(candidate);
  const { width, height, samples } = POLICY;
  const canvas = canvasApi.createCanvas(width, height), ctx = canvas.getContext('2d');
  const geometry = { ...candidate, shots: candidate.shots.map(shot => ({ ...shot, elements: shot.elements.filter(element => element.shape !== 'text') })) };
  const hex = candidate.palette.background.slice(1);
  const fullHex = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
  const background = [0, 2, 4].map(index => parseInt(fullHex.slice(index, index + 2), 16));
  function frame(seconds) {
    ctx.reset(); renderCandidate(ctx, candidate, seconds, width, height, { canonical: true });
    return describePixels(ctx.getImageData(0, 0, width, height).data, width, height);
  }
  const frames = [], cameras = [], motion = [], visible = [];
  for (let i = 0; i < samples; i++) {
    const seconds = candidate.duration * (i + 0.5) / samples;
    const next = frame(seconds);
    if (i) motion.push({ at: i / samples, weight: pixelChange(frames[i - 1].mask, next.mask) });
    frames.push(next); cameras.push(sampleScene(candidate, seconds).camera);
    // Visibility is a validity gate only. Color differences never contribute distance.
    ctx.reset(); renderCandidate(ctx, geometry, seconds, width, height);
    const rgba = ctx.getImageData(0, 0, width, height).data;
    let count = 0;
    for (let p = 0; p < rgba.length; p += 4) {
      if (Math.max(...background.map((value, i) => Math.abs(rgba[p + i] - value))) >= 24) count++;
    }
    visible.push(count / (width * height));
  }
  const averageForeground = mean(frames.map(frame => frame.foreground));
  const activeFrames = frames.filter(frame => frame.foreground >= POLICY.minimumForeground).length / frames.length;
  if (averageForeground < POLICY.minimumForeground || activeFrames < POLICY.minimumActiveFrames) {
    throw new Error(`${candidate.product}: too little visible non-text geometry for a structural comparison.`);
  }
  const visibleFrames = visible.filter(fraction => fraction >= POLICY.minimumForeground).length / visible.length;
  if (visibleFrames < POLICY.minimumActiveFrames) throw new Error(`${candidate.product}: ordinary rendering has too little visible contrast or non-text geometry.`);
  const shots = candidate.shots.map(shot => ({
    id: shot.id, fraction: (shot.end - shot.start) / candidate.duration,
    frames: [0.12, 0.30, 0.50, 0.70, 0.88].map(t => frame(shot.start + (shot.end - shot.start) * t)),
  }));
  const beats = candidate.shots.map(shot => shot.beat).filter((beat, i, all) => i === 0 || beat !== all[i - 1]);
  return {
    product: candidate.product, duration: candidate.duration, frames, cameras, shots, beats,
    motion: binEvents(motion),
    cuts: binEvents(candidate.shots.slice(1).map(shot => ({ at: shot.start / candidate.duration, weight: 1 }))),
    activity: { averageForeground, activeFrames, visibleFrames, meanFrameChange: mean(motion.map(event => event.weight)) },
  };
}

function reuse(a, b) {
  const distances = a.shots.map(left => b.shots.map(right => mean(left.frames.map((frame, i) =>
    0.75 * layoutDistance(frame, right.frames[i]) + 0.25 * languageDistance(frame.language, right.frames[i].language)))));
  const left = a.shots.map((shot, i) => {
    const distance = Math.min(...distances[i]), index = distances[i].indexOf(distance);
    return { shot: shot.id, match: b.shots[index].id, distance, fraction: shot.fraction };
  });
  const right = b.shots.map((shot, j) => {
    const column = distances.map(row => row[j]), distance = Math.min(...column), index = column.indexOf(distance);
    return { shot: shot.id, match: a.shots[index].id, distance, fraction: shot.fraction };
  });
  const coverage = matches => sum(matches.filter(match => match.distance < POLICY.reusedShotDistance).map(match => match.fraction));
  return { leftCoverage: coverage(left), rightCoverage: coverage(right), sharedCoverage: Math.min(coverage(left), coverage(right)), matches: { left, right } };
}

export function compareFeatures(a, b) {
  const distances = {
    narrative: editDistance(a.beats, b.beats),
    composition: mean(a.frames.map((frame, i) => layoutDistance(frame, b.frames[i]))),
    visualLanguage: mean(a.frames.map((frame, i) => languageDistance(frame.language, b.frames[i].language))),
    camera: mean(a.cameras.map((camera, i) => cameraDistance(camera, b.cameras[i]))),
    rhythm: 0.65 * tv(a.motion, b.motion) + 0.35 * tv(a.cuts, b.cuts),
  };
  const differentAxes = AXES.filter(axis => distances[axis] >= POLICY.thresholds[axis]);
  // Editorial annotations are evidence for the reviewer, never an automatic passing vote.
  const measuredDifferentAxes = differentAxes.filter(axis => axis !== 'narrative');
  const reused = reuse(a, b), failures = [];
  if (measuredDifferentAxes.length < POLICY.minimumMeasuredAxes) failures.push(`Only ${measuredDifferentAxes.length}/4 measured axes clear their material-difference thresholds; need ${POLICY.minimumMeasuredAxes}. Narrative labels cannot supply a passing vote.`);
  if (!differentAxes.includes('composition') && !differentAxes.includes('visualLanguage')) failures.push('No material change in rendered layout or shape structure.');
  if (reused.sharedCoverage >= POLICY.maximumReusedDuration) failures.push('Most of both timelines reuse the same rendered shot structures, even after allowing shot reordering.');
  return { products: [a.product, b.product], distances, differentAxes, measuredDifferentAxes, reuse: reused, pass: failures.length === 0, failures };
}

export function analyzeCandidates(candidates, canvasApi = loadCanvas()) {
  if (!Array.isArray(candidates) || candidates.length !== PRODUCTS.length) throw new Error(`Supply exactly one candidate for each study: ${PRODUCTS.join(', ')}.`);
  const ids = candidates.map(candidate => candidate?.product);
  if (new Set(ids).size !== PRODUCTS.length || PRODUCTS.some(product => !ids.includes(product))) throw new Error('Missing, duplicate or unknown study in candidate suite.');
  const features = PRODUCTS.map(product => extractFeatures(candidates.find(candidate => candidate.product === product), canvasApi));
  const pairs = [];
  for (let i = 0; i < features.length; i++) for (let j = i + 1; j < features.length; j++) pairs.push(compareFeatures(features[i], features[j]));
  return {
    schemaVersion: 1, policy: POLICY,
    automatic: { pass: pairs.every(pair => pair.pass), pairs },
    products: features.map(feature => ({ product: feature.product, duration: feature.duration, beats: feature.beats, shots: feature.shots.length, activity: feature.activity })),
    scope: 'Structural diversity of these rendered candidates. Narrative is a declared beat-sequence proxy; fidelity to the study brief and creative quality require visual review. The product/products field names are retained for schema compatibility.',
  };
}

export function validateReview(review, report, candidates) {
  const errors = [];
  const require = (condition, message) => { if (!condition) errors.push(message); };
  require(review?.schemaVersion === 1, 'Review schemaVersion must be 1.');
  require(review?.candidateDigest === report.candidateDigest, 'Review candidateDigest is missing or stale.');
  require(review?.rendererDigest === report.rendererDigest, 'Review rendererDigest is missing or stale.');
  require(typeof review?.reviewer === 'string' && review.reviewer.trim().length > 0, 'Name the reviewer.');
  require(typeof review?.reviewedAt === 'string' && Number.isFinite(Date.parse(review.reviewedAt)), 'Supply a valid reviewedAt timestamp.');
  for (const product of PRODUCTS) {
    const item = review?.products?.[product];
    for (const key of ['accurate', 'readable', 'productSpecific']) require(item?.[key] === true, `${product}: ${key} must be explicitly approved.`);
    require(typeof item?.notes === 'string' && item.notes.trim().length > 0, `${product}: add evidence for fidelity to the study brief.`);
  }
  require(Array.isArray(review?.pairs) && review.pairs.length === report.automatic.pairs.length, 'Review every study pair exactly once.');
  const seen = new Set();
  for (const pair of Array.isArray(review?.pairs) ? review.pairs : []) {
    if (!Array.isArray(pair.products) || pair.products.length !== 2 || pair.products[0] === pair.products[1] || pair.products.some(product => !PRODUCTS.includes(product))) {
      errors.push('Invalid products in reviewed pair.'); continue;
    }
    const key = [...pair.products].sort().join('/');
    require(!seen.has(key), `Duplicate reviewed pair: ${key}.`); seen.add(key);
    const scores = AXES.map(axis => pair.scores?.[axis]);
    require(scores.every(score => Number.isInteger(score) && score >= 0 && score <= 4), `${key}: all five scores must be integers from 0 to 4.`);
    require(sum(scores) >= 15 && pair.scores?.narrative >= 3 && AXES.filter(axis => axis !== 'narrative' && pair.scores?.[axis] >= 3).length >= 2,
      `${key}: need total >=15/20, narrative >=3, and at least two other axes >=3.`);
    for (const axis of AXES) {
      const evidence = pair.evidence?.[axis];
      require(typeof evidence?.reason === 'string' && evidence.reason.trim().length > 0, `${key}/${axis}: explain the score, including any intentionally shared design choice.`);
      for (const [side, product] of [['left', pair.products[0]], ['right', pair.products[1]]]) {
        const timestamps = evidence?.[side], duration = candidates.find(candidate => candidate.product === product).duration;
        require(Array.isArray(timestamps) && timestamps.length > 0 && timestamps.every(t => Number.isFinite(t) && t >= 0 && t < duration), `${key}/${axis}: ${side} needs in-range timestamps.`);
      }
    }
  }
  for (const pair of report.automatic.pairs) require(seen.has([...pair.products].sort().join('/')), `Missing review of ${pair.products.join(' / ')}.`);
  return { status: errors.length ? 'failed' : 'passed', pass: errors.length === 0, reviewer: review?.reviewer ?? null, errors };
}
