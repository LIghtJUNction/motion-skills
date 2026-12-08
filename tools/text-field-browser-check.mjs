#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const usage = `Usage: node tools/text-field-browser-check.mjs [options]
  --browser PATH  Use an existing Chromium executable; otherwise use Playwright's installed browser.
  --module PATH   Override skills/soft-type-reveals/scripts/local-text-field.mjs.
  --output PATH   Write the JSON report here; otherwise print it to stdout.
  --help          Show this help.

Uses the existing Playwright dependency and browser. Never installs or downloads
a browser. Runs WebGL2 through ANGLE SwiftShader for reproducible software checks.
Keep an output report in an ignored artifact directory such as dist/.
`;

async function main() {
  const options = {};
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (key === '--help') { process.stdout.write(usage); return; }
    if (!['--browser', '--module', '--output'].includes(key) || !args[i + 1] || args[i + 1].startsWith('--')) {
      throw new Error(`Unknown or incomplete argument: ${key}\n${usage}`);
    }
    options[key.slice(2)] = resolve(args[++i]);
  }
  const modulePath = options.module ?? resolve(dirname(fileURLToPath(import.meta.url)),
    '../skills/soft-type-reveals/scripts/local-text-field.mjs');
  const source = await readFile(modulePath, 'utf8');
  const browser = await chromium.launch({ headless: true,
    ...(options.browser ? { executablePath: options.browser } : {}),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const cases = await page.evaluate(async sourceCode => {
      const url = URL.createObjectURL(new Blob([sourceCode], { type: 'text/javascript' }));
      let module;
      try { module = await import(url); } finally { URL.revokeObjectURL(url); }
      const reports = [];
      const channelTolerance = 1;
      function difference(actual, expected) {
        let max = 0, count = 0;
        for (let i = 0; i < actual.length; i++) {
          const delta = Math.abs(actual[i] - expected[i]);
          max = Math.max(max, delta);
          if (delta > channelTolerance) count++;
        }
        return { max, count };
      }
      for (const dpr of [1, 2]) {
        const width = 320 * dpr, height = 192 * dpr;
        const make = () => Object.assign(document.createElement('canvas'), { width, height });
        const outgoing = make(), incoming = make(), canvas = make();
        const fill = (image, inverted) => {
          const ctx = image.getContext('2d'), data = ctx.createImageData(width, height);
          for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
            data.data.set(inverted ? [190, 200 - y % 128, 30 + x % 128, 255]
              : [20 + x % 128, 30 + y % 128, 50, 255], (y * width + x) * 4);
          }
          ctx.putImageData(data, 0, 0);
          return data.data;
        };
        const from = fill(outgoing, false), to = fill(incoming, true);
        const renderer = module.createTextFieldRenderer(canvas, { layoutSize: [320, 192] });
        try {
          renderer.setSources(outgoing, incoming);
          const gl = canvas.getContext('webgl2');
          const capture = () => {
            const raw = new Uint8Array(width * height * 4), data = new Uint8Array(raw.length);
            gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, raw);
            for (let y = 0; y < height; y++) {
              data.set(raw.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4);
            }
            return data;
          };
          const endpoints = [];
          for (const [mode, progress, expected] of [
            ['resolve', 0, from], ['resolve', 1, to], ['refract', 0, from], ['refract', 1, from],
          ]) {
            renderer.draw({ mode, progress });
            const diff = difference(capture(), expected);
            if (diff.count) throw new Error(`Endpoint mismatch: ${JSON.stringify({ dpr, mode, progress, ...diff })}`);
            endpoints.push({ mode, progress, ...diff });
          }
          const state = renderer.draw({ mode: 'resolve', progress: 0.37,
            region: [32, 24, 240, 144], cellSize: [8, 8], seed: 0xabcdef01, direction: 'down', edgeWidth: 0 });
          const resolved = capture();
          let maskMismatches = 0;
          for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
            const sample = module.sampleTextField([(x + 0.5) / dpr, (y + 0.5) / dpr], state);
            const expected = sample.mix ? to : from, index = (y * width + x) * 4;
            for (let channel = 0; channel < 4; channel++) {
              if (Math.abs(resolved[index + channel] - expected[index + channel]) > channelTolerance) maskMismatches++;
            }
          }
          if (maskMismatches) throw new Error(`Shader/CPU mask differs in ${maskMismatches} channels at DPR ${dpr}.`);
          renderer.draw({ mode: 'refract', progress: 0.5, region: [32, 24, 240, 144],
            center: [150, 95], radius: [60, 50], strength: [36, 28] });
          const warped = capture();
          let changedInside = 0, changedOutside = 0;
          for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
            const px = (x + 0.5) / dpr, py = (y + 0.5) / dpr, index = (y * width + x) * 4;
            const changed = Math.abs(warped[index] - from[index]) + Math.abs(warped[index + 1] - from[index + 1])
              + Math.abs(warped[index + 2] - from[index + 2]) > 2;
            if (changed) {
              if (px < 32 || py < 24 || px >= 272 || py >= 168) changedOutside++;
              else changedInside++;
            }
          }
          if (changedOutside || changedInside === 0) {
            throw new Error(`Local displacement failed: ${JSON.stringify({ dpr, changedInside, changedOutside })}`);
          }
          const transparent = make(), ctx = transparent.getContext('2d');
          ctx.fillStyle = 'rgba(220,40,80,.5)';
          ctx.fillRect(40 * dpr, 35 * dpr, 150 * dpr, 80 * dpr);
          ctx.fillStyle = 'rgba(20,150,240,.25)';
          ctx.fillRect(80 * dpr, 70 * dpr, 150 * dpr, 80 * dpr);
          renderer.setSources(transparent);
          renderer.draw({ mode: 'refract', progress: 0 });
          const composite = image => {
            const result = make(), context = result.getContext('2d');
            context.fillStyle = 'white';
            context.fillRect(0, 0, width, height);
            context.drawImage(image, 0, 0);
            return context.getImageData(0, 0, width, height).data;
          };
          const alphaDifference = difference(composite(canvas), composite(transparent));
          if (alphaDifference.count) throw new Error(`Premultiplied alpha mismatch: ${JSON.stringify({ dpr, ...alphaDifference })}`);
          const debug = gl.getExtension('WEBGL_debug_renderer_info');
          reports.push({ dpr, width, height, shaderCompiled: true, channelTolerance, endpoints,
            cpuShaderMaskMismatches: maskMismatches, changedInside, changedOutside,
            premultipliedCompositeDifference: alphaDifference,
            renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) });
        } finally { renderer.dispose(); }
      }
      return reports;
    }, source);
    const report = JSON.stringify({ browser: browser.version(), module: modulePath,
      status: 'passed', checks: cases }, null, 2) + '\n';
    if (options.output) await writeFile(options.output, report);
    else process.stdout.write(report);
  } finally { await browser.close(); }
}

main().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
