#!/usr/bin/env node
/**
 * ONE FORM, EVERY MOTION — an original accelerating score.
 * No recordings, reference music, sample packs, or network access are used.
 *
 * Pitched pulses and material accents follow the same progressively tightening
 * cut-event clock as the visual edit.
 *
 * node tools/showreel-score.mjs --plan studio/showreel/plan.json \
 *   --output dist/showreel/score.wav
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePlan } from '../skills/motion-skills/scripts/production-plan.mjs';

const RATE = 48_000;
const TAU = Math.PI * 2;
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const smooth = value => { const x = clamp(value); return x * x * (3 - 2 * x); };
const hz = note => 440 * 2 ** ((note - 69) / 12);

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function stableSeed(text) {
  let value = 2166136261;
  for (const character of text) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return value >>> 0;
}

function makeBus(duration) {
  const length = Math.round(duration * RATE);
  return {
    length, duration,
    left: new Float32Array(length), right: new Float32Array(length),
    roomL: new Float32Array(length), roomR: new Float32Array(length),
  };
}

function addVoice(bus, at, length, gain, pan, synth, room = 0.2) {
  if (!(length > 0) || at >= bus.duration) return;
  const first = Math.round(at * RATE);
  const last = Math.min(bus.length, first + Math.ceil(length * RATE));
  const angle = (clamp(pan, -1, 1) + 1) * Math.PI / 4;
  const left = Math.cos(angle), right = Math.sin(angle);
  for (let index = Math.max(0, first); index < last; index++) {
    const local = (index - first) / RATE;
    const sample = synth(local, index - first) * gain;
    bus.left[index] += sample * left;
    bus.right[index] += sample * right;
    bus.roomL[index] += sample * left * room;
    bus.roomR[index] += sample * right * room;
  }
}

// Soft electric keys: a tine strike drives a rounded, decaying reed body.
// This is deliberately a different harmonic voice from the previous film.
function keys(bus, at, note, gain, pan, length = 1.75, bright = 0.4, seed = 14) {
  const base = hz(note), rnd = random(seed);
  const initial = (rnd() - 0.5) * 0.12;
  let filtered = 0;
  addVoice(bus, at, length, gain, pan, t => {
    const envelope = smooth(t / 0.003) * Math.exp(-t / (0.68 + length * 0.18)) * smooth((length - t) / 0.13);
    const phase = TAU * base * t + initial;
    const metallic = Math.sin(phase * 2 + Math.sin(phase * 1.003) * 1.1 * Math.exp(-t / 0.1));
    const body = Math.sin(phase) + 0.19 * Math.sin(phase * 2.001) * Math.exp(-t / 0.31)
      + 0.055 * Math.sin(phase * 3.004) * Math.exp(-t / 0.15);
    filtered = filtered * 0.72 + (rnd() * 2 - 1) * 0.28;
    const hammer = filtered * Math.exp(-t / 0.006) * 0.1;
    return (body + metallic * bright * 0.13 + hammer) * envelope;
  }, 0.37);
}

// A muted, round bass with a tiny string pick; upper partials die before body.
function bass(bus, at, note, gain, length = 0.66) {
  const base = hz(note);
  addVoice(bus, at, length, gain, 0, t => {
    const phase = TAU * base * (t + 0.0014 * (1 - Math.exp(-t / 0.015)));
    const body = Math.sin(phase) + 0.22 * Math.sin(2 * phase) * Math.exp(-t / 0.17)
      + 0.06 * Math.sin(3 * phase) * Math.exp(-t / 0.065);
    return body * smooth(t / 0.006) * Math.exp(-t / 0.35) * smooth((length - t) / 0.08);
  }, 0.025);
}

function kick(bus, at, gain) {
  const length = 0.29;
  addVoice(bus, at, length, gain, 0, t => {
    const phase = TAU * (49 * t + 4.2 * (1 - Math.exp(-t / 0.026)));
    return Math.sin(phase) * smooth(t / 0.0015) * Math.exp(-t / 0.066) * smooth((length - t) / 0.04);
  }, 0.015);
}

function wood(bus, at, gain, pan, seed, rim = false) {
  const rnd = random(seed), length = rim ? 0.15 : 0.24;
  const fundamental = rim ? 1740 : 720;
  let low = 0;
  addVoice(bus, at, length, gain, pan, t => {
    const white = rnd() * 2 - 1;
    low = low * 0.84 + white * 0.16;
    const body = Math.sin(TAU * fundamental * t) * Math.exp(-t / 0.019)
      + 0.38 * Math.sin(TAU * fundamental * 1.473 * t) * Math.exp(-t / 0.011);
    const scrape = (white - low) * Math.exp(-t / 0.034) * (rim ? 0.08 : 0.24);
    return (body * 0.63 + scrape) * smooth(t / 0.0008) * smooth((length - t) / 0.018);
  }, rim ? 0.12 : 0.2);
}

function shaker(bus, at, gain, pan, seed, length = 0.085) {
  const rnd = random(seed);
  let low = 0, lower = 0;
  addVoice(bus, at, length, gain, pan, t => {
    const white = rnd() * 2 - 1;
    low = low * 0.64 + white * 0.36;
    lower = lower * 0.91 + low * 0.09;
    return (low - lower) * Math.sin(Math.PI * clamp(t / length)) ** 0.72 * Math.exp(-t / 0.05);
  }, 0.11);
}

function halo(bus, at, length, notes, gain, seed) {
  const rnd = random(seed);
  notes.forEach((note, index) => {
    const base = hz(note), phase = rnd() * TAU;
    const drift = (rnd() - 0.5) * 0.0008;
    const pan = notes.length === 1 ? 0 : (index / (notes.length - 1) - 0.5) * 1.35;
    addVoice(bus, at, length, gain / Math.sqrt(notes.length), pan, t => {
      const p = TAU * base * (1 + drift) * t + phase;
      const body = Math.sin(p) + 0.08 * Math.sin(p * 2 + 0.8);
      return body * smooth(t / 0.72) * smooth((length - t) / 1.2)
        * (0.94 + 0.06 * Math.sin(0.61 * t + phase));
    }, 0.8);
  });
}

const CHORDS = [
  { name: 'Am9', bass: 45, keys: [60, 64, 67, 71], melody: [72, 76, 71, 74, 79] },
  { name: 'Cmaj9', bass: 48, keys: [59, 62, 64, 67], melody: [74, 79, 76, 71, 72] },
  { name: 'Fmaj9', bass: 41, keys: [57, 60, 64, 67], melody: [76, 72, 79, 81, 74] },
  { name: 'E7sus–E7', bass: 40, keys: [56, 59, 62, 64], melody: [74, 71, 68, 76, 72] },
];

function writeMusic(bus, plan) {
  const shots=plan.shots.filter(s=>s.look), notes=[];
  for (let i=0;i<shots.length;i++) {
    const shot=shots[i], at=shot.start, length=shot.end-shot.start, phase=shot.phase;
    const chord=CHORDS[Math.floor(i/8)%CHORDS.length];
    const gain=.7+phase*.10;
    const note=chord.keys[(i*3+Math.floor(i/8))%4]+(i%7===0?12:0);
    // The same event clock tightens the pitched pulse with every edit stage.
    keys(bus,at+.006,note,.075*gain,Math.sin(i*1.8)*.48,Math.min(1.2,length*1.4),.55+phase*.06,24000+i);
    if(i%4===0){kick(bus,at,.23);bass(bus,at+.008,chord.bass-12,.18,Math.min(1.0,length*2));}
    if(i%4===2)wood(bus,at,.075+phase*.008,.1,25000+i,true);
    if(phase>0)shaker(bus,at+Math.min(.04,length*.2),.028+phase*.005,i%2?.35:-.35,26000+i,Math.min(.09,length*.65));
    if(phase<3&&i%2===1)keys(bus,at+length*.5,note+12,.035,-.25,Math.min(.75,length),.35,27000+i);
    if(i%8===0){
      const end=shots[Math.min(shots.length-1,i+7)].end;
      halo(bus,at,Math.min(end-at+.5,bus.duration-at),chord.keys.map(n=>n-12),.024,28000+i);
      chord.keys.forEach((n,j)=>keys(bus,at+j*.012,n,.035,(j-1.5)*.16,Math.min(2,end-at),.2,29000+i*4+j));
      notes.push({at,end,phase,harmony:chord.name,first_look:shot.id});
    }
  }
  const resolve=plan.shots.at(-1).start;
  halo(bus,resolve,bus.duration-resolve,[48,55,60,64],.035,31000);
  [60,64,67,71].forEach((n,i)=>keys(bus,resolve+i*.065,n,.075-i*.01,(i-1.5)*.22,3.6,.18,32000+i));
  bass(bus,resolve,33,.12,1.7);
  return notes;
}

function chooseCueVoice(cue, event) {
  const name = String(cue.voice ?? event?.kind ?? 'click').toLowerCase();
  if (/paper|fold|hinge/.test(name)) return 'paper';
  if (/clay|press|sculpt|contact/.test(name)) return 'clay';
  if (/fiber|thread|weav|fabric/.test(name)) return 'fiber';
  if (/ink|liquid|deposit/.test(name)) return 'ink';
  if (/resolve|ending|complete|arriv/.test(name)) return 'resolve';
  if (/assembl|mechan|lock/.test(name)) return 'join';
  return 'click';
}

function addObjectCue(bus, cue, event) {
  const voice = chooseCueVoice(cue, event);
  const defaultLength = { paper: 0.22, clay: 0.3, fiber: 0.33, ink: 0.24, resolve: 1.8, join: 0.18, click: 0.09 }[voice];
  const length = Math.min(cue.duration > 0 ? cue.duration : defaultLength, bus.duration - cue.at);
  const gain = clamp(Number.isFinite(cue.gain) ? cue.gain : 0.12, 0, 0.6);
  const pan = clamp(Number.isFinite(cue.pan) ? cue.pan : 0, -1, 1);
  const seed = stableSeed(cue.id), rnd = random(seed);
  let low = 0, slower = 0;
  const safeTail = t => smooth(t / 0.0015) * smooth((length - t) / Math.min(0.04, length / 3));
  if (voice === 'resolve') {
    // A brief hand-played major-nine glint; it follows the named visual event.
    [72, 76, 79, 83].forEach((note, index) => {
      const onset = cue.at + Math.min(length * 0.13, 0.075) * index;
      const remaining = Math.max(0.01, cue.at + length - onset);
      keys(bus, onset, note, gain * (0.7 - index * 0.1), pan + (index - 1.5) * 0.12, remaining, 0.3, seed + index);
    });
  } else {
    addVoice(bus, cue.at, length, gain, pan, t => {
      const white = rnd() * 2 - 1;
      low = low * 0.87 + white * 0.13;
      slower = slower * 0.975 + low * 0.025;
      const u = t / Math.max(0.001, length);
      let sample;
      if (voice === 'paper') {
        const crease = 0.42 + 0.58 * Math.sin(TAU * (26 * t + 120 * t * t)) ** 4;
        sample = (white - low) * crease * Math.sin(Math.PI * u) ** 1.2 * 0.48;
      } else if (voice === 'clay') {
        const phase = TAU * (85 * t + 1.5 * (1 - Math.exp(-t / 0.022)));
        sample = Math.sin(phase) * Math.exp(-t / 0.065) * 0.8 + low * Math.sin(Math.PI * u) * 0.6;
      } else if (voice === 'fiber') {
        const pulses = 0.35 + 0.65 * Math.sin(TAU * 28 * t) ** 2;
        sample = (low - slower) * pulses * Math.sin(Math.PI * u) * 1.35;
      } else if (voice === 'ink') {
        const phase = TAU * (430 * t + 3.1 * (1 - Math.exp(-t / 0.033)));
        sample = Math.sin(phase) * Math.exp(-t / 0.044) * 0.52 + low * Math.exp(-t / 0.09) * 0.28;
      } else if (voice === 'join') {
        sample = Math.sin(TAU * 380 * t) * Math.exp(-t / 0.031) * 0.72
          + Math.sin(TAU * 1147 * t) * Math.exp(-t / 0.012) * 0.22 + white * Math.exp(-t / 0.004) * 0.12;
      } else {
        sample = Math.sin(TAU * 1230 * t) * Math.exp(-t / 0.012) * 0.56
          + (white - low) * Math.exp(-t / 0.005) * 0.12;
      }
      return sample * safeTail(t);
    }, voice === 'paper' || voice === 'fiber' ? 0.09 : 0.21);
  }
  return { id: cue.id, event: cue.event, at: cue.at, duration: length, voice, gain, pan };
}

function room(bus) {
  // Damped, unequal stereo reflections. Dry transient timing stays untouched.
  const delays = [0.0297, 0.0371, 0.0419, 0.0539];
  const combs = delays.map((seconds, index) => ({
    l: new Float32Array(Math.round(seconds * RATE)),
    r: new Float32Array(Math.round((seconds + 0.0011 + index * 0.00027) * RATE)),
    pl: 0, pr: 0, dl: 0, dr: 0,
    feedback: 10 ** (-3 * seconds / 1.25),
  }));
  const predelay = Math.round(0.013 * RATE);
  for (let i = predelay; i < bus.length; i++) {
    const l = bus.roomL[i - predelay], r = bus.roomR[i - predelay];
    let wetL = 0, wetR = 0;
    for (const c of combs) {
      const a = c.l[c.pl], b = c.r[c.pr];
      c.dl = c.dl * 0.58 + a * 0.42; c.dr = c.dr * 0.58 + b * 0.42;
      c.l[c.pl] = l * 0.82 + r * 0.18 + c.dl * c.feedback;
      c.r[c.pr] = r * 0.82 + l * 0.18 + c.dr * c.feedback;
      wetL += a; wetR += b;
      c.pl = (c.pl + 1) % c.l.length; c.pr = (c.pr + 1) % c.r.length;
    }
    bus.left[i] += wetL * 0.095;
    bus.right[i] += wetR * 0.095;
  }
}

function master(bus) {
  let previousL = 0, previousR = 0, dcL = 0, dcR = 0, peak = 0;
  for (let i = 0; i < bus.length; i++) {
    const t = i / RATE;
    const fade = smooth(t / 0.018) * smooth((bus.duration - t) / 1.05);
    // The last musical phrase recedes while the ending copy holds.
    const ending = 1 - 0.45 * smooth((t - (bus.duration - 4.4)) / 4.4);
    const rawL = bus.left[i] * fade * ending, rawR = bus.right[i] * fade * ending;
    dcL = rawL - previousL + 0.9988 * dcL;
    dcR = rawR - previousR + 0.9988 * dcR;
    previousL = rawL; previousR = rawR;
    // Gentle bounded saturation softens combined strikes; peak scaling below
    // gives 2.2 dB sample headroom for the final AAC encode.
    const l = Math.tanh(dcL * 1.28) / 1.28;
    const r = Math.tanh(dcR * 1.28) / 1.28;
    bus.left[i] = l; bus.right[i] = r;
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
  }
  if (!(peak > 0) || !Number.isFinite(peak)) throw new Error('Score has no finite nonzero audio.');
  const gain = 10 ** (-2.2 / 20) / peak;
  let sum = 0, max = 0, correlation = 0, energyL = 0, energyR = 0, clipped = 0;
  for (let i = 0; i < bus.length; i++) {
    bus.left[i] *= gain; bus.right[i] *= gain;
    const l = bus.left[i], r = bus.right[i];
    sum += l * l + r * r;
    energyL += l * l; energyR += r * r; correlation += l * r;
    max = Math.max(max, Math.abs(l), Math.abs(r));
    if (Math.abs(l) >= 1) clipped++;
    if (Math.abs(r) >= 1) clipped++;
  }
  return {
    sample_peak_dbfs: 20 * Math.log10(max),
    rms_dbfs: 20 * Math.log10(Math.sqrt(sum / (2 * bus.length))),
    stereo_correlation: correlation / Math.sqrt(energyL * energyR),
    normalization_gain_db: 20 * Math.log10(gain),
    clipped_samples: clipped,
  };
}

function wav(bus) {
  const bytes = bus.length * 4, out = Buffer.alloc(44 + bytes);
  out.write('RIFF', 0); out.writeUInt32LE(36 + bytes, 4); out.write('WAVE', 8);
  out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22); out.writeUInt32LE(RATE, 24); out.writeUInt32LE(RATE * 4, 28);
  out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(bytes, 40);
  const rnd = random(0x4f50454e);
  for (let i = 0; i < bus.length; i++) {
    // One LSB triangular dither prevents a quantization staircase in the tail.
    const l = clamp(bus.left[i] + (rnd() - rnd()) / 65536, -1, 1);
    const r = clamp(bus.right[i] + (rnd() - rnd()) / 65536, -1, 1);
    out.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    out.writeInt16LE(Math.round(r * 32767), 46 + i * 4);
  }
  return out;
}

export async function renderScore({ planPath, outputPath, reportPath }) {
  const raw = JSON.parse(await readFile(resolve(planPath), 'utf8'));
  const validation=validatePlan(raw);
  if(!validation.valid)throw new Error(validation.errors.join('\n'));
  const eventTimes=new Map(raw.events.map(e=>[e.id,e.at]));
  const plan={...raw,sound_cues:raw.sound_cues.map(c=>({...c,at:eventTimes.get(c.event)+(c.offset??0)}))};
  if (plan.video.audio === 'forbidden') throw new Error('The production plan forbids an audio track.');
  const bus = makeBus(plan.video.duration);
  const harmony = writeMusic(bus, plan);
  const events = new Map(plan.events.map(event => [event.id, event]));
  const cues = plan.sound_cues.map(cue => addObjectCue(bus, cue, events.get(cue.event)));
  room(bus);
  const measurements = master(bus);
  const report = {
    title: 'One Form, Every Motion — original score',
    origin: 'Synthesized from original oscillators and deterministic noise; no external samples or recordings.',
    plan: resolve(planPath), duration: plan.video.duration, sample_rate: RATE,
    channels: 2, format: 'PCM 16-bit', edit_pulse_seconds: raw.creative.phases.map(p=>p.seconds_per_look),
    event_timing: 'Pitched pulses, percussion and object accents follow the same accelerating cut-event clock.',
    measurements, cues, harmony,
    review: { objective_audio_check: 'complete', listening: 'not performed by this script', encoded_av_alignment: 'not performed by this script' },
  };
  await mkdir(dirname(resolve(outputPath)), { recursive: true });
  await writeFile(resolve(outputPath), wav(bus));
  const destination = reportPath ? resolve(reportPath) : resolve(outputPath).replace(/\.wav$/i, '') + '.json';
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, JSON.stringify(report, null, 2) + '\n');
  return { output: resolve(outputPath), report: destination, duration: report.duration, sample_rate: RATE, channels: 2, edit_pulse_seconds: report.edit_pulse_seconds, cues: cues.length, ...measurements };
}

async function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    process.stdout.write('Usage: node tools/showreel-score.mjs --plan PLAN.json --output SCORE.wav [--report REPORT.json]\nOriginal accelerating stereo score; all pulses follow the edit plan.\n');
    return;
  }
  const options = {};
  for (let i = 0; i < argv.length; i++) {
    const option = argv[i];
    if (!['--plan', '--output', '--report'].includes(option)) throw new Error(`Unknown option: ${option}`);
    const value = argv[++i];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${option}`);
    options[option.slice(2)] = value;
  }
  if (!options.plan || !options.output) throw new Error('Both --plan and --output are required.');
  if (!/\.wav$/i.test(options.output)) throw new Error('--output must end in .wav.');
  const result = await renderScore({ planPath: options.plan, outputPath: options.output, reportPath: options.report });
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => { process.stderr.write(`Showreel score failed: ${error.message}\n`); process.exitCode = 1; });
}
