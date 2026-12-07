#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { makeLattice, shapePoint, interpolatePoint, drawPointCloud } from '../skills/cinematic-point-cloud/scripts/point-cloud.mjs';
import { render } from '../studio/film.mjs';

const require = createRequire(import.meta.url);
let native;
try { native = require('@napi-rs/canvas'); }
catch (error) {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  native = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas'));
}
if (process.env.FONT_PATH) assert(native.GlobalFonts.registerFromPath(process.env.FONT_PATH, 'DejaVu Sans'), 'FONT_PATH must point to a valid font file.');
assert(native.GlobalFonts.has('DejaVu Sans'), 'Install DejaVu Sans or set FONT_PATH before checking rendered typography.');

const lattice = makeLattice(12, 20);
assert.deepEqual(lattice, makeLattice(12, 20), 'Lattice IDs and coordinates must be stable.');
assert.equal(new Set(lattice.map(point => point.id)).size, lattice.length, 'Point IDs must be unique.');
const shapes = ['sphere', 'torus', 'ribbon', 'wave', 'cube', (u, v) => [2*u-1, 2*v-1, 0]];
let endpointChecks = 0, finiteChecks = 0;
for (const from of shapes) {
  for (const to of shapes) {
    for (const point of lattice) {
      for (const [progress, shape] of [[0, from], [1, to]]) {
        const actual = interpolatePoint(point, from, to, progress, 2.75);
        const expected = shapePoint(shape, point.u, point.v, 2.75);
        actual.forEach((value, index) => assert(Math.abs(value - expected[index]) < 1e-10, `Morph ${from} → ${to} must exactly reach ${shape}.`));
        endpointChecks++;
      }
      for (const progress of [-.1, .25, .5, .75, 1.1]) {
        assert(interpolatePoint(point, from, to, progress, 2.75).every(Number.isFinite), `Morph ${from} → ${to} produced a nonfinite coordinate.`);
        finiteChecks++;
      }
    }
  }
}
const canvas = native.createCanvas(320, 180), ctx = canvas.getContext('2d');
for (const shape of shapes) {
  const points = drawPointCloud(ctx, lattice, { from: shape, time: 3.25, x: 160, y: 90, radius: 60, mesh: .1 });
  assert.equal(points.length, lattice.length, 'Projection must preserve point count.');
  assert(points.every(point => ['x', 'y', 'z', 'r', 'brightness'].every(key => Number.isFinite(point[key]))), 'Projection produced a nonfinite output.');
  assert.deepEqual(points.map(point => point.id), lattice.map(point => point.id), 'Projection must preserve point identity.');
}

function pixels(t) { ctx.reset(); render(ctx, t, 320, 180); return Buffer.from(canvas.data()); }
for (const t of [0, 3.9, 12.8, 20.4, 31.9, 35.9]) {
  const first = pixels(t);
  pixels((t + 7.137) % 36);
  assert(first.equals(pixels(t)), `Frame at t=${t} depends on render order or wall-clock state.`);
}
process.stdout.write(`Motion checks passed: ${endpointChecks} exact endpoints, ${finiteChecks} finite morph samples, stable projection IDs, and six order-independent video frames.\n`);
