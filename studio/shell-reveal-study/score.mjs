#!/usr/bin/env node
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {encodeWave} from '../../skills/motion-soundtrack/scripts/render-score.mjs';

const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const db = value => value > 0 ? 20 * Math.log10(value) : null;
const amplitude = value => 10 ** (value / 20);
const finite = (value, name, minimum = -Infinity) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum) throw new Error(`${name} must be finite and at least ${minimum}.`);
  return value;
};
function randomFor(seed, id) {
  for (const letter of id) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
  let state = seed >>> 0 || 1;
  return () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 2147483648 - 1; };
}
function peakLevel(samples, targetDb) {
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  const gain = peak ? amplitude(targetDb) / peak : 0;
  for (let i = 0; i < samples.length; i++) samples[i] *= gain;
  return samples;
}
function makeSource(material, role, duration, params, rate, seed) {
  const samples = new Float64Array(Math.round(duration * rate));
  const random = randomFor(seed, `${material}:${role}`);
  const lowCoefficient = 1 - Math.exp(-2 * Math.PI * (material === 'rubber' ? 820 : material === 'copper' ? 4700 : 6900) / rate);
  const bottomCoefficient = 1 - Math.exp(-2 * Math.PI * (material === 'rubber' ? 110 : 680) / rate);
  let low = 0, bottom = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate, u = t / duration;
    const noise = random();
    low += lowCoefficient * (noise - low);
    bottom += bottomCoefficient * (low - bottom);
    const texture = low - bottom;
    let value;
    if (role === 'preparation') {
      const envelope = smooth(u / .23) * (0.15 + .85 * u * u) * smooth((1 - u) / .12);
      if (material === 'rubber') {
        // Smooth strain stays above sub-bass and ends without a second impact.
        const phase = 2 * Math.PI * (154 * t + 52 * t * t / duration);
        value = envelope * (.47 * texture + .42 * Math.sin(phase) + .08 * Math.sin(phase * 1.94));
      } else {
        // Grain density, not a full-band sweep, increases with visible strain.
        const grain = (.28 + .72 * Math.max(0, Math.sin(2 * Math.PI * (11 * t + 13 * t * u))) ** 6);
        value = envelope * texture * grain;
        if (material === 'copper') value += envelope * .05 * Math.sin(2 * Math.PI * 1070 * t);
      }
    } else if (role === 'release') {
      const edge = smooth(t / params.attack_seconds) * smooth((duration - 1 / rate - t) / Math.min(.025, duration / 3));
      if (material === 'rubber') {
        const tau = .057;
        const phase = 2 * Math.PI * (174 * t + 112 * tau * (1 - Math.exp(-t / tau)));
        value = edge * Math.exp(-t / .057) * (.85 * Math.sin(phase) + .18 * texture);
      } else if (material === 'copper') {
        value = edge * (.56 * texture * Math.exp(-t / .012) + .49 * Math.sin(2 * Math.PI * 1060 * t) * Math.exp(-t / .022));
      } else {
        value = edge * (.82 * texture * Math.exp(-t / .012) + .22 * Math.sin(2 * Math.PI * 2310 * t) * Math.exp(-t / .017));
      }
    } else {
      const edge = smooth(t / .004) * smooth((duration - 1 / rate - t) / .045);
      if (material === 'rubber') {
        value = edge * Math.exp(-t / .065) * (.82 * texture + .11 * Math.sin(2 * Math.PI * 205 * t));
      } else {
        let resonance = 0;
        for (const [frequency, gain, damping] of params.modes) resonance += gain * Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t / damping);
        value = edge * (resonance + .07 * texture * Math.exp(-t / .023));
      }
    }
    samples[i] = value;
  }
  samples[0] = 0; samples[samples.length - 1] = 0;
  return peakLevel(samples, params[`${role === 'tail' ? 'tail' : role}_peak_db`]);
}
function measureAnchor(samples, rate, windowMs) {
  const width = Math.max(1, Math.round(windowMs * rate / 1000));
  if (width > samples.length) throw new Error('The anchor window exceeds its source.');
  let energy = 0;
  for (let i = 0; i < width; i++) energy += samples[i] ** 2;
  let maximum = energy, first = 0;
  for (let start = 1; start + width <= samples.length; start++) {
    energy += samples[start + width - 1] ** 2 - samples[start - 1] ** 2;
    if (energy > maximum) { maximum = energy; first = start; }
  }
  return {sample: first + Math.floor(width / 2), window_samples: width, window_start_sample: first, rms: Math.sqrt(maximum / width)};
}
function put(stem, source, at, rate, pan = 0) {
  const first = Math.round(at * rate);
  if (first < 0 || first + source.length > stem[0].length) throw new Error('An authored cue exceeds the film bounds; revise the plan or its tail.');
  const gains = [Math.cos((pan + 1) * Math.PI / 4), Math.sin((pan + 1) * Math.PI / 4)];
  for (let i = 0; i < source.length; i++) for (let ch = 0; ch < 2; ch++) stem[ch][first + i] += source[i] * gains[ch];
  return first;
}
function measurements(channels, rate) {
  let peak = 0, square = 0, first = null, last = null;
  for (let i = 0; i < channels[0].length; i++) for (const channel of channels) {
    const value = Math.round(channel[i] * 32767) / 32768;
    peak = Math.max(peak, Math.abs(value)); square += value * value;
    if (value) { first ??= i; last = i; }
  }
  return {sample_peak_dbfs: db(peak), rms_dbfs: db(Math.sqrt(square / (channels.length * channels[0].length))), first_nonzero_sample: first, last_nonzero_sample: last, last_nonzero_seconds: last === null ? null : last / rate};
}
export function buildScore(plan, design) {
  const duration = finite(plan.video?.duration, 'video.duration', .01), rate = finite(design.sample_rate, 'sample_rate', 8000);
  if (!Number.isInteger(rate) || rate > 96000) throw new Error('sample_rate must be an integer no greater than 96000.');
  if (plan.video.audio !== 'required') throw new Error('This audible study requires video.audio="required".');
  if (!Array.isArray(plan.events) || !Array.isArray(plan.study?.cycles) || !plan.study.cycles.length) throw new Error('The plan needs events and material cycles.');
  const events = new Map();
  for (const event of plan.events) {
    if (typeof event.id !== 'string' || !event.id || events.has(event.id)) throw new Error('Event ids must be nonempty and unique.');
    const at = finite(event.at, `event ${event.id}`, 0);
    if (at >= duration) throw new Error('A release event must occur before the film ends.');
    events.set(event.id, at);
  }
  const length = Math.round(duration * rate);
  const stems = Object.fromEntries(['preparation', 'release', 'material-tail'].map(name => [name, [new Float64Array(length), new Float64Array(length)]]));
  const cues = [], assets = [], quiet = [];
  let previousEnd = 0;
  for (const cycle of plan.study.cycles) {
    const at = events.get(cycle.event), params = design.materials[cycle.material];
    if (at === undefined || !params) throw new Error(`Unknown event or material in ${cycle.id}.`);
    const prepare = finite(cycle.prepare, `${cycle.id}.prepare`, .03);
    const prep = makeSource(cycle.material, 'preparation', prepare, params, rate, design.seed);
    const release = makeSource(cycle.material, 'release', params.release_seconds, params, rate, design.seed);
    const tail = makeSource(cycle.material, 'tail', params.tail_seconds, params, rate, design.seed);
    const anchor = measureAnchor(release, rate, design.anchor.window_ms);
    const eventSample = Math.round(at * rate);
    const startSample = eventSample - anchor.sample;
    const prepAt = at - prepare;
    const releaseAt = startSample / rate;
    const tailAt = at + params.tail_offset_seconds;
    if (prepAt < previousEnd - 1 / rate) throw new Error('Cycles overlap a preceding material tail; author the overlap explicitly before rendering.');
    if (prepAt > previousEnd) quiet.push({start: previousEnd, end: prepAt, purpose: 'foreground withdrawn; no music or ambience added'});
    put(stems.preparation, prep, prepAt, rate);
    put(stems.release, release, releaseAt, rate);
    put(stems['material-tail'], tail, tailAt, rate, params.tail_pan);
    previousEnd = Math.max(at, releaseAt + release.length / rate, tailAt + tail.length / rate);
    cues.push({id: `${cycle.id}-release`, event: cycle.event, material: cycle.material, event_seconds: at, preparation: {at: prepAt, duration: prep.length / rate}, release: {at: releaseAt, duration: release.length / rate, asset_anchor: anchor.sample / rate, asset_anchor_sample: anchor.sample, method: design.anchor.method, window_samples: anchor.window_samples, aligned_anchor_sample: startSample + anchor.sample, anchor_error_ms: ((startSample + anchor.sample) / rate - at) * 1000}, material_tail: {at: tailAt, duration: tail.length / rate}, listening_review: 'not-reviewed'});
    assets.push({name: `${cycle.id}.release-source.wav`, channels: [release, release]});
  }
  if (previousEnd < duration) quiet.push({start: previousEnd, end: duration, purpose: 'complete final decay then intentional quiet'});
  const gain = amplitude(finite(design.master_gain_db, 'master_gain_db'));
  const mix = [new Float64Array(length), new Float64Array(length)];
  for (const stem of Object.values(stems)) for (let ch = 0; ch < 2; ch++) for (let i = 0; i < length; i++) {
    stem[ch][i] *= gain; mix[ch][i] += stem[ch][i];
  }
  let peak = 0;
  for (const channel of mix) for (const value of channel) peak = Math.max(peak, Math.abs(value));
  if (!Number.isFinite(peak) || peak > amplitude(-1)) throw new Error('PCM headroom is insufficient; change explicit gains rather than silently limiting the mix.');
  const report = {schema_version: 1, status: 'rendered-technical-study', duration: length / rate, sample_rate: rate, channels: 2, source: design.source, processing: 'Deterministic synthesis; explicit per-source sample-peak scaling and common master gain. No limiter, compressor, automatic loudness normalization, music or voice.', metric_domain: 'encoded PCM16 sample values, not true peak or LUFS', mix: measurements(mix, rate), stems: Object.fromEntries(Object.entries(stems).map(([name, channels]) => [name, measurements(channels, rate)])), cues, quiet_intervals: quiet, anchor_definition: design.anchor, listening_review: 'not-reviewed', encoded_delivery_review: 'not-performed'};
  return {rate, stems, mix, assets, report};
}
export async function writeStudyScore(out, planPath = new URL('./plan.json', import.meta.url)) {
  const plan = JSON.parse(await readFile(planPath, 'utf8'));
  const design = JSON.parse(await readFile(new URL('./sound-design.json', import.meta.url), 'utf8'));
  const result = buildScore(plan, design);
  out = resolve(out);
  await mkdir(join(out, 'cue-assets'), {recursive: true});
  for (const [name, channels] of [...Object.entries(result.stems), ['mix', result.mix]]) await writeFile(join(out, `audio.${name}.wav`), encodeWave(channels, result.rate));
  for (const asset of result.assets) await writeFile(join(out, 'cue-assets', asset.name), encodeWave(asset.channels, result.rate));
  await writeFile(join(out, 'audio.report.json'), JSON.stringify(result.report, null, 2) + '\n');
  return result.report;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length > 4) throw new Error('Usage: node studio/shell-reveal-study/score.mjs [OUTPUT_DIRECTORY] [PLAN.json]');
    const report = await writeStudyScore(process.argv[2] ?? 'dist/shell-reveal-study', process.argv[3] ? resolve(process.argv[3]) : undefined);
    console.log(JSON.stringify(report, null, 2));
  } catch (error) { console.error(`Shell reveal score failed: ${error.message}`); process.exitCode = 1; }
}
