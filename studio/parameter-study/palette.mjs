import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { AXIS_COLORS, PAPER, BACKGROUND } from './scene.mjs';

// Preserve the three semantic axis accents even though they occupy few pixels.
// Frequency-only quantization can spend every palette entry on neutral lines.
const rgb = hex => hex.slice(1).match(/../g).map(value => parseInt(value, 16));
const background = rgb(BACKGROUND);
const blend = (color, opacity) => rgb(color).map((value, index) =>
  Math.round(background[index] + (value - background[index]) * opacity));
const colors = [background];
for (const opacity of [0.06, 0.11, 0.18, 0.25, 0.32, 0.4, 0.5, 0.6, 0.72, 0.85, 1]) {
  colors.push(blend(PAPER, opacity));
}
for (const color of AXIS_COLORS) {
  for (const opacity of [0.25, 0.42, 0.7, 1]) colors.push(blend(color, opacity));
}
const pixels = Buffer.from(Array.from({ length: 256 }, (_, index) =>
  colors[Math.min(index, colors.length - 1)]).flat());
const output = resolve(process.argv[2] || 'dist/parameter-study/palette.ppm');
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, Buffer.concat([Buffer.from('P6\n16 16\n255\n'), pixels]));
console.log(`Wrote ${colors.length} semantic colors to ${output}`);
