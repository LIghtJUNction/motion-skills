#!/usr/bin/env node
/**
 * Original score for the twenty-second motion-skills film.
 * Every oscillator, noise source and room reflection is synthesized here.
 * No recorded samples, reference-film audio or third-party music are used.
 *
 * node tools/fable-soundtrack.mjs [output.wav]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 48_000;
const DURATION = 20;
const LENGTH = RATE * DURATION;
const TAU = Math.PI * 2;
const CUTS = [0, 3, 5.2, 6.88, 7.84, 8.76, 9.96, 10.92, 12.08, 13.2, 14.4, 20];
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

  // D minor with suspended ninths; the harmony moves with the material changes.
  const harmony = [
    [0, 3.8, [50, 57, 65, 76], 0.018],
    [2.8, 3.2, [53, 60, 64, 69], 0.017],
    [5.0, 2.6, [46, 57, 62, 65], 0.019],
    [6.7, 2.8, [55, 62, 65, 69], 0.020],
    [8.55, 3.1, [50, 57, 65, 76], 0.021],
    [10.7, 2.1, [53, 60, 64, 79], 0.018],
    [11.9, 2.2, [45, 57, 62, 67], 0.019],
    [13.0, 2.5, [50, 57, 65, 76], 0.020],
  ];
  harmony.forEach(([at, duration, notes, gain], i) => pad(main, at, duration, notes, gain, 410 + i));

  // A through-composed melodic phrase, not a repeated stock arpeggio.
  const melody = [
    [0.17, 62, 0.19], [0.72, 69, 0.12], [1.28, 76, 0.12], [2.26, 77, 0.13],
    [3.04, 72, 0.18], [3.58, 69, 0.12], [4.34, 67, 0.11], [4.85, 76, 0.13],
    [5.22, 74, 0.18], [5.77, 69, 0.12], [6.26, 65, 0.14], [6.89, 70, 0.16],
    [7.34, 74, 0.13], [7.86, 81, 0.15], [8.34, 79, 0.12], [8.78, 77, 0.16],
    [9.26, 76, 0.12], [9.74, 69, 0.14], [10.14, 74, 0.13], [10.63, 76, 0.12],
    [10.94, 72, 0.18], [11.37, 69, 0.12], [11.82, 79, 0.13], [12.09, 76, 0.17],
    [12.51, 79, 0.12], [12.94, 81, 0.14], [13.22, 77, 0.19], [13.67, 76, 0.12],
    [14.13, 74, 0.14],
  ];
  melody.forEach(([at, note, gain], i) => {
    const pan = Math.sin(i * 1.73) * 0.46;
    mallet(main, at, note, gain, pan, 900 + i, 0.55 + at / 38);
  });

  // Smooth accelerando in pulse rate, with changing articulation and omissions.
  const initial = 115 / 60, acceleration = (135 - 115) / (60 * 14.4);
  for (let beat = 0; ; beat++) {
    const t = 0.16 + (-initial + Math.sqrt(initial * initial + 2 * acceleration * beat)) / acceleration;
    if (t >= 14.3) break;
    const next = 60 / (115 + 20 * t / 14.4);
    const chord = t < 3 ? [50, 57, 62, 64] : t < 5.2 ? [53, 60, 64, 69]
      : t < 6.88 ? [46, 53, 57, 62] : t < 8.76 ? [55, 62, 65, 69]
      : t < 10.92 ? [50, 57, 62, 64] : t < 12.08 ? [53, 60, 64, 67]
      : t < 13.2 ? [45, 52, 57, 62] : [50, 57, 62, 64];
    if (beat % 4 === 0 || (t > 6 && beat % 4 === 2)) {
      bass(main, t, chord[0] - 12, t < 5 ? 0.21 : 0.25);
    }
    if (beat % 3 !== 1 || t > 5.2) {
      mallet(main, t + 0.012, chord[(beat * 3 + 1) % chord.length],
        0.050 + 0.025 * smooth(t / 10), -0.48 + (beat % 4) * 0.29,
        1500 + beat, 0.26, 0.76);
    }
    if (t > 3 && beat % 4 !== 0) {
      brush(main, t + next * 0.51, 0.034 + 0.020 * smooth(t / 12),
        (beat % 2 ? 1 : -1) * 0.48, 2100 + beat);
    }
    if (t > 7.6 && beat % 4 !== 2) {
      mallet(main, t + next * 0.76 + (rand() - 0.5) * 0.009,
        chord[(beat + 2) % chord.length] + 12, 0.035, beat % 2 ? -0.62 : 0.62,
        2400 + beat, 0.35, 0.85);
    }
    if (t > 10.4 && beat % 2 === 0) {
      brush(main, t + next * 0.25, 0.027, -0.23, 3100 + beat, 0.07);
    }
  }

  // Selected picture accents; not every cut receives the same sound.
  [[3, 41, 0.11], [5.2, 34, 0.15], [6.88, 43, 0.10], [10.92, 41, 0.12],
    [12.08, 33, 0.14], [13.2, 38, 0.16]].forEach(([at, note, gain]) => bass(main, at, note, gain, 0.9));
  swell(main, 5.2, 0.7, 0.15, 3420);
  swell(main, 10.92, 0.55, 0.15, 3421);
  swell(main, 14.4, 0.65, 0.20, 3422);
  room(main, 1.55);

  // The final image is allowed to breathe. A resolving harmonic after-image
  // and one three-note signature occupy the space left by the rhythmic body.
  pad(ending, 14.25, 5.6, [50, 57, 64, 77], 0.0048, 3800);
  chime(ending, 14.40, 74, 0.075, -0.18, 4001);
  chime(ending, 17.20, 74, 0.16, -0.20, 4002);
  chime(ending, 17.28, 81, 0.10, 0.23, 4003);
  chime(ending, 17.39, 88, 0.055, 0.40, 4004);
  room(ending, 1.8);

  const left = new Float32Array(LENGTH), right = new Float32Array(LENGTH);
  let peak = 0;
  let dcL = 0, dcR = 0, previousL = 0, previousR = 0;
  for (let i = 0; i < LENGTH; i++) {
    const t = i / RATE;
    const release = 1 - 0.965 * smooth((t - 14.4) / 0.30);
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

export async function renderFableSoundtrack(output = 'dist/fable-score.wav') {
  const { left, right, gain } = compose();
  const { bytes, ...levels } = encodeWave(left, right, gain);
  const path = resolve(output);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
  return { path, duration: DURATION, sampleRate: RATE, channels: 2, cuts: CUTS, ...levels };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await renderFableSoundtrack(process.argv[2]), null, 2));
}
