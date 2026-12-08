/** Open Possibilities — one intent, independent techniques, an authored result.
 * All geometry, lighting and camera state are evaluated at absolute time.
 * No pre-rendered material plates or stock scene sequence are used.
 */
import { readFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { shotAt } from '../skills/fable-promo/scripts/match-cut.mjs';
import { makeLattice } from '../skills/cinematic-point-cloud/scripts/point-cloud.mjs';
import { scanState } from '../skills/causal-scan-trace/scripts/scan-trace.mjs';
import { waveAt } from '../skills/reactive-icon-field/scripts/reactive-field.mjs';
import { drawText } from '../skills/soft-type-reveals/scripts/type-motion.mjs';

const require = createRequire(import.meta.url);
let native;
try { native = require('@napi-rs/canvas'); }
catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND' || !process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  native = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas'));
}
const { createCanvas } = native;
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assetDir = resolve(process.env.PROMO_ASSET_DIR || join(root, 'dist/promo-assets'));
let geometry;
try { geometry = JSON.parse(await readFile(join(assetDir, 'geometry.json'), 'utf8')); }
catch (error) { throw new Error('Build the authored geometry first: python3 tools/promo-materials.py --output dist/promo-assets', { cause: error }); }
if (geometry.schemaVersion !== 2 || !geometry.routes?.every(route => route.length === 385) || geometry.knot?.length !== 385) throw new Error('Unexpected promo geometry schema. Rebuild the authored assets.');

export const DURATION = 24;
export const SHOTS = [
  { id: 'intent', start: 0, end: 3 },
  { id: 'route', start: 3, end: 5.8 },
  { id: 'type', start: 5.8, end: 7.8 },
  { id: 'points', start: 7.8, end: 9.4 },
  { id: 'planes', start: 9.4, end: 10.7 },
  { id: 'weave', start: 10.7, end: 12 },
  { id: 'inside', start: 12, end: 13.2 },
  { id: 'author', start: 13.2, end: 16.2 },
  { id: 'review', start: 16.2, end: 19 },
  { id: 'resolve', start: 19, end: 24 },
];
const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, u) => a + (b - a) * u;
const ease = value => { const u = clamp(value); return u * u * (3 - 2 * u); };
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (a, s) => a.map(x => x * s);
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / Math.max(1e-8, Math.hypot(...a)));
const blend = (a, b, u) => a.map((x, i) => mix(x, b[i], u));
const hash = i => { let n = Math.imul(i ^ 0x5b217, 0x45d9f3b); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
const material = geometry.materials;
const lattice = makeLattice(34, 94);
const faces = [];

function sample(points, u, loop = false) {
  const progress = loop ? ((u % 1) + 1) % 1 : clamp(u);
  const f = progress * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f));
  return blend(points[i], points[i + 1], f - i);
}
export function compositionPoint(u, revision = 0) {
  const p = sample(geometry.knot, u, true);
  const wrapped = ((u % 1) + 1) % 1, separation = Math.abs(wrapped - .16);
  const distance = Math.min(separation, 1 - separation);
  const pull = Math.exp(-((distance / .105) ** 2)) * revision;
  return [p[0] + .8 * pull, p[1] + .75 * pull, p[2] + .35 * pull];
}
const knot = compositionPoint;
function route(u, lane) { return sample(geometry.routes[lane], u); }
function frameAt(fn, u) {
  const center = fn(u), tangent = norm(sub(fn(u + .001), fn(u - .001)));
  let normal = norm(cross(tangent, [0, 0, 1]));
  if (Math.hypot(...normal) < .5) normal = norm(cross(tangent, [0, 1, 0]));
  return { center, tangent, normal, binormal: norm(cross(tangent, normal)) };
}
function camera({ yaw = 0, pitch = .22, radius = 8.2, target = [0, 0, 0], screen = [960, 610], focal = 1350, roll = 0 } = {}) {
  const position = add(target, [Math.sin(yaw) * Math.cos(pitch) * radius, Math.sin(pitch) * radius, Math.cos(yaw) * Math.cos(pitch) * radius]);
  const forward = norm(sub(target, position)), right = norm(cross(forward, [0, 1, 0])), up = norm(cross(right, forward));
  return { position, forward, right, up, screen, focal, roll };
}
function project(point, cam) {
  const relative = sub(point, cam.position), depth = dot(relative, cam.forward);
  if (depth < .25) return null;
  const x = dot(relative, cam.right), y = -dot(relative, cam.up), c = Math.cos(cam.roll), s = Math.sin(cam.roll);
  return { x: cam.screen[0] + (x * c - y * s) * cam.focal / depth, y: cam.screen[1] + (x * s + y * c) * cam.focal / depth, depth, size: cam.focal / depth };
}
const key = norm([-2, 4, 5]), fill = norm([4, 0, 2]), rim = norm([-1, 1, -4]);
function shade(normal, center, cam, mat, alpha = 1) {
  const view = norm(sub(cam.position, center));
  let n = normal;
  if (dot(n, view) < 0) n = mul(n, -1);
  const diffuse = mix(.43, .18, mat.metal) + .46 * Math.max(0, dot(n, key)) + .18 * Math.max(0, dot(n, fill));
  const specular = Math.max(0, dot(n, norm(add(key, view)))) ** mat.gloss;
  const fresnel = (1 - Math.abs(dot(n, view))) ** 2;
  const strip = Math.exp(-(((dot(n, norm([.25, .35, 1])) - .58) / .13) ** 2)) * mat.metal;
  const back = Math.max(0, dot(n, rim)) ** 3;
  const colors = mat.color.map((base, i) => Math.round(clamp(base * diffuse + specular * 170 + fresnel * [58, 75, 84][i] + strip * [92, 90, 82][i] + back * [40, 23, 11][i], 0, 255)));
  return { rgb: colors, alpha };
}
function surfaceMesh(fn, cam, { width = .26, thickness = .075, twist = 0, phase = 0, mat = material.silver, start = 0, end = 1, alpha = 1, segments = 112, sides = 14 } = {}) {
  const rows = [];
  for (let i = 0; i <= segments; i++) {
    const u = mix(start, end, i / segments), f = frameAt(fn, u), angle = twist * u * TAU + phase;
    const n = add(mul(f.normal, Math.cos(angle)), mul(f.binormal, Math.sin(angle)));
    const b = add(mul(f.normal, -Math.sin(angle)), mul(f.binormal, Math.cos(angle)));
    const row = [];
    for (let j = 0; j < sides; j++) {
      const v = j / sides * TAU;
      const point = add(f.center, add(mul(n, Math.cos(v) * width), mul(b, Math.sin(v) * thickness)));
      const normal = norm(add(mul(n, Math.cos(v) / width), mul(b, Math.sin(v) / thickness)));
      row.push({ point, normal, color: shade(normal, point, cam, mat, alpha) });
    }
    rows.push(row);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const next = (j + 1) % sides, corners = [rows[i][j], rows[i + 1][j], rows[i + 1][next], rows[i][next]], vertices = corners.map(c => c.point);
    const projected = vertices.map(v => project(v, cam));
    if (projected.some(p => !p)) continue;
    for (const triangle of [[0, 1, 2], [0, 2, 3]]) {
      faces.push({ points: triangle.map(j => projected[j]), colors: triangle.map(j => corners[j].color), depth: triangle.reduce((sum, j) => sum + projected[j].depth / 3, 0) });
    }
  }
}
function flushFaces(ctx) {
  faces.sort((a, b) => b.depth - a.depth);
  const luminance = c => c.rgb[0] * .2126 + c.rgb[1] * .7152 + c.rgb[2] * .0722;
  const css = c => `rgba(${c.rgb.join(',')},${c.alpha})`;
  for (const face of faces) {
    const [a, b, c] = face.points, levels = face.colors.map(luminance);
    const dx1 = b.x - a.x, dy1 = b.y - a.y, dx2 = c.x - a.x, dy2 = c.y - a.y;
    const determinant = dx1 * dy2 - dx2 * dy1;
    let paint = css(face.colors[0]);
    if (Math.abs(determinant) > 1e-6) {
      const gx = ((levels[1] - levels[0]) * dy2 - (levels[2] - levels[0]) * dy1) / determinant;
      const gy = (dx1 * (levels[2] - levels[0]) - dx2 * (levels[1] - levels[0])) / determinant;
      const magnitude = gx * gx + gy * gy, low = Math.min(...levels), high = Math.max(...levels);
      if (magnitude > 1e-7 && high - low > .01) {
        const from = (low - levels[0]) / magnitude, to = (high - levels[0]) / magnitude;
        const gradient = ctx.createLinearGradient(a.x + gx * from, a.y + gy * from, a.x + gx * to, a.y + gy * to);
        gradient.addColorStop(0, css(face.colors[levels.indexOf(low)])); gradient.addColorStop(1, css(face.colors[levels.indexOf(high)])); paint = gradient;
      }
    }
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = paint; ctx.lineWidth = .35; ctx.fill(); ctx.stroke();
  }
  faces.length = 0;
}
function line3(ctx, points, cam, color, width = 1, alpha = 1, glow = 0) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  let started = false; ctx.beginPath();
  for (const point of points) { const p = project(point, cam); if (!p) { started = false; continue; } if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y); }
  ctx.stroke(); ctx.restore();
}
function curvePoints(fn, start = 0, end = 1, count = 160) { return Array.from({ length: count }, (_, i) => fn(mix(start, end, i / (count - 1)))); }
function bead(ctx, world, cam, color = '#ffc18a', radius = .055, glow = true) {
  const p = project(world, cam); if (!p) return;
  const r = Math.max(2, radius * p.size), gradient = ctx.createRadialGradient(p.x - r * .3, p.y - r * .4, r * .04, p.x, p.y, r);
  gradient.addColorStop(0, '#fffcef'); gradient.addColorStop(.3, color); gradient.addColorStop(1, '#aa481f');
  ctx.save(); if (glow) { ctx.shadowColor = color; ctx.shadowBlur = 24; }
  ctx.fillStyle = gradient; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); ctx.restore();
}
function backdrop(ctx, light = true, hue = null) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, hue || (light ? '#f3f0e9' : '#111a23')); g.addColorStop(1, light ? '#e2dfd5' : '#03080d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function shadow(ctx, x = 960, y = 899, width = 560, alpha = .15) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .12);
  const g = ctx.createRadialGradient(0, 0, width * .15, 0, 0, width); g.addColorStop(0, `rgba(29,35,37,${alpha})`); g.addColorStop(1, 'rgba(29,35,37,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, width, 0, TAU); ctx.fill(); ctx.restore();
}
function caption(ctx, eyebrow, title, t, start, { light = true, x = 132, y = 116, size = 40 } = {}) {
  ctx.save(); ctx.textAlign = 'left'; ctx.fillStyle = light ? '#686b65' : '#a1aeba'; ctx.font = '15px "DejaVu Sans Mono"'; ctx.fillText(eyebrow, x, y);
  drawText(ctx, title, x, y + 57, t, { start: start + .06, end: Infinity, enter: .23, size, weight: 400, color: light ? '#252e32' : '#eff3ef', align: 'left', offset: 8, blur: 1.3 }); ctx.restore();
}
const typeCanvas = createCanvas(900, 220), typeContext = typeCanvas.getContext('2d');
typeContext.fillStyle = '#fff'; typeContext.font = '700 184px "DejaVu Sans"'; typeContext.textAlign = 'center'; typeContext.fillText('CREATE', 450, 181);
const typePixels = typeContext.getImageData(0, 0, 900, 220).data, typePoints = [];
for (let y = 12; y < 206; y += 4) for (let x = 8; x < 892; x += 4) if (typePixels[(y * 900 + x) * 4 + 3] > 128) typePoints.push([(x - 450) / 105, (110 - y) / 105, 0]);
function glyphCloud(ctx, cam, t, morph) {
  const particles = [];
  for (let i = 0; i < typePoints.length; i++) {
    const base = typePoints[i], identity = lattice[i % lattice.length], u = identity.u, v = identity.v, f = frameAt(knot, u);
    const target = add(f.center, add(mul(f.normal, Math.cos(v * TAU) * .28), mul(f.binormal, Math.sin(v * TAU) * .28)));
    const p = blend(base, target, morph), puff = Math.sin(morph * Math.PI);
    p[2] += Math.sin(i * 2.3 + t) * puff * 1.1;
    const projected = project(p, cam); if (projected) particles.push({ ...projected, i });
  }
  particles.sort((a, b) => b.depth - a.depth);
  for (const p of particles) {
    const size = clamp(p.size * .018, 1.2, 5), bright = 145 + 95 * hash(p.i + 44);
    ctx.fillStyle = `rgb(${Math.round(bright * .92)},${Math.round(bright)},${Math.round(bright)})`; ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
  }
}
function railScene(ctx, t, current) {
  const isIntro = current.shot.id === 'intent', u = current.progress;
  backdrop(ctx, isIntro);
  if (isIntro) shadow(ctx, 1050, 830, 710, .18);
  const cam = camera(isIntro ? { yaw: mix(-1.27, -.21, ease(u)), pitch: mix(.17, .36, ease(u)), radius: mix(2.6, 7.4, ease(u)), target: [mix(-3.8, -1.6, ease(u)), 0, 0], screen: [1090, 660], focal: 1250 } : { yaw: mix(-.21, .2, ease(u)), pitch: mix(.36, .5, u), radius: 9.4, screen: [960, 640] });
  for (let lane = 0; lane < 3; lane++) surfaceMesh(x => route(x, lane), cam, { width: .095, thickness: .045, mat: lane === 1 ? material.amber : material.silver, end: isIntro ? mix(.33, 1, ease(u)) : 1, segments: 96, sides: 6 });
  flushFaces(ctx);
  const motion = isIntro ? .015 + .28 * ease(u) : .31 + .65 * ease(u);
  for (let lane = 0; lane < 3; lane++) {
    line3(ctx, curvePoints(x => route(x, lane), Math.max(0, motion - .18), motion, 40), cam, isIntro ? '#d4874d' : ['#e6bc86', '#a8d5d0', '#d9e1e6'][lane], isIntro ? 2.1 : 3, .7, 16);
    bead(ctx, route(motion, lane), cam, ['#f2b982', '#c7eadf', '#dde3ff'][lane], .052);
  }
  caption(ctx, isIntro ? 'ONE ENTRY' : 'CHOOSE WHAT THE IDEA NEEDS', isIntro ? '$motion-skills' : 'One intent. Several ways forward.', t, current.shot.start, { light: isIntro, size: isIntro ? 57 : 39 });
  if (!isIntro && u > .35) {
    const names = ['FORM', 'TYPE', 'TIME'];
    ctx.font = '27px "DejaVu Sans Mono"'; ctx.fillStyle = '#c4cfd2'; ctx.textAlign = 'center';
    for (let lane = 0; lane < 3; lane++) { const p = project(route(.54, lane), cam); if (p) ctx.fillText(names[lane], p.x, p.y + 48); }
  }
}
function typeScene(ctx, t, current) {
  backdrop(ctx, true, '#e8d2bc'); shadow(ctx, 960, 820, 660, .16);
  const u = current.progress, cam = camera({ yaw: mix(-.2, .02, ease(u)), pitch: .05, radius: 8.2, screen: [960, 600] });
  ctx.save(); ctx.translate(960, 585); ctx.rotate(-.04 + .04 * ease(u));
  ctx.textAlign = 'center'; ctx.font = '700 222px "DejaVu Sans"';
  for (let j = 26; j > 0; j--) { ctx.fillStyle = `rgb(${69 + j},${74 + j},${73 + j})`; ctx.fillText('CREATE', j * .9, j * .5); }
  ctx.fillStyle = '#f4f2e8'; ctx.fillText('CREATE', 0, 0); ctx.restore();
  const sweep = ease(u);
  line3(ctx, curvePoints(x => { const p = route(x, 1); return [p[0], p[1] - .1 + .45 * Math.sin(x * TAU), 1.25]; }, 0, 1), cam, '#b2572c', 2.5, .8);
  bead(ctx, [mix(-4.5, 4.5, sweep), -.1 + .45 * Math.sin(sweep * TAU), 1.25], cam, '#ffc08a', .055);
  caption(ctx, 'A TECHNIQUE HAS A JOB', 'Give the idea a voice.', t, current.shot.start, { size: 40 });
}
function pointsScene(ctx, t, current) {
  backdrop(ctx, false); const u = current.progress;
  const cam = camera({ yaw: -.06 + .28 * ease(u), pitch: .07 + .12 * u, radius: 8.2, screen: [960, 600] });
  glyphCloud(ctx, cam, t, ease(u));
  line3(ctx, curvePoints(knot), cam, '#74c5c0', 1, ease((u - .5) * 2) * .45);
  caption(ctx, 'KEEP IDENTITY THROUGH CHANGE', 'The same intent. A new form.', t, current.shot.start, { light: false, size: 39 });
}
function planesScene(ctx, t, current) {
  backdrop(ctx, true, '#dce2d9'); shadow(ctx, 960, 910, 600, .18);
  const u = current.progress, cam = camera({ yaw: .24 + .24 * ease(u), pitch: .2 + .19 * u, radius: 7.8, screen: [960, 620] });
  for (let band = 0; band < 7; band++) {
    const offset = (band - 3) * .21 * (1 - .8 * ease(u));
    surfaceMesh(x => { const p = knot(x); return [p[0], p[1] + offset, p[2] + offset * .8]; }, cam, { width: .16, thickness: .022, twist: .5, phase: band * .18, mat: band % 3 === 0 ? material.amber : material.porcelain, segments: 98, sides: 6 });
  }
  flushFaces(ctx);
  caption(ctx, 'INDEPENDENT PARTS / SHARED SPACE', 'Compose the useful pieces.', t, current.shot.start, { size: 39 });
}
function weaveScene(ctx, t, current) {
  const u = current.progress, inside = current.shot.id === 'inside';
  backdrop(ctx, false);
  const cam = camera(inside ? { yaw: .72 + .62 * ease(u), pitch: .44 - .34 * ease(u), radius: 6.9 - 2 * ease(u), target: [.45, .15, 0], screen: [960, 600], roll: -.07 * Math.sin(u * Math.PI) } : { yaw: .48 + .24 * u, pitch: .4, radius: 9.3 - .8 * ease(u), screen: [1020, 675], focal: 1250 });
  for (let band = 0; band < 3; band++) {
    const offset = (band - 1) * .29;
    surfaceMesh(x => { const p = knot(x), f = frameAt(knot, x), phase = x * TAU + .4; return add(p, mul(add(mul(f.normal, Math.cos(phase)), mul(f.binormal, Math.sin(phase))), offset)); }, cam, { width: .135, thickness: .055, twist: 1, phase: .4, mat: band === 1 ? material.amber : material.silver, segments: 176, sides: 14 });
  }
  flushFaces(ctx);
  for (let lane = 0; lane < 3; lane++) {
    const start = ((t - 10.7) * .25 + lane / 3) % 1;
    line3(ctx, curvePoints(knot, start, Math.min(1, start + .16)), cam, lane === 1 ? '#ffc28b' : '#d6eeed', inside ? 3.2 : 2, .65, 20);
    bead(ctx, knot((start + .16) % 1), cam, lane === 1 ? '#ffd09c' : '#c8efdf', .035);
  }
  if (!inside) caption(ctx, 'ONE COMPOSITION', 'Different skills. One continuous idea.', t, current.shot.start, { light: false, size: 38 });
}
function revisionScene(ctx, t, current) {
  const review = current.shot.id === 'review', u = current.progress;
  backdrop(ctx, true); shadow(ctx, 960, 920, 620, .16);
  const revise = review ? 1 : ease((u - .18) / .57);
  const cam = camera({ yaw: review ? mix(.3, .12, ease(u)) : mix(.66, .3, ease(u)), pitch: .27, radius: 8.4, screen: [1010, 620] });
  if (!review) {
    for (let offset = -4; offset <= 4; offset++) line3(ctx, [[-4.2, -2.35, offset * .55], [4.2, -2.35, offset * .55]], cam, '#9da69d', .8, .2);
    for (let offset = -7; offset <= 7; offset++) line3(ctx, [[offset * .6, -2.35, -2.2], [offset * .6, -2.35, 2.2]], cam, '#9da69d', .8, .2);
    line3(ctx, curvePoints(knot), cam, '#8d958d', 1.2, .3);
  }
  surfaceMesh(x => knot(x, revise), cam, { width: .285, thickness: .086, twist: 1, phase: .4, mat: review ? material.porcelain : material.silver, segments: 176, sides: 14 });
  const strokeProgress = review ? 1 : scanState({ time: t, start: 13.55, duration: 1.6, from: 0, to: 1 }).progress;
  surfaceMesh(x => sample(geometry.gesture, x), cam, { width: .11, thickness: .048, mat: material.amber, end: Math.max(.001, strokeProgress), segments: 80, sides: 6 });
  flushFaces(ctx);
  const handle = project(knot(.16, revise), cam);
  if (!review && handle) {
    const tail = project(knot(.16, 0), cam); ctx.strokeStyle = '#b26b3c'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.moveTo(tail.x, tail.y); ctx.lineTo(handle.x, handle.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#9b5229'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(handle.x, handle.y, 15, 0, TAU); ctx.stroke();
    ctx.save(); ctx.translate(handle.x + 12, handle.y - 10); ctx.rotate(-.28); ctx.fillStyle = '#2b3334'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8, -27); ctx.lineTo(15, -22); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  if (review) {
    if (u < .64) {
      ctx.save(); ctx.setLineDash([7, 9]); line3(ctx, curvePoints(knot), cam, '#aa7b67', 1.6, .62 * (1 - ease(u / .64))); ctx.restore();
      const rejected = project(knot(.16, 0), cam); ctx.strokeStyle = '#a97360'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(rejected.x - 9, rejected.y - 9); ctx.lineTo(rejected.x + 9, rejected.y + 9); ctx.moveTo(rejected.x + 9, rejected.y - 9); ctx.lineTo(rejected.x - 9, rejected.y + 9); ctx.stroke();
    }
    const ring = project(knot(.16, 1), cam);
    const radius = 52 - 18 * ease(u);
    ctx.strokeStyle = '#a4663e'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(ring.x, ring.y, radius, -.6, -.6 + TAU * ease(u * 1.45)); ctx.stroke();
    if (u > .52) { ctx.strokeStyle = '#658071'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ring.x - 10, ring.y + 1); ctx.lineTo(ring.x - 2, ring.y + 10); ctx.lineTo(ring.x + 13, ring.y - 12); ctx.stroke(); }
    const wave = waveAt({ x: 0, y: 0 }, t, { origin: { x: 0, y: 0 }, eventTime: 17.1, speed: 1000, attack: .08, decay: .45, amplitude: 1 });
    if (wave > .01) { ctx.save(); ctx.globalAlpha = wave * .35; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ring.x, ring.y, radius + (t - 17.1) * 110, 0, TAU); ctx.stroke(); ctx.restore(); }
    caption(ctx, 'HUMAN REVIEW', 'Look. Refine. Decide.', t, current.shot.start, { size: 44 });
    if (u > .44) { ctx.font = '21px "DejaVu Sans"'; ctx.fillStyle = '#68706b'; ctx.fillText('The creator keeps the final say.', 135, 226); }
  } else caption(ctx, 'WRITE A NEW SKILL', 'Add what only this idea needs.', t, current.shot.start, { size: 42 });
}
function resolveScene(ctx, t, current) {
  backdrop(ctx, true, '#efebe1'); const u = current.progress;
  shadow(ctx, 1115, 906, 700, .17);
  const cam = camera({ yaw: mix(.12, -.15, ease(Math.min(1, u * 1.7))), pitch: .26, radius: 10.5, screen: [1190, 660] });
  surfaceMesh(x => knot(x, 1), cam, { width: .285, thickness: .086, twist: 1, phase: .4, mat: material.porcelain, segments: 176, sides: 14 });
  surfaceMesh(x => sample(geometry.gesture, x), cam, { width: .11, thickness: .048, mat: material.amber, segments: 80, sides: 6 });
  flushFaces(ctx);
  drawText(ctx, 'Motion', 130, 365, t, { start: 19, end: Infinity, enter: .4, size: 113, weight: 400, family: '"DejaVu Serif"', color: '#253035', align: 'left', offset: 12, blur: 1.5 });
  drawText(ctx, 'Skills', 130, 491, t, { start: 19.08, end: Infinity, enter: .4, size: 113, weight: 400, family: '"DejaVu Serif"', color: '#253035', align: 'left', offset: 12, blur: 1.5 });
  drawText(ctx, 'One entry. Original motion.', 136, 568, t, { start: 19.65, end: Infinity, enter: .35, size: 28, weight: 400, color: '#59625d', align: 'left', offset: 7, blur: 1 });
  drawText(ctx, '$motion-skills', 136, 638, t, { start: 20.4, end: Infinity, enter: .3, size: 25, weight: 400, family: '"DejaVu Sans Mono"', color: '#9f5a35', align: 'left', offset: 5, blur: 0 });
  drawText(ctx, 'github.com/LIghtJUNction/motion-skills', 136, 945, t, { start: 21.25, end: Infinity, enter: .35, size: 23, weight: 400, family: '"DejaVu Sans Mono"', color: '#5e6863', align: 'left', offset: 3, blur: 0 });
}

export function frameState(time) {
  if (!Number.isFinite(time)) throw new TypeError('Film time must be finite.');
  const t = clamp(time, 0, DURATION - 1e-7), selection = shotAt(t, SHOTS);
  return { time: t, ...selection, progress: (t - selection.shot.start) / (selection.shot.end - selection.shot.start), sourceId: 'one-intent', revision: ease((t - 13.74) / 1.71) };
}
/** Evaluate an absolute timestamp; calling frames in a different order is safe. */
export async function render(ctx, time, width, height) {
  const current = frameState(time), t = current.time;
  faces.length = 0;
  ctx.save(); ctx.scale(width / W, height / H); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  switch (current.shot.id) {
    case 'intent': case 'route': railScene(ctx, t, current); break;
    case 'type': typeScene(ctx, t, current); break;
    case 'points': pointsScene(ctx, t, current); break;
    case 'planes': planesScene(ctx, t, current); break;
    case 'weave': case 'inside': weaveScene(ctx, t, current); break;
    case 'author': case 'review': revisionScene(ctx, t, current); break;
    case 'resolve': resolveScene(ctx, t, current); break;
  }
  ctx.restore();
}
