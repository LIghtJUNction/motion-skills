#!/usr/bin/env node
import { spawn, execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, mkdir, open, realpath, stat, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const MAX_FRAMES = 250000, MAX_PIXELS = 4 * 1024 * 1024;
const help = `Measure temporal change in an encoded video, including optional fixed regions.

Usage:
  node measure-motion.mjs --video FILE --out DIR [--region id:x,y,width,height]
                         [--threshold 0.002] [--min-still 0.5] [--width 320]

Repeat --region for up to seven additional regions. Coordinates are normalized
to the encoded pixel frame; display rotation is not applied. The full frame is
always measured. --width limits analysis width (16..2048); no upscaling occurs.
Threshold is mean absolute gray8 difference / 255, not a universal freeze test.
Native decoded frames and timestamps are retained; there is no FPS resampling.
Each region summarizes low-change time and how concentrated the changes are.
--min-still filters interval lists. Shorter runs count in the summary too.
FFPROBE_PATH / FFMPEG_PATH select executables. No npm dependencies are required.

Writes report.json and plot.svg without replacing files. Exit 0 means measurement
completed, never approval. Low-change intervals need interpretation against the
shot plan; camera motion or noise can hide a frozen subject. Regions do not track
objects. Playback, sound, seek determinism and loop continuity remain unreviewed.
`;

export function meanDifference(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array) || !a.length || a.length !== b.length) {
    throw new Error('Difference requires equally sized, nonempty byte arrays.');
  }
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / (a.length * 255);
}

/** Keep two frames and at most one partial frame; retain only scalar changes. */
export class GrayFrames {
  constructor(bytes) {
    if (!Number.isInteger(bytes) || bytes < 1 || bytes > MAX_PIXELS) throw new Error('Invalid analysis frame size.');
    this.bytes = bytes; this.pending = Buffer.alloc(0); this.changes = []; this.first = null; this.previous = null;
  }
  push(chunk) {
    if (!(chunk instanceof Uint8Array)) throw new Error('Raw video chunks must be bytes.');
    let data = this.pending.length ? Buffer.concat([this.pending, chunk]) : Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
    while (data.length >= this.bytes) {
      if (this.changes.length >= MAX_FRAMES) throw new Error(`More than ${MAX_FRAMES} frames; split the review into scoped exports.`);
      const frame = data.subarray(0, this.bytes);
      this.changes.push(this.previous ? meanDifference(this.previous, frame) : null);
      if (!this.first) this.first = Buffer.from(frame);
      this.previous = Buffer.from(frame);
      data = data.subarray(this.bytes);
    }
    this.pending = Buffer.from(data);
  }
  finish() {
    if (this.pending.length) throw new Error('Decoder returned an incomplete raw frame.');
    if (this.changes.length < 2) throw new Error('At least two decoded frames are required; temporal measurement is incomplete.');
    return { changes: this.changes, endpoint_difference: meanDifference(this.previous, this.first) };
  }
}

/** Single pass with constant extra space. Times preserve the input PTS and frame indices start at zero. */
export function summarizeSamples(samples, { threshold } = {}) {
  return scanSamples(samples, { threshold }, false);
}

export function analyzeSamples(samples, options) {
  return scanSamples(samples, options, true);
}

function scanSamples(samples, { threshold = 0.002, minStill = 0.5, finalDuration = null } = {}, details) {
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1 || !Number.isFinite(minStill) || minStill <= 0) {
    throw new Error('Threshold must be in [0,1] and minimum still duration must be positive.');
  }
  if (!Array.isArray(samples) || samples.length < 2) throw new Error('At least two timestamped samples are required.');
  if (finalDuration !== null && (!Number.isFinite(finalDuration) || finalDuration <= 0)) throw new Error('Invalid final frame duration.');
  const intervals = [], longFrames = [];
  // Count single low-change pairs bounded by motion. A sustained hold breaks the sequence.
  const spacing = new Map();
  let lowPairs = 0, isolatedPairs = 0, previousPair = null;
  let active = null, longest = null, lowSeconds = 0, totalChange = 0, rateEnergy = 0;
  const flush = () => {
    if (!active) return;
    const { start, end, first_frame, last_frame } = active;
    const duration = end - start;
    lowSeconds += duration;
    if (!longest || duration > longest.duration + 1e-10) longest = { start, end, duration, first_frame, last_frame };
    if (details && active.first_frame > 0 && active.last_frame < samples.length - 1 &&
        active.last_frame === active.first_frame + 1) {
      isolatedPairs++;
      if (previousPair !== null) {
        const frames = active.last_frame - previousPair;
        spacing.set(frames, (spacing.get(frames) ?? 0) + 1);
      }
      previousPair = active.last_frame;
    } else previousPair = null;
    if (details && duration + 1e-10 >= minStill) intervals.push({ ...active, duration });
    active = null;
  };
  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i];
    if (!Number.isFinite(sample?.time) || sample.time < 0 || (i && sample.time <= samples[i - 1].time)) {
      throw new Error('Decoded timestamps must be finite, nonnegative and strictly increasing.');
    }
    if (!i) {
      if (sample.change !== null) throw new Error('The first sample has no preceding-frame difference.');
      continue;
    }
    if (!Number.isFinite(sample.change) || sample.change < 0 || sample.change > 1) throw new Error('Invalid normalized frame difference.');
    const before = samples[i - 1].time, gap = sample.time - before;
    totalChange += sample.change;
    rateEnergy += sample.change * sample.change / gap;
    if (details && gap + 1e-10 >= minStill) longFrames.push({ frame: i - 1, start: before, end: sample.time, duration: gap, source: 'next decoded PTS' });
    if (sample.change <= threshold) {
      lowPairs++;
      if (!active) active = { start: before, end: sample.time, first_frame: i - 1, last_frame: i, max_difference: sample.change };
      else { active.end = sample.time; active.last_frame = i; active.max_difference = Math.max(active.max_difference, sample.change); }
    } else flush();
  }
  flush();
  const lastTime = samples.at(-1).time;
  const seconds = lastTime - samples[0].time;
  // Squared time-weighted mean rate divided by mean squared rate. A constant
  // rate scores one even with uneven PTS. Identical frames have no rate to compare.
  const summary = {
    comparison_seconds: seconds,
    low_change_fraction: Math.min(1, lowSeconds / seconds),
    longest_low_change: longest,
    effective_change_fraction: rateEnergy === 0 ? null : Math.min(1, totalChange ** 2 / (seconds * rateEnergy)),
  };
  if (!details) return summary;
  if (finalDuration !== null && finalDuration + 1e-10 >= minStill) longFrames.push({
    frame: samples.length - 1, start: lastTime, end: lastTime + finalDuration, duration: finalDuration, source: 'decoder frame duration',
  });
  return {
    temporal_summary: summary,
    low_change_intervals: intervals, long_presentation_intervals: longFrames,
    low_change_spacing: {
      adjacent_pairs: samples.length - 1, low_pairs: lowPairs, isolated_pairs: isolatedPairs,
      gaps: [...spacing].map(([frames, count]) => ({ frames, count }))
        .sort((a, b) => b.count - a.count || a.frames - b.frames),
    },
    comparison_coverage: { start: samples[0].time, end: lastTime },
    final_frame_duration: finalDuration,
    // Adjacent differences do not establish what happens beyond the last PTS.
    presentation_end: finalDuration === null ? null : lastTime + finalDuration,
  };
}

export function regionPixels(region, width, height, limit = 320) {
  if (![width, height, limit].every(Number.isInteger) || width <= 0 || height <= 0 || limit <= 0) throw new Error('Region dimensions and analysis width must be positive integers.');
  const [x, y, w, h] = region.bounds;
  if (![x, y, w, h].every(Number.isFinite) || x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1 || y + h > 1) {
    throw new Error(`Region ${region.id} must fit normalized [0,1] bounds.`);
  }
  const left = Math.floor(x * width), top = Math.floor(y * height);
  const cropWidth = Math.min(width, Math.ceil((x + w) * width)) - left;
  const cropHeight = Math.min(height, Math.ceil((y + h) * height)) - top;
  const analysisWidth = Math.min(cropWidth, limit), analysisHeight = Math.max(1, Math.round(cropHeight * analysisWidth / cropWidth));
  if (analysisWidth * analysisHeight > MAX_PIXELS) throw new Error('Analysis frame is too large; lower --width.');
  return { x: left, y: top, width: cropWidth, height: cropHeight, analysis_width: analysisWidth, analysis_height: analysisHeight };
}

function parseArgs(argv) {
  const options = { threshold: 0.002, minStill: 0.5, width: 320, regions: [{ id: 'full', bounds: [0, 0, 1, 1] }] }, seen = new Set();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') return { help: true };
    if (!['--video', '--out', '--region', '--threshold', '--min-still', '--width'].includes(arg)) throw new Error(`Unknown option: ${arg}`);
    const value = argv[++i];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}.`);
    if (arg !== '--region' && seen.has(arg)) throw new Error(`Duplicate option: ${arg}`);
    seen.add(arg);
    if (arg === '--region') {
      const match = /^([a-z0-9][a-z0-9-]{0,63}):(.+)$/.exec(value);
      if (!match) throw new Error('Use --region id:x,y,width,height with a lowercase identifier.');
      const bounds = match[2].split(',').map(Number);
      if (bounds.length !== 4 || match[2].split(',').some(item => !item.trim()) || options.regions.some(item => item.id === match[1])) throw new Error('Region bounds must have four numbers and region identifiers must be unique.');
      options.regions.push({ id: match[1], bounds });
    } else if (arg === '--video' || arg === '--out') options[arg.slice(2)] = resolve(value);
    else options[arg === '--min-still' ? 'minStill' : arg.slice(2)] = Number(value);
  }
  if (!options.video || !options.out) throw new Error('Both --video and --out are required.');
  if (options.regions.length > 8) throw new Error('Use at most seven additional regions.');
  if (!Number.isInteger(options.width) || options.width < 16 || options.width > 2048) throw new Error('--width must be an integer from 16 to 2048.');
  analyzeSamples([{ time: 0, change: null }, { time: 1, change: 0 }], options);
  return options;
}

async function run(executable, args) {
  const { stdout } = await execute(executable, args, { encoding: 'utf8', maxBuffer: 2 * 1024 * 1024, timeout: 30000 });
  return stdout;
}

async function hashFile(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}

export async function decodeRegion(video, index, pixels, ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg') {
  const collector = new GrayFrames(pixels.analysis_width * pixels.analysis_height), timestamps = [];
  const filter = `setpts=PTS-STARTPTS,format=gray,crop=${pixels.width}:${pixels.height}:${pixels.x}:${pixels.y}:exact=1,scale=${pixels.analysis_width}:${pixels.analysis_height}:flags=area,showinfo`;
  const child = spawn(ffmpeg, ['-hide_banner', '-nostdin', '-loglevel', 'info', '-xerror', '-noautorotate', '-i', video,
    '-map', `0:${index}`, '-an', '-sn', '-dn', '-vf', filter, '-fps_mode', 'passthrough', '-threads', '1', '-pix_fmt', 'gray', '-f', 'rawvideo', 'pipe:1'],
  { stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000, killSignal: 'SIGKILL' });
  let carry = '', errorTail = '', failure = null, timeBase = null;
  const fail = error => { failure ??= error; child.kill('SIGKILL'); };
  const line = text => {
    const base = /config in time_base:\s*(\d+)\/(\d+)/.exec(text);
    if (base) {
      const numerator = Number(base[1]), denominator = Number(base[2]);
      if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || numerator <= 0 || denominator <= 0) throw new Error('Invalid decoder time base.');
      timeBase = numerator / denominator;
    }
    const match = /\bn:\s*(\d+)\s+pts:\s*(-?\d+)\s+pts_time:([^\s]+)/.exec(text);
    if (match) {
      const frame = Number(match[1]), ticks = Number(match[2]), duration = /\bduration:\s*(-?\d+)/.exec(text);
      if (!Number.isSafeInteger(frame) || frame >= MAX_FRAMES || !Number.isSafeInteger(ticks) || !timeBase || timestamps[frame]) throw new Error('Invalid or duplicate decoder frame timing.');
      const durationTicks = duration ? Number(duration[1]) : null;
      timestamps[frame] = { time: ticks * timeBase, duration: Number.isSafeInteger(durationTicks) && durationTicks > 0 ? durationTicks * timeBase : null };
    }
  };
  child.stdout.on('data', chunk => { try { collector.push(chunk); } catch (error) { fail(error); } });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', chunk => {
    errorTail = (errorTail + chunk).slice(-4000); carry += chunk;
    const lines = carry.split('\n'); carry = lines.pop();
    try { for (const item of lines) line(item); if (carry.length > 65536) throw new Error('Unexpectedly long decoder log line.'); }
    catch (error) { fail(error); }
  });
  await new Promise((accept, reject) => {
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (failure) reject(failure);
      else if (code !== 0) reject(new Error(`FFmpeg decoding failed (${signal || code}): ${errorTail.trim()}`));
      else accept();
    });
  });
  if (carry) line(carry);
  const result = collector.finish();
  if (timestamps.length !== result.changes.length || result.changes.some((_, i) => !timestamps[i])) throw new Error('Decoded frames and timestamps do not match.');
  return { samples: result.changes.map((change, i) => ({ time: timestamps[i].time, change })),
    finalDuration: timestamps.at(-1).duration, endpoint_difference: result.endpoint_difference };
}

function escape(value) { return String(value).replace(/[&<>"']/g, item => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[item])); }
function plot(report) {
  const width = 1000, height = 100 + report.regions.length * 170;
  const body = report.regions.map((region, index) => {
    const top = 105 + index * 170, samples = region.samples.slice(1);
    const max = samples.reduce((value, sample) => Math.max(value, sample.change), Math.max(report.parameters.threshold, 0.0001));
    const end = region.comparison_coverage.end, x = time => 70 + time / end * 890, y = change => top + 100 - change / max * 100;
    // Preserve local peaks in a bounded display path; JSON retains every sample.
    const stride = Math.max(1, Math.ceil(samples.length / 1600)), points = [];
    for (let i = 0; i < samples.length; i += stride) {
      const group = samples.slice(i, i + stride), peak = group.reduce((a, b) => a.change > b.change ? a : b);
      points.push(`${x(peak.time).toFixed(2)},${y(peak.change).toFixed(2)}`);
    }
    const bands = region.low_change_intervals.map(interval => `<rect x="${x(interval.start)}" y="${top}" width="${x(interval.end) - x(interval.start)}" height="100" fill="#e8b453" opacity=".3"/>`).join('');
    return `<g><text x="70" y="${top - 12}" font-size="16">${escape(region.id)} · ${region.frame_count} frames · ${region.low_change_intervals.length} low-change candidates</text>${bands}<path d="M70 ${top}V${top + 100}H960" fill="none" stroke="#adb5bd"/><path d="M70 ${y(report.parameters.threshold)}H960" stroke="#a96b13" stroke-dasharray="4 4"/><polyline points="${points.join(' ')}" fill="none" stroke="#205a72" stroke-width="1"/><text x="62" y="${top + 5}" text-anchor="end" font-size="12">${max.toFixed(4)}</text><text x="62" y="${top + 100}" text-anchor="end" font-size="12">0</text><text x="70" y="${top + 120}" font-size="12">0 s</text><text x="960" y="${top + 120}" text-anchor="end" font-size="12">${end.toFixed(3)} s</text></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Adjacent-frame difference measurements; low-change candidates require review"><rect width="100%" height="100%" fill="#fafaf8"/><g font-family="sans-serif" fill="#263238"><text x="70" y="32" font-size="23">Temporal change measurements</text><text x="70" y="57" font-size="13">Gray8 mean difference / 255. Amber: low-change candidates. Dashed: threshold. Each panel has its own scale.</text><text x="70" y="77" font-size="13">No FPS resampling. Plot keeps bucket peaks; report.json keeps all samples. No visual or playback approval.</text>${body}</g></svg>\n`;
}

export async function measureMotion(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) { process.stdout.write(help); return 0; }
  const video = await realpath(options.video);
  if (!(await stat(video)).isFile()) throw new Error('Video must be a regular file.');
  await mkdir(options.out, { recursive: true });
  const reportPath = join(options.out, 'report.json'), plotPath = join(options.out, 'plot.svg');
  for (const path of [reportPath, plotPath]) {
    try { await lstat(path); throw new Error(`Output already exists: ${path}`); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  const handle = await open(reportPath, 'wx');
  const report = {
    schema_version: 1, generated_at: new Date().toISOString(), status: 'running', input: { video },
    parameters: { threshold: options.threshold, min_still_seconds: options.minStill, analysis_width_limit: options.width,
      frame_selection: 'all native decoded frames', display_rotation: 'not applied', metric: 'mean absolute gray8 difference / 255' },
    regions: [], review: { visual: 'not-reviewed', playback: 'not-reviewed', sound: 'not-reviewed', seek_determinism: 'not-reviewed', loop_continuity: 'not-reviewed' },
    limitations: [
      'Low-change intervals are candidates, including intentional holds; interpret them against the shot plan.',
      'Effective change fraction describes how evenly change is distributed in time. Cuts can concentrate it, flicker can spread it, and zero change yields null.',
      'Spacing counts decoded frame indices between isolated low-change pairs. It cannot identify an original frame rate.',
      'Noise, camera motion, lighting or other objects can conceal a frozen subject. Fixed regions do not track objects.',
      'Crop rounding, gray conversion and spatial downsampling affect differences; choose thresholds and regions for this subject.',
      'Endpoint difference does not establish loop continuity; declared cut loops can have different endpoints.',
      'Comparison intervals end at the last decoded PTS. A known final frame duration is reported separately.',
    ],
  };
  let code = 1;
  try {
    const ffprobe = process.env.FFPROBE_PATH || 'ffprobe', ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
    report.input.sha256 = await hashFile(video);
    const probe = JSON.parse(await run(ffprobe, ['-v', 'error', '-show_streams', '-of', 'json', video]));
    const streams = probe.streams?.filter(item => item.codec_type === 'video' && !item.disposition?.attached_pic);
    if (!streams || streams.length !== 1) throw new Error('Expected exactly one primary video stream.');
    const source = streams[0];
    if (![source.index, source.width, source.height].every(Number.isInteger) || source.width <= 0 || source.height <= 0) throw new Error('Video dimensions or stream index are invalid.');
    report.input = { ...report.input, stream_index: source.index, width: source.width, height: source.height, start_time: source.start_time ?? null,
      time_base: source.time_base ?? null, rotation: source.side_data_list?.find(item => item.rotation !== undefined)?.rotation ?? 0 };
    report.tools = { ffmpeg: (await run(ffmpeg, ['-version'])).split('\n')[0], ffprobe: (await run(ffprobe, ['-version'])).split('\n')[0] };
    for (const region of options.regions) {
      const pixels = regionPixels(region, source.width, source.height, options.width);
      const decoded = await decodeRegion(video, source.index, pixels, ffmpeg);
      report.regions.push({ id: region.id, normalized_bounds: region.bounds, pixels, frame_count: decoded.samples.length,
        ...analyzeSamples(decoded.samples, { ...options, finalDuration: decoded.finalDuration }),
        last_to_first_difference: decoded.endpoint_difference, samples: decoded.samples });
    }
    if (await hashFile(video) !== report.input.sha256) throw new Error('Input changed during measurement; discard these results and review a stable export.');
    await writeFile(plotPath, plot(report), { flag: 'wx' });
    report.plot = 'plot.svg'; report.status = 'measured'; code = 0;
  } catch (error) { report.status = 'failed'; report.error = error.message; }
  finally {
    report.completed_at = new Date().toISOString();
    try { await handle.writeFile(`${JSON.stringify(report, null, 2)}\n`); } finally { await handle.close(); }
  }
  process.stdout.write(`Report: ${reportPath}\nMeasurement: ${report.status}. Playback and other review scopes: not-reviewed.\n`);
  if (code) process.stderr.write(`${report.error}\n`);
  return code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  measureMotion().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write(`Motion measurement failed: ${error.message}\n`); process.exitCode = 1;
  });
}
