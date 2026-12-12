#!/usr/bin/env node
/**
 * Original score for the 24-second motion-skills film.
 * Every oscillator, noise source and room reflection is synthesized here.
 * No recorded samples, reference-film audio or third-party music are used.
 *
 * node tools/promo-soundtrack.mjs [output.wav]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 48_000;
const DURATION = 24;
const LENGTH = RATE * DURATION;
const TAU = Math.PI * 2;
const CUTS = [0, 3, 5.8, 7.8, 9.4, 10.7, 12, 13.2, 16.2, 19, 24];
const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function track() {
  return {
    left: new Float32Array(LENGTH), right: new Float32Array(LENGTH),
    sendL: new Float32Array(LENGTH), sendR: new Float32Array(LENGTH),
  };
}

function voice(target, start, duration, pan, gain, oscillator, room = 0.28) {
  const offset = Math.round(start * RATE);
  const count = Math.min(Math.ceil(duration * RATE), LENGTH - offset);
  const angle = (clamp(pan, -1, 1) + 1) * Math.PI / 4;
  const left = Math.cos(angle), right = Math.sin(angle);
  for (let i = Math.max(0, -offset); i < count; i++) {
    const t = i / RATE;
    const value = oscillator(t, i) * gain;
    const at = offset + i;
    target.left[at] += value * left;
    target.right[at] += value * right;
    target.sendL[at] += value * left * room;
    target.sendR[at] += value * right * room;
  }
}

// Carry the line through the cut. The upper partials open with the phrase.
function legato(target, at, length, midi, gain, pan, seed) {
  const hz = frequency(midi);
  const rand = randomSource(seed);
  const phase = rand() * TAU;
  let air = 0;
  voice(target, at, length, pan, gain, t => {
    const swell = Math.sin(Math.PI * t / length);
    const p = TAU * hz * t + phase + .05 * Math.sin(TAU * 4.7 * t) * swell;
    const tone = Math.sin(p) + .27 * Math.sin(2 * p) + .15 * swell * Math.sin(3 * p);
    air += .16 * (rand() * 2 - 1 - air);
    return (tone + air * .12) * (.58 + .42 * swell)
      * smooth(t / Math.min(.23, length * .32)) * smooth((length - t) / (.4 * length));
  }, .3);
}

function bass(target, at, midi, gain, length = 0.74) {
  const hz = frequency(midi);
  voice(target, at, length, 0, gain, (t) => {
    const phase = TAU * hz * (t + 0.0028 * (1 - Math.exp(-t / 0.018)));
    const tone = Math.sin(phase) + 0.14 * Math.sin(2 * phase) + 0.045 * Math.sin(3 * phase);
    return tone * smooth(t / 0.012) * Math.exp(-t / 0.26) * smooth((length - t) / 0.1);
  }, 0.065);
}

function pad(target, at, duration, chord, gain, seed) {
  const rand = randomSource(seed);
  chord.forEach((midi, index) => {
    const hz = frequency(midi);
    const phase = rand() * TAU;
    const detune = 1 + (rand() - 0.5) * 0.0024;
    const pan = (index / Math.max(1, chord.length - 1) - 0.5) * 1.1;
    voice(target, at, duration, pan, gain, (t) => {
      const drift = Math.sin(t * 0.87 + phase) * 0.017;
      const p = TAU * hz * detune * t + phase + drift;
      const tone = Math.sin(p) + 0.16 * Math.sin(2 * p + 0.4) + 0.055 * Math.sin(3 * p + 0.8);
      return tone * smooth(t / 0.75) * smooth((duration - t) / 0.95)
        * (0.91 + 0.09 * Math.sin(t * 0.72 + phase));
    }, 0.62);
  });
}

function brush(target, at, gain, pan, seed, length = 0.095) {
  const rand = randomSource(seed);
  let low = 0;
  let previous = 0;
  voice(target, at, length, pan, gain, (t) => {
    const white = rand() * 2 - 1;
    low = 0.54 * low + 0.46 * white;
    const high = low - previous;
    previous = low;
    return high * smooth(t / 0.002) * Math.exp(-t / 0.021)
      * smooth((length - t) / 0.015);
  }, 0.24);
}

function swell(target, end, duration, gain, seed) {
  const rand = randomSource(seed);
  let low = 0;
  const start = end - duration;
  voice(target, start, duration + 0.16, -0.12, gain, (t) => {
    low = 0.975 * low + 0.025 * (rand() * 2 - 1);
    const envelope = t < duration
      ? smooth(t / duration) ** 2
      : Math.exp(-(t - duration) / 0.035);
    return low * envelope * smooth((duration + 0.16 - t) / 0.04);
  }, 0.72);
}

function room(target, decay = 1.65) {
  // Four damped stereo combs and asymmetric early reflections.
  const delaySeconds = [0.0311, 0.0379, 0.0427, 0.0473];
  const combs = delaySeconds.map((delay, index) => {
    const size = Math.round(delay * RATE);
    return {
      bufferL: new Float32Array(size), bufferR: new Float32Array(size + 47 + index * 12),
      indexL: 0, indexR: 0, dampL: 0, dampR: 0,
      feedback: 10 ** (-3 * delay / decay),
    };
  });
  const earlyL = Math.round(0.017 * RATE);
  const earlyR = Math.round(0.023 * RATE);
  const pre = Math.round(0.012 * RATE);
  for (let i = 0; i < LENGTH; i++) {
    const sourceL = i >= pre ? target.sendL[i - pre] : 0;
    const sourceR = i >= pre ? target.sendR[i - pre] : 0;
    let reverberantL = 0, reverberantR = 0;
    for (const c of combs) {
      const readL = c.bufferL[c.indexL], readR = c.bufferR[c.indexR];
      c.dampL = 0.61 * c.dampL + 0.39 * readL;
      c.dampR = 0.61 * c.dampR + 0.39 * readR;
      c.bufferL[c.indexL] = sourceL * 0.78 + sourceR * 0.22 + c.dampL * c.feedback;
      c.bufferR[c.indexR] = sourceR * 0.78 + sourceL * 0.22 + c.dampR * c.feedback;
      reverberantL += readL;
      reverberantR += readR;
      c.indexL = (c.indexL + 1) % c.bufferL.length;
      c.indexR = (c.indexR + 1) % c.bufferR.length;
    }
    target.left[i] += reverberantL * 0.105 + (i >= earlyL ? target.sendR[i - earlyL] * 0.17 : 0);
    target.right[i] += reverberantR * 0.105 + (i >= earlyR ? target.sendL[i - earlyR] * 0.17 : 0);
  }
}

function compose() {
  const main = track();
  const ending = track();

  // A new D-add9 theme: recognition, accelerating construction, a deliberate
  // human revision, then five seconds of space for the finished work.
  const harmony = [
    [0, 3.6, [50, 57, 64, 66], .020], [2.8, 3.4, [52, 59, 66, 69], .019],
    [5.6, 2.8, [55, 62, 69, 74], .021], [7.6, 2.5, [50, 57, 64, 78], .022],
    [9.2, 2.1, [47, 54, 62, 69], .020], [10.5, 3.3, [55, 62, 66, 74], .023],
    [13.0, 3.8, [52, 59, 66, 71], .016], [16.0, 3.5, [50, 57, 64, 66], .014],
  ];
  harmony.forEach(([at, length, chord, gain], i) => pad(main, at, length, chord, gain, 7410 + i));
  // The fork opens in one breath. Shorter overlaps move the middle forward.
  const melody = [
    [.14, 2.16, 50, .095], [1.91, 1.62, 57, .077], [3.02, 1.85, 59, .086],
    [4.51, 1.38, 55, .073], [5.81, 1.43, 62, .084], [6.96, 1.03, 59, .074],
    [7.81, 1.04, 57, .085], [8.62, .91, 54, .072], [9.41, .84, 59, .084],
    [10.07, .81, 62, .068], [10.71, .79, 66, .078], [11.32, .83, 64, .073],
    [12.01, 1.23, 62, .09], [14.15, 1.8, 59, .056], [16.26, 2.75, 57, .064],
  ];
  melody.forEach(([at, length, midi, gain], i) =>
    legato(main, at, length, midi, gain, Math.sin(i * .63) * .27, 8900 + i));

  const initial = 116 / 60, acceleration = 30 / (60 * 13.2);
  for (let beat = 0; ; beat++) {
    const t = .14 + (-initial + Math.sqrt(initial * initial + 2 * acceleration * beat)) / acceleration;
    if (t >= 18.6) break;
    const next = 60 / (116 + 30 * Math.min(t, 13.2) / 13.2);
    const root = harmony.findLast(([at]) => t >= at)[2][0];
    const space = t >= 13.2;
    if (beat % 4 === 0 || (!space && t > 3 && beat % 4 === 2)) bass(main, t, root - 12, space ? .13 : .24);
    if (t > 3 && !space && beat % 4 !== 1) brush(main, t + next * .5, .06, beat % 2 ? -.5 : .5, 10200 + beat);
    if (t > 7.8 && t < 13.2 && beat % 2 === 0) brush(main, t + next * .25, .036, -.2, 11500 + beat, .07);
  }
  [[3, 40, .13], [5.8, 43, .14], [7.8, 38, .18], [9.4, 35, .15], [10.7, 43, .17], [12, 38, .19], [13.2, 40, .1], [16.2, 38, .1]].forEach(([at, note, gain]) => bass(main, at, note, gain, .9));
  swell(main, 3, .85, .13, 12320); swell(main, 7.8, .7, .15, 12321); swell(main, 12, .5, .17, 12322);
  swell(main, 13.2, .55, .15, 12323); swell(main, 19, .8, .13, 12324); room(main, 1.4);
  // Resolve once. Let the lower voice fall away underneath the identity.
  pad(ending, 18.8, 5.1, [38, 50, 57, 64], .016, 13800);
  legato(ending, 18.85, 3.8, 50, .063, 0, 14001);
  room(ending, 1.8);

  const left = new Float32Array(LENGTH), right = new Float32Array(LENGTH);
  let peak = 0;
  let dcL = 0, dcR = 0, previousL = 0, previousR = 0;
  for (let i = 0; i < LENGTH; i++) {
    const t = i / RATE;
    const release = 1 - 0.965 * smooth((t - 19) / 0.35);
    const fade = smooth(t / 0.035) * smooth((DURATION - t) / 0.58);
    const rawL = (main.left[i] * release + ending.left[i]) * fade;
    const rawR = (main.right[i] * release + ending.right[i]) * fade;
    // DC rejection at approximately 12 Hz; all musical bass is preserved.
    dcL = rawL - previousL + 0.99843 * dcL;
    dcR = rawR - previousR + 0.99843 * dcR;
    previousL = rawL; previousR = rawR;
    left[i] = dcL; right[i] = dcR;
    peak = Math.max(peak, Math.abs(dcL), Math.abs(dcR));
  }
  const gain = 10 ** (-1.5 / 20) / peak;
  return { left, right, gain };
}

function encodeWave(left, right, gain) {
  const bytes = Buffer.alloc(44 + LENGTH * 4);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WAVEfmt ', 8); bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(2, 22);
  bytes.writeUInt32LE(RATE, 24); bytes.writeUInt32LE(RATE * 4, 28);
  bytes.writeUInt16LE(4, 32); bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(LENGTH * 4, 40);
  const random = randomSource(0x73636f72);
  let peak = 0, sum = 0;
  const secondsRms = [];
  let secondSum = 0;
  for (let i = 0; i < LENGTH; i++) {
    const l = left[i] * gain, r = right[i] * gain;
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    sum += l * l + r * r;
    secondSum += l * l + r * r;
    // Deterministic triangular dither avoids quantization patterns in the tail.
    bytes.writeInt16LE(Math.round(clamp(l * 32767 + random() - random(), -32768, 32767)), 44 + i * 4);
    bytes.writeInt16LE(Math.round(clamp(r * 32767 + random() - random(), -32768, 32767)), 46 + i * 4);
    if ((i + 1) % RATE === 0) {
      secondsRms.push(Number(Math.sqrt(secondSum / (RATE * 2)).toFixed(5)));
      secondSum = 0;
    }
  }
  return { bytes, peak, rms: Math.sqrt(sum / (LENGTH * 2)), secondsRms };
}

export async function renderPromoSoundtrack(output = 'dist/promo-score.wav') {
  const { left, right, gain } = compose();
  const { bytes, ...levels } = encodeWave(left, right, gain);
  const path = resolve(output);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
  return { path, duration: DURATION, sampleRate: RATE, channels: 2, cuts: CUTS, ...levels };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await renderPromoSoundtrack(process.argv[2]), null, 2));
}
