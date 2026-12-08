import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * From a Line: original, sample-free composition, not a hit on every cut.
 * The 120 BPM composition has its own syncopated phrases. Only selected
 * material events read exact timing anchors from the shared production plan.
 * No event or section boundary is duplicated as an absolute time below.
 */
export const scoreDescription = Object.freeze({
  title: 'From a Line — original synthetic score',
  sampleRate: 48000,
  channels: 2,
  bitsPerSample: 16,
  bpm: 120,
  seed: 0x4c494e45,
  peakTargetDbFS: -3.2,
  externalSamples: false,
  character: 'Dry plucked keys, warm rounded bass, restrained percussion, then an airy release',
});

const SR = scoreDescription.sampleRate;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = v => { const x = clamp(v); return x * x * (3 - 2 * x); };
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const db = value => value > 0 ? 20 * Math.log10(value) : -Infinity;
const requiredEvents = ['draw', 'width', 'fold1', 'fold2', 'fold3', 'fold4', 'twist',
  'close', 'polarity', 'slice', 'weave', 'threads', 'split',
  'rejoin', 'release', 'title'];
const requiredSections = ['trace', 'fold', 'ribbon', 'close', 'polarity', 'slice',
  'weave', 'threads', 'triptych', 'reunion', 'release', 'signature'];

function rng(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function normalizePlan(input) {
  if (!input || typeof input !== 'object') throw new TypeError('A production plan is required');
  const duration = input.video?.duration ?? input.duration;
  if (!(duration > 0 && duration < 600)) throw new Error('The plan must give a valid duration');
  const rawSections = input.sections ?? input.shots;
  if (!Array.isArray(rawSections)) throw new Error('The plan must contain sections or shots');
  const sections = rawSections.map(s => ({ ...s, id: s.id ?? s.section ?? s.style }));
  const events = (input.events ?? []).map(e => ({ ...e, id: e.id ?? e.kind, time: e.time ?? e.at }));
  const eventMap = new Map(events.map(e => [e.id, e]));
  const sectionMap = new Map(sections.map(s => [s.id, s]));
  for (const id of requiredEvents) {
    const e = eventMap.get(id);
    if (!e || !Number.isFinite(e.time) || e.time < 0 || e.time >= duration) {
      throw new Error(`Missing or invalid semantic event: ${id}`);
    }
  }
  for (const id of requiredSections) {
    const s = sectionMap.get(id);
    if (!s || !(s.end > s.start) || s.start < 0 || s.end > duration) {
      throw new Error(`Missing or invalid musical section: ${id}`);
    }
  }
  const bpm = input.audio?.bpm ?? input.music?.bpm ?? scoreDescription.bpm;
  if (!(bpm > 20 && bpm < 300)) throw new Error('Invalid tempo');
  return { duration, bpm, sections, events, eventMap, sectionMap };
}

/** Pure deterministic generator: the returned WAV buffer can be hashed or written. */
export function renderScore(inputPlan) {
  const plan = normalizePlan(inputPlan);
  const length = Math.round(plan.duration * SR);
  const beat = 60 / plan.bpm;
  const L = new Float32Array(length), R = new Float32Array(length);
  const wetL = new Float32Array(length), wetR = new Float32Array(length);
  const cueSheet = [];
  const at = id => plan.eventMap.get(id).time;
  const sectionAt = t => plan.sections.find(s => t >= s.start && t < s.end);
  let voiceSerial = 0;

  function voice(start, duration, amp, pan, kind, midi, metadata = {}, options = {}) {
    if (!Number.isFinite(start) || !Number.isFinite(duration) || start < 0 || duration <= 0) {
      throw new Error('Invalid synthesized voice');
    }
    const begin = Math.round(start * SR);
    const count = Math.max(0, Math.min(Math.ceil(duration * SR), length - begin));
    if (!count) return;
    const index = voiceSerial++;
    const random = rng((scoreDescription.seed ^ (index * 2654435761)) >>> 0);
    const panAngle = (clamp(pan, -1, 1) + 1) * Math.PI / 4;
    const gainL = Math.cos(panAngle), gainR = Math.sin(panAngle);
    const send = options.send ?? ({ pluck: 0.13, bass: 0.035, air: 0.30, bed: 0.24 }[kind] ?? 0.025);
    const attack = options.attack ?? ({ bass: 0.008, bed: 0.38, air: 0.12 }[kind] ?? 0.003);
    const decay = options.decay ?? ({ pluck: 0.36, bass: 0.48, air: 1.15, bed: 4 }[kind] ?? 0.06);
    const frequency = Number.isFinite(midi) ? hz(midi) : 0;
    let phase = 0, lowNoise = 0, midNoise = 0;
    cueSheet.push({ time: Number(start.toFixed(6)), duration, kind,
      ...(Number.isFinite(midi) ? { midi } : {}), ...metadata });
    for (let n = 0; n < count; n++) {
      const t = n / SR, p = t / duration;
      const noise = random() * 2 - 1;
      lowNoise += 0.035 * (noise - lowNoise);
      midNoise += 0.25 * (noise - midNoise);
      const bandNoise = midNoise - lowNoise;
      const bending = options.bend ?? 0;
      phase += TAU * frequency * 2 ** (bending * Math.exp(-t / 0.17) / 12) / SR;
      const onset = smooth(t / Math.max(1 / SR, attack));
      const release = smooth((duration - t) / Math.min(0.12, duration * 0.26));
      let signal = 0, envelope = onset * release;
      if (kind === 'pluck') {
        // A short FM excitation decays into a clean, warm pitched body.
        const excitation = 1.05 * Math.exp(-t / 0.024);
        signal = 0.77 * Math.sin(phase + excitation * Math.sin(phase * 1.999))
          + 0.18 * Math.sin(phase * 2) * Math.exp(-t / 0.15)
          + 0.06 * Math.sin(phase * 3) * Math.exp(-t / 0.08);
        envelope *= Math.exp(-t / decay);
      } else if (kind === 'bass') {
        signal = Math.tanh(1.35 * (Math.sin(phase) + 0.24 * Math.sin(phase * 2)
          + 0.055 * Math.sin(phase * 3))) / 1.05;
        envelope *= Math.exp(-t / decay);
      } else if (kind === 'bed') {
        signal = 0.44 * Math.sin(phase * 0.9992) + 0.44 * Math.sin(phase * 1.0008)
          + 0.07 * Math.sin(phase * 2);
        envelope *= Math.exp(-t / decay) * (0.94 + 0.06 * Math.cos(TAU * 0.18 * t));
      } else if (kind === 'air') {
        signal = 0.55 * Math.sin(phase) + 0.13 * Math.sin(phase * 2.002)
          + 0.06 * bandNoise;
        envelope *= Math.sin(Math.PI * clamp(p)) ** 1.5;
      } else if (kind === 'kick') {
        // No sub drop: a small rounded body, short enough to preserve space.
        const phaseKick = TAU * (54 * t + 1.0 * (1 - Math.exp(-t / 0.016)));
        signal = Math.sin(phaseKick) * Math.exp(-t / 0.052) + 0.06 * bandNoise * Math.exp(-t / 0.008);
      } else if (kind === 'clack') {
        signal = (0.6 * Math.sin(TAU * 1643 * t)
          + 0.22 * Math.sin(TAU * 2359 * t) + bandNoise * 0.28) * Math.exp(-t / 0.011);
      } else if (kind === 'hat') {
        signal = (noise - midNoise) * Math.exp(-t / 0.018) * 0.5;
      } else if (kind === 'swish') {
        signal = bandNoise * Math.sin(Math.PI * clamp(p)) ** 2;
      } else {
        throw new Error(`Unknown synthesized instrument: ${kind}`);
      }
      const sample = signal * envelope * amp;
      const j = begin + n;
      L[j] += sample * gainL; R[j] += sample * gainR;
      wetL[j] += sample * gainL * send; wetR[j] += sample * gainR * send;
    }
  }

  const note = (midi, time, dur, amp, pan, meta = {}, opts = {}) =>
    voice(time, dur, amp, pan, 'pluck', midi, meta, opts);
  const hit = (kind, time, amp, pan = 0, meta = {}) =>
    voice(time, kind === 'kick' ? 0.22 : 0.10, amp, pan, kind, undefined, meta);
  function chord(notes, time, duration, amp, meta = {}, opts = {}) {
    notes.forEach((midi, i) => voice(time + i * beat / 64, duration, amp,
      -0.48 + 0.96 * i / Math.max(1, notes.length - 1), 'bed', midi, meta, opts));
  }
  const semantic = id => ({ source: 'semantic-event', event: id });

  // Material correspondences: these are sparse, named events, never all cuts.
  note(79, at('draw'), 0.30, 0.030, -0.24, semantic('draw'), { decay: 0.09, send: 0.04 });
  note(60, at('width'), 1.10, 0.085, -0.12, semantic('width'), { decay: 0.50 });
  note(67, at('width') + beat / 4, 0.85, 0.040, 0.18, semantic('width'));
  ['fold1', 'fold2', 'fold3', 'fold4'].forEach((id, i) => {
    hit('clack', at(id), 0.040, -0.34 + i * 0.22, semantic(id));
    note([72, 76, 79, 83][i], at(id), 0.70, 0.060, -0.34 + i * 0.22, semantic(id));
  });
  voice(at('twist'), beat * 1.7, 0.10, 0.22, 'swish', undefined, semantic('twist'), { attack: 0.08 });
  note(72, at('close'), 1.25, 0.070, 0, semantic('close'), { decay: 0.46 });
  note(79, at('close') + beat / 8, 1.10, 0.045, 0.10, semantic('close'));
  voice(at('polarity'), 0.80, 0.080, 0, 'bass', 45, semantic('polarity'));
  hit('clack', at('slice'), 0.046, -0.20, semantic('slice'));
  note(79, at('slice') + beat / 4, 0.45, 0.047, 0.20, semantic('slice'), { decay: 0.13 });
  note(74, at('weave'), 0.90, 0.057, -0.50, semantic('weave'));
  note(79, at('weave') + beat / 2, 0.90, 0.057, 0.50, semantic('weave'));
  voice(at('threads'), beat * 2, 0.038, 0.22, 'air', 83, semantic('threads'));
  [72, 76, 83].forEach((midi, i) => note(midi, at('split') + i * beat / 8,
    0.90, 0.052, -0.56 + i * 0.56, semantic('split')));
  [60, 67, 74, 76].forEach((midi, i) => note(midi, at('rejoin') + i * beat / 12,
    1.65, 0.052, -0.30 + i * 0.20, semantic('rejoin'), { decay: 0.68, send: 0.18 }));
  chord([48, 55, 59, 62, 64], at('release'),
    Math.min(plan.duration - at('release'), beat * 12), 0.026,
    semantic('release'), { attack: beat, decay: beat * 8, send: 0.28 });
  note(84, at('title'), beat * 4, 0.043, 0.12, semantic('title'), { decay: 0.65, send: 0.28 });
  note(67, at('title') + beat / 8, beat * 4.5, 0.028, -0.14, semantic('title'), { decay: 0.8, send: 0.26 });

  // Harmonic development and density are keyed to sections, not timestamps.
  const characters = {
    trace:    { bass: 36, tones: [60, 64, 67, 71, 74], density: 0 },
    fold:     { bass: 36, tones: [72, 76, 79, 83, 74], density: 1 },
    ribbon:   { bass: 45, tones: [69, 72, 76, 79, 83], density: 2 },
    close:    { bass: 41, tones: [69, 72, 76, 79, 74], density: 2 },
    polarity: { bass: 45, tones: [69, 71, 76, 79, 72], density: 1 },
    slice:    { bass: 43, tones: [71, 74, 79, 81, 76], density: 3 },
    weave:    { bass: 36, tones: [72, 76, 79, 83, 74], density: 3 },
    threads:  { bass: 45, tones: [72, 76, 79, 83, 81], density: 3 },
    triptych: { bass: 41, tones: [69, 72, 76, 79, 83], density: 5 },
    reunion:  { bass: 36, tones: [76, 74, 71, 67, 64], density: 1 },
    release:  { bass: 36, tones: [60, 64, 67, 71, 74], density: 0 },
    signature:{ bass: 36, tones: [60, 64, 67, 71, 74], density: 0 },
  };
  const nearEvent = (time, distance = 0.13) => plan.events.some(e => Math.abs(e.time - time) < distance);
  const motifs = {
    1: [0, 6, 12], 2: [0, 3, 6, 10, 15],
    3: [0, 2, 3, 6, 8, 10, 14], 4: [0, 2, 3, 6, 8, 10, 11, 14],
    5: [0, 1, 2, 3, 5, 6, 8, 9, 10, 11, 13, 14, 15],
  };
  const melodyOrder = [0, 2, 4, 1, 3, 2, 1, 4];
  let melodicIndex = 0;
  for (let slot = 0; slot * beat / 2 < plan.duration; slot++) {
    const time = slot * beat / 2;
    const section = sectionAt(time);
    if (!section || time < Math.max(at('width'), plan.sectionMap.get('trace').start + 2)
      || time >= at('release')) continue;
    const c = characters[section.id];
    if (!c || !c.density) continue;
    const m = slot % 16;
    const meta = { source: 'composition-grid', section: section.id, subdivision: 'eighth-note' };
    if (motifs[c.density].includes(m) && !nearEvent(time)) {
      const midi = c.tones[melodyOrder[melodicIndex % melodyOrder.length]];
      const pan = [-0.30, 0.22, -0.10, 0.36][melodicIndex % 4];
      note(midi, time, c.density === 5 ? 0.64 : 0.95,
        0.050 + c.density * 0.004, pan, meta,
        { decay: c.density === 5 ? 0.24 : 0.34, send: 0.11 });
      melodicIndex++;
    }
    if ([0, 10].includes(m) && !nearEvent(time, 0.18)) {
      const bassMidi = c.bass + (m === 10 ? 7 : 0);
      voice(time, beat * 1.5, 0.095, 0, 'bass', bassMidi, meta,
        { decay: beat * 0.75, send: 0.025 });
    }
    if (c.density >= 2 && [0, 6, 10].includes(m) && !nearEvent(time, 0.09)) {
      hit('kick', time, 0.090 + c.density * 0.006, 0, meta);
    }
    if (c.density >= 3 && [4, 12].includes(m) && !nearEvent(time)) {
      hit('clack', time, 0.030 + c.density * 0.002, m === 4 ? -0.16 : 0.16, meta);
    }
    if (c.density >= 3 && [1, 5, 7, 9, 13, 15].includes(m) && !nearEvent(time, 0.08)) {
      hit('hat', time, 0.020 + c.density * 0.002, m % 4 < 2 ? -0.32 : 0.32, meta);
    }
  }

  // Narrow, beat-related stereo room; low send leaves the transients dry.
  const taps = [
    { delay: beat / 4, feedback: 0.30, gain: 0.25, cross: true },
    { delay: beat * 5 / 8, feedback: 0.27, gain: 0.17, cross: false },
    { delay: beat * 7 / 8, feedback: 0.22, gain: 0.12, cross: true },
  ].map(t => ({ ...t, n: Math.round(t.delay * SR), p: 0, filterL: 0, filterR: 0,
    left: new Float32Array(Math.round(t.delay * SR)),
    right: new Float32Array(Math.round(t.delay * SR)) }));
  const highPass = Math.exp(-TAU * 24 / SR);
  let inL = 0, inR = 0, outL = 0, outR = 0, peak = 0, totalSquared = 0;
  let sumL = 0, sumR = 0;
  for (let i = 0; i < length; i++) {
    let left = L[i], right = R[i];
    for (const tap of taps) {
      const delayedL = tap.left[tap.p], delayedR = tap.right[tap.p];
      tap.filterL += 0.20 * (delayedL - tap.filterL);
      tap.filterR += 0.20 * (delayedR - tap.filterR);
      tap.left[tap.p] = wetL[i] + tap.feedback * (tap.cross ? tap.filterR : tap.filterL);
      tap.right[tap.p] = wetR[i] + tap.feedback * (tap.cross ? tap.filterL : tap.filterR);
      left += delayedL * tap.gain; right += delayedR * tap.gain;
      tap.p = (tap.p + 1) % tap.n;
    }
    const filteredL = highPass * (outL + left - inL);
    const filteredR = highPass * (outR + right - inR);
    inL = left; inR = right; outL = filteredL; outR = filteredR;
    const seconds = i / SR;
    const edge = smooth(seconds / 0.025) * smooth((plan.duration - seconds) / 2);
    // Gentle bus rounding does not remove the intentionally quiet passages.
    left = Math.tanh(filteredL * 1.8) / 1.8 * edge;
    right = Math.tanh(filteredR * 1.8) / 1.8 * edge;
    L[i] = left; R[i] = right;
    peak = Math.max(peak, Math.abs(left), Math.abs(right));
    totalSquared += left * left + right * right;
    sumL += left; sumR += right;
  }
  if (!(peak > 0) || !Number.isFinite(peak)) throw new Error('Invalid or silent score');
  const gain = 10 ** (scoreDescription.peakTargetDbFS / 20) / peak;
  const wav = Buffer.alloc(44 + length * 4);
  wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28);
  wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36);
  wav.writeUInt32LE(length * 4, 40);
  const dither = rng(0x50434d31);
  let pcmPeak = 0, clippedSamples = 0;
  for (let i = 0; i < length; i++) {
    const left = Math.round(L[i] * gain * 32767 + (dither() - dither()) * 0.5);
    const right = Math.round(R[i] * gain * 32767 + (dither() - dither()) * 0.5);
    if (Math.abs(left) > 32767 || Math.abs(right) > 32767) clippedSamples++;
    wav.writeInt16LE(clamp(left, -32768, 32767), 44 + i * 4);
    wav.writeInt16LE(clamp(right, -32768, 32767), 46 + i * 4);
    pcmPeak = Math.max(pcmPeak, Math.abs(left), Math.abs(right));
  }
  const intervalRms = (start, end) => {
    let sum = 0, n = 0;
    for (let i = Math.round(start * SR); i < Math.min(length, Math.round(end * SR)); i++) {
      sum += L[i] * L[i] + R[i] * R[i]; n += 2;
    }
    return Number(db(Math.sqrt(sum / Math.max(1, n)) * gain).toFixed(3));
  };
  const metrics = {
    title: scoreDescription.title,
    duration: length / SR, sampleRate: SR, channels: 2, bitsPerSample: 16,
    bpm: plan.bpm, peakDbFS: Number(db(pcmPeak / 32768).toFixed(4)),
    rmsDbFS: Number(db(Math.sqrt(totalSquared / (length * 2)) * gain).toFixed(3)),
    dcLeft: Number((sumL / length * gain).toExponential(5)),
    dcRight: Number((sumR / length * gain).toExponential(5)),
    clippedSamples, voices: voiceSerial, bytes: wav.length,
    normalizationGainDb: Number(db(gain).toFixed(3)),
    firstTwoSecondsRmsDbFS: intervalRms(0, 2),
    lastTwoSecondsRmsDbFS: intervalRms(Math.max(0, plan.duration - 2), plan.duration),
    sections: plan.sections.map(s => ({ id: s.id, start: s.start, end: s.end,
      rmsDbFS: intervalRms(s.start, s.end) })),
    semanticEvents: requiredEvents.map(id => ({ id, time: at(id),
      voices: cueSheet.filter(c => c.event === id).length })),
    externalSamples: false,
    listeningReviewPerformed: false,
  };
  return { buffer: wav, metrics, cueSheet };
}

export function writeScore(plan, outputPath) {
  if (!outputPath) throw new Error('An output path is required');
  const { buffer, metrics, cueSheet } = renderScore(plan);
  const output = resolve(outputPath);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, buffer);
  return { output, ...metrics, cueSheet };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), options = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--help') {
      process.stdout.write('node score.mjs --plan source/plan.json --output output/score.wav\n');
      process.exit(0);
    }
    if (!['--plan', '--output'].includes(args[i]) || !args[i + 1]) {
      throw new Error(`Unknown or incomplete argument: ${args[i]}`);
    }
    options[args[i].slice(2)] = args[++i];
  }
  if (!options.plan || !options.output) throw new Error('Both --plan and --output are required');
  const plan = JSON.parse(readFileSync(resolve(options.plan), 'utf8'));
  process.stdout.write(`${JSON.stringify(writeScore(plan, options.output), null, 2)}\n`);
}
