import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { musicClock } from '../skills/abstract-field-sculpture/scripts/ink-field.mjs';

const source = new URL('../skills/abstract-field-sculpture/scripts/', import.meta.url);
const controls = { hz: 2, duration: 1, low: [0, 1, 0], body: [1, 0, 0], air: [0, 0, 1], onset: [0, .9, 0] };

test('ink travel integrates between samples and survives out-of-order rendering', () => {
  const at = musicClock(controls);
  assert.equal(at(.25).travel, .0625);
  assert.equal(at(1).travel, .5);
  assert.equal(at(.5).hit, .9);
  assert.equal(at(.75).travel, .4375);
  assert.equal(at(.25).travel, .0625);
  assert.equal(musicClock(controls, [])(.5).hit, 0);
  const edited = musicClock(controls, [.31, .72]);
  assert.equal(edited(.3).hit, 0);
  assert.equal(edited(.31).hit, 1);
  assert.ok(edited(.6).hit < .1);
  assert.equal(edited(.72).hit, 1);
  for (const marks of [[.3, .3], [.4, .1], [-.1], [1], [NaN]]) assert.throws(() => musicClock(controls, marks));
  for (const t of [-1, NaN, 1.001]) assert.throws(() => at(t));
  for (const low of [[0, 1], [0, NaN, 1], [0, 2, 0]]) assert.throws(() => musicClock({ ...controls, low }));
});

test('production audio preserves stereo power, rests and the partial final hop', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-ink-'));
  try {
    const wav = join(dir, 'test.wav'), output = join(dir, 'lanes.json');
    const rate = 24000, n = 5 * rate + 1, pcm = Buffer.alloc(n * 4);
    for (let i = 0; i < n; ++i) {
      const t = i / rate, slot = Math.floor(t), f = [0, 80, 600, 5020, 0][slot];
      if (!f || t - slot < .12 || t - slot >= .65) continue;
      const value = Math.round(8000 * Math.sin(2 * Math.PI * f * t));
      pcm.writeInt16LE(value, 4 * i);
      pcm.writeInt16LE(-value, 4 * i + 2);
    }
    execFileSync('ffmpeg', ['-v', 'error', '-f', 's16le', '-ar', String(rate), '-ac', '2', '-i', '-', wav], { input: pcm });
    execFileSync('python3', ['-B', fileURLToPath(new URL('music_lanes.py', source)), wav, output]);
    const data = JSON.parse(readFileSync(output));
    assert.equal(data.duration, n / rate);
    const at = musicClock(data);
    assert.deepEqual(at(.5), { low: 0, body: 0, air: 0, hit: 0, travel: 0 });
    for (const [i, band] of ['low', 'body', 'air'].entries()) {
      assert.ok(at(i + 1.45)[band] > .9);
      assert.ok(at(i + 1.12).hit > .5);
      assert.ok(at(i + 1.55).hit < .1);
    }
    assert.ok(at(1.45).air < .01 && at(2.45).low < .2 && at(3.45).body < .25);
    assert.ok(at(1.7).low > at(1.95).low);
    assert.ok(Number.isFinite(at(data.duration).travel));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the field keeps polarity, camera registration and deterministic detail in WebGL2', {
  skip: !process.env.MOTION_CHROMIUM, timeout: 45000,
}, async () => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ executablePath: process.env.MOTION_CHROMIUM,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const module = readFileSync(new URL('ink-field.mjs', source), 'utf8');
    const result = await page.evaluate(async ({ module, controls }) => {
      const url = URL.createObjectURL(new Blob([module], { type: 'text/javascript' }));
      const { createInkField, musicClock } = await import(url);
      URL.revokeObjectURL(url);
      const make = () => Object.assign(document.createElement('canvas'), { width: 320, height: 160 });
      const canvas = make(), mask = make();
      const ctx = mask.getContext('2d');
      ctx.fillRect(48, 20, 30, 120);
      ctx.fillRect(120, 15, 30, 20);
      const at = musicClock(controls);
      const plate = createInkField(canvas, 'vec2 field(vec2 p) {return vec2(p.y, p.y + cue.x);}');
      const gl = canvas.getContext('webgl2');
      function render(renderer, time, opts = {}) {
        renderer.draw({ music: at(time), seconds: time, ...opts });
        const bytes = new Uint8Array(320 * 160 * 4);
        gl.readPixels(0, 0, 320, 160, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        return bytes;
      }
      const point = plate.project([1, .25], { center: [1, 0], zoom: 2, angle: Math.PI / 2 });
      const base = render(plate, 0);
      const marked = render(plate, 0, { mask });
      const poles = [25, 135].map(y => {
        const i = 4 * (320 * y + 60);
        return [base[i], marked[i]];
      });
      const tint = render(plate, .5, { pigment: 1, filament: 1, fracture: .4 });
      const single = { lines: 0, filament: 1, pigment: 1 };
      const fine = render(plate, .5, { ...single, spacing: .01 });
      const coarse = render(plate, .5, { ...single, spacing: .06 });
      const isolated = fine.every((v, i) => v === coarse[i]);
      const restore = render(plate, 0);
      const clean = base.every((v, i) => v === restore[i]);
      plate.dispose();
      const folded = createInkField(canvas);
      // Move only the integrated bass by a quarter wave. Hold the mix fixed.
      const a = render(folded, 0);
      const b = render(folded, 0, { music: { ...at(0), travel: Math.PI / 1.24 } });
      const cross = 4 * (320 * 90 + 160);
      const changed = a.filter((v, i) => i % 4 === 0 && Math.abs(b[i] - v) > 32).length;
      folded.dispose();
      return { point, poles, clean, isolated, colored: tint.some((v, i) => !(i % 4) && tint[i + 2] > v + 45),
        changed, cross: [a[cross], b[cross]], top: marked[4 * (320 * 135 + 130)] };
    }, { module, controls });
    assert.deepEqual(result.point.map(Math.round), [240, 80]);
    const [[dark, white], [light, black]] = result.poles;
    assert.ok(dark < 60 && white > 220 && light > 200 && black < 30);
    assert.ok(result.top < 30, 'top-left matte orientation');
    assert.ok(result.isolated, 'changing hidden line spacing should leave the single strand intact');
    assert.ok(result.clean, 'clearing the matte should restore the original pixels');
    assert.ok(result.colored, 'the pigment cue should introduce blue');
    assert.ok(result.changed > 320 * 160 * .03, 'motion should move an area of the field');
    assert.ok(result.cross[0] > 150 && result.cross[1] < 110, 'crest should cross the center probe');
  } finally {
    await browser.close();
  }
});
