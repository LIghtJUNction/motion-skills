#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeLattice, shapePoint, rotatePoint, mix } from '../skills/cinematic-point-cloud/scripts/point-cloud.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WIDTH = 1920, HEIGHT = 1080;
const f = value => Number(value.toFixed(3)).toString();
const lattice = makeLattice(30, 56);
const text = (label, x, y, size = 32, opacity = 1, extra = '') => `<text x="${f(x)}" y="${f(y)}" font-size="${f(size)}" opacity="${f(opacity)}" ${extra}>${label}</text>`;
const line = (x1, y1, x2, y2, opacity = .15, extra = '') => `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="#e6e9ed" stroke-opacity="${f(opacity)}" fill="none" ${extra}/>`;
const circle = (x, y, r = 3, opacity = 1) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#edf0f3" fill-opacity="${f(opacity)}"/>`;
const rect = (x, y, w, h, rx = 12, fill = '#202020', stroke = .16) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(rx)}" fill="${fill}" stroke="#e7ebef" stroke-opacity="${f(stroke)}"/>`;

function document(body, definitions = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Editable motion template">
<title>{{TITLE}}</title>
<defs>${definitions}</defs>
<rect width="${WIDTH}" height="${HEIGHT}" fill="#171717"/>
<g fill="#eff1f3" font-family="DejaVu Sans, Arial, sans-serif" text-anchor="middle" font-weight="400">
${body.join('\n')}
</g>
</svg>
`;
}

function cloud({ x = 960, y = 440, radius = 265, from = 'sphere', to = from, progress = 0, yaw = .37, pitch = .15, roll = -.08, opacity = 1, mesh = .14 } = {}) {
  const points = lattice.map(p => {
    const a = shapePoint(from, p.u, p.v, 0), b = shapePoint(to, p.u, p.v, 0);
    const xyz = rotatePoint(a.map((v, k) => mix(v, b[k], progress)), yaw, pitch, roll);
    const k = 4.6 / (4.6 - xyz[2]);
    const depth = Math.max(0, Math.min(1, (xyz[2] + 1.4) / 2.8));
    return { id: p.id, x: x + xyz[0] * radius * k, y: y - xyz[1] * radius * k,
      z: xyz[2], r: 1.2 * k, alpha: opacity * (.08 + .86 * depth * depth) };
  });
  const items = [];
  for (let i = 0; i < points.length - 57; i += 4) {
    for (const step of [1, 56, 57]) {
      const a = points[i], b = points[i + step];
      if (step === 1 && lattice[i].column === 55) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < radius * .22) items.push(line(a.x, a.y, b.x, b.y, mesh * Math.min(a.alpha, b.alpha), 'stroke-width="0.65"'));
    }
  }
  for (const p of points.sort((a, b) => a.z - b.z || a.id - b.id)) items.push(circle(p.x, p.y, p.r, p.alpha));
  return `<g>${items.join('')}</g>`;
}

function pane(x, y, scale = 1, skew = .06, opacity = 1) {
  return `<g transform="matrix(${f(scale)} ${f(skew)} ${f(-skew * .25)} ${f(scale)} ${f(x)} ${f(y)})" opacity="${f(opacity)}">
${rect(0, 0, 560, 470, 18, '#202020', .18)}
${text('{{TITLE}}', 280, 64, 28, .9)}
${line(32, 97, 528, 97, .12)}
${[0, 1, 2].map(i => `${rect(32, 129 + i * 100, 496, 76, 10, '#242424', .1)}${circle(67, 167 + i * 100, 5, .5)}${text('{{ITEM}}', 145, 175 + i * 100, 22, .78, 'text-anchor="start"')}${line(355, 163 + i * 100, 492, 163 + i * 100, .2)}${line(355, 176 + i * 100, 450, 176 + i * 100, .1)}`).join('')}
</g>`;
}

function layer(x, y, opacity = 1) {
  return `<g transform="matrix(.9 .12 -.57 .37 ${x} ${y})" opacity="${opacity}">
${rect(-460, -190, 920, 380, 18, '#202020', .25)}
${text('{{TITLE}}', -398, -125, 32, .78, 'text-anchor="start"')}
${[0, 1, 2].map(i => `${rect(-404 + i * 282, -64, 244, 180, 12, '#292929', .2)}${text('{{ITEM}}', -282 + i * 282, -5, 25, .8)}${line(-369 + i * 282, 37, -200 + i * 282, 37, .22)}${line(-369 + i * 282, 61, -250 + i * 282, 61, .14)}`).join('')}
</g>`;
}

const templates = new Map([
  ['cinematic-point-cloud/reference.svg', document([
    cloud(),
    text('{{TITLE}}', 960, 828, 74, .96),
    text('{{CAPTION}}', 960, 900, 28, .47),
  ])],
  ['cinematic-point-cloud/morph-stages.svg', document([
    text('{{TITLE}}', 960, 150, 46, .85),
    cloud({ x: 385, y: 495, radius: 195, pitch: .18 }),
    cloud({ x: 960, y: 495, radius: 195, from: 'sphere', to: 'torus', progress: .5, pitch: .6 }),
    cloud({ x: 1535, y: 495, radius: 195, from: 'torus', pitch: .8 }),
    line(654, 495, 700, 495, .34), line(700, 495, 690, 489, .34), line(700, 495, 690, 501, .34),
    line(1220, 495, 1266, 495, .34), line(1266, 495, 1256, 489, .34), line(1266, 495, 1256, 501, .34),
    ...[385, 960, 1535].map(x => text('{{ITEM}}', x, 795, 26, .52)),
    text('{{CAPTION}}', 960, 954, 28, .4),
  ])],
  ['spatial-interface-motion/reference.svg', document([
    pane(141, 394, .72, -.1, .42),
    pane(1360, 311, .72, .11, .34),
    line(530, 550, 668, 528, .16, 'stroke-dasharray="3 8"'),
    line(1210, 560, 1375, 575, .16, 'stroke-dasharray="3 8"'),
    pane(665, 220, 1.04, .055, .98),
    circle(634, 536, 4, .56), circle(1306, 568, 4, .47),
    text('{{CAPTION}}', 960, 951, 32, .7),
  ])],
  ['spatial-interface-motion/layers.svg', document([
    layer(960, 730, .5),
    layer(960, 510, .72),
    ...[-255, 0, 255].flatMap(x => [line(960 + x * .9, 730 + x * .12, 960 + x * .9, 510 + x * .12, .3), circle(960 + x * .9, 622 + x * .12, 3, .6)]),
    layer(960, 290, .98),
    ...[-255, 0, 255].flatMap(x => [line(960 + x * .9, 510 + x * .12, 960 + x * .9, 290 + x * .12, .3), circle(960 + x * .9, 400 + x * .12, 3, .66)]),
    text('{{CAPTION}}', 960, 973, 32, .64),
  ])],
  ['soft-type-reveals/reference.svg', document([
    text('{{TITLE}}', 960, 489, 108, .06, 'filter="url(#blur)"'),
    text('{{TITLE}}', 960, 476, 108, .98, 'letter-spacing="-3"'),
    text('{{CAPTION}}', 960, 570, 31, .46),
    line(832, 688, 1088, 688, .13), circle(960, 688, 3, .52),
  ], '<filter id="blur" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>')],
  ['soft-type-reveals/timing.svg', document([
    text('{{TITLE}}', 380, 357, 58, .22, 'filter="url(#blur-wide)"'),
    text('{{TITLE}}', 960, 345, 58, .58, 'filter="url(#blur-small)"'),
    text('{{TITLE}}', 1540, 340, 58, .95),
    ...[380, 960, 1540].map(x => text('{{ITEM}}', x, 445, 25, .38)),
    line(300, 823, 1620, 823, .13), line(300, 590, 300, 823, .13),
    '<path d="M300 823C476 823 515 590 960 590C1240 590 1410 590 1620 590" fill="none" stroke="#d4dbe2" stroke-width="2" stroke-opacity=".62"/>',
    line(380, 418, 380, 823, .08, 'stroke-dasharray="3 10"'),
    line(960, 418, 960, 823, .08, 'stroke-dasharray="3 10"'),
    line(1540, 418, 1540, 823, .08, 'stroke-dasharray="3 10"'),
    circle(300, 823, 5, .52), circle(960, 590, 5, .8), circle(1620, 590, 5, .8),
    text('{{CAPTION}}', 960, 967, 30, .5),
  ], '<filter id="blur-wide" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="8"/></filter><filter id="blur-small" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="2.4"/></filter>')],
]);

for (const [path, svg] of templates) {
  const [skill, name] = path.split('/');
  const destination = join(root, 'skills', skill, 'assets', 'templates', name);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, svg, 'utf8');
  process.stdout.write(`Wrote skills/${skill}/assets/templates/${name}\n`);
}
