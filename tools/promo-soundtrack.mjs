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

function mallet(target, at, midi, gain, pan, seed, brightness = 0.58, length = 1.8) {
  const hz = frequency(midi);
  const rand = randomSource(seed);
  // Slightly stretched modes suggest wood and a small struck metal tine.
  const modes = [1, 2.006, 3.97, 6.13, 8.48];
  const weights = [1, 0.29, 0.14 * brightness, 0.065 * brightness, 0.027 * brightness];
  const decays = [0.70, 0.32, 0.17, 0.10, 0.065];
  const phases = modes.map(() => (rand() - 0.5) * 0.15);
  let noise = 0;
  voice(target, at, length, pan, gain, (t) => {
    let result = 0;
    for (let k = 0; k < modes.length; k++) {
      result += weights[k] * Math.sin(TAU * hz * modes[k] * t + phases[k])
        * Math.exp(-t / decays[k]);
    }
    noise = noise * 0.45 + (rand() * 2 - 1) * 0.55;
    const contact = noise * Math.exp(-t / 0.009) * 0.12 * brightness;
    return (result + contact) * smooth(t / 0.0025) * smooth((length - t) / 0.08);
  }, 0.38);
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
    const shimmer = Math.sin(TAU * (880 * t + 90 * t * t)) * 0.024;
    return (low + shimmer) * envelope * smooth((duration + 0.16 - t) / 0.04);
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

function chime(target, at, midi, gain, pan, seed) {
  const hz = frequency(midi);
  const rand = randomSource(seed);
  const phase = rand() * 0.2;
  voice(target, at, 2.8, pan, gain, (t) => {
    const tone = Math.sin(TAU * hz * t + phase) * Math.exp(-t / 1.25)
      + 0.21 * Math.sin(TAU * hz * 2.003 * t) * Math.exp(-t / 0.57)
      + 0.052 * Math.sin(TAU * hz * 4.19 * t) * Math.exp(-t / 0.19);
    return tone * smooth(t / 0.004) * smooth((2.8 - t) / 0.22);
  }, 0.72);
}

function compose() {
  const main = track();
  const ending = track();
  const rand = randomSource(0x6d6f7469);

  // A new D-add9 theme: recognition, accelerating construction, a deliberate
  // human revision, then five seconds of space for the finished work.
  const harmony = [
    [0, 3.6, [50, 57, 64, 66], .020], [2.8, 3.4, [52, 59, 66, 69], .019],
    [5.6, 2.8, [55, 62, 69, 74], .021], [7.6, 2.5, [50, 57, 64, 78], .022],
    [9.2, 2.1, [47, 54, 62, 69], .020], [10.5, 3.3, [55, 62, 66, 74], .023],
    [13.0, 3.8, [52, 59, 66, 71], .016], [16.0, 3.5, [50, 57, 64, 66], .014],
  ];
  harmony.forEach(([at, length, chord, gain], i) => pad(main, at, length, chord, gain, 7410 + i));
  const melody = [
    [.14, 74, .18], [.83, 81, .105], [1.55, 78, .13], [2.43, 76, .11],
    [3.02, 74, .18], [3.64, 78, .12], [4.19, 83, .13], [4.82, 81, .12], [5.39, 78, .14],
    [5.81, 79, .18], [6.22, 86, .10], [6.64, 83, .13], [7.04, 81, .12], [7.43, 78, .13],
    [7.81, 81, .17], [8.14, 86, .12], [8.45, 90, .10], [8.78, 88, .10], [9.10, 86, .12],
    [9.41, 83, .17], [9.71, 78, .11], [10.00, 81, .12], [10.29, 86, .11], [10.71, 79, .18],
    [11.03, 83, .12], [11.34, 86, .12], [11.67, 90, .10], [12.01, 88, .18], [12.30, 86, .11], [12.59, 83, .12], [12.87, 81, .11],
    [13.23, 78, .15], [14.15, 76, .12], [15.05, 83, .12], [15.80, 81, .10],
    [16.26, 78, .13], [17.16, 74, .12], [18.20, 76, .10],
  ];
  melody.forEach(([at, midi, gain], i) => mallet(main, at, midi, gain, Math.sin(i * 1.61) * .52, 8900 + i, .62, 1.6));

  const initial = 116 / 60, acceleration = 30 / (60 * 13.2);
  for (let beat = 0; ; beat++) {
    const t = .14 + (-initial + Math.sqrt(initial * initial + 2 * acceleration * beat)) / acceleration;
    if (t >= 18.6) break;
    const next = 60 / (116 + 30 * Math.min(t, 13.2) / 13.2);
    const chord = t < 3 ? [50, 57, 64, 66] : t < 5.8 ? [52, 59, 66, 69] : t < 7.8 ? [55, 62, 69, 74]
      : t < 9.4 ? [50, 57, 64, 78] : t < 10.7 ? [47, 54, 62, 69] : t < 13.2 ? [55, 62, 66, 74]
      : t < 16.2 ? [52, 59, 66, 71] : [50, 57, 64, 66];
    const space = t >= 13.2;
    if (beat % 4 === 0 || (!space && t > 3 && beat % 4 === 2)) bass(main, t, chord[0] - 12, space ? .13 : .24);
    if (!space || beat % 3 === 0) mallet(main, t + .012, chord[(beat * 3 + 1) % chord.length], space ? .035 : .055, -.5 + (beat % 4) * .3, 9500 + beat, .25, .8);
    if (t > 3 && !space) brush(main, t + next * .5, .055, beat % 2 ? -.5 : .5, 10200 + beat);
    if (t > 7.8 && t < 13.2) {
      mallet(main, t + next * .75, chord[(beat + 2) % chord.length] + 12, .035, beat % 2 ? .65 : -.65, 11000 + beat, .35, .65);
      if (beat % 2 === 0) brush(main, t + next * .25, .03, -.2, 11500 + beat, .07);
    }
  }
  [[3, 40, .13], [5.8, 43, .14], [7.8, 38, .18], [9.4, 35, .15], [10.7, 43, .17], [12, 38, .19], [13.2, 40, .1], [16.2, 38, .1]].forEach(([at, note, gain]) => bass(main, at, note, gain, .9));
  swell(main, 3, .85, .13, 12320); swell(main, 7.8, .7, .15, 12321); swell(main, 12, .5, .17, 12322);
  swell(main, 13.2, .55, .15, 12323); swell(main, 19, .8, .13, 12324); room(main, 1.4);
  pad(ending, 18.8, 5.1, [50, 57, 64, 78], .006, 13800);
  chime(ending, 19.0, 78, .09, -.18, 14001); chime(ending, 21.2, 74, .12, -.22, 14002);
  chime(ending, 21.31, 81, .075, .22, 14003); chime(ending, 21.47, 88, .04, .4, 14004); room(ending, 1.8);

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
