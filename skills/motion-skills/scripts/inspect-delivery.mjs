#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { lstat, mkdir, open, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { compilePlan, parseFps, tolerance } from './production-plan.mjs';
import { decodeRegion, regionPixels, summarizeSamples } from './measure-motion.mjs';

const execute = promisify(execFile);
const help = `Inspect an encoded film against its production plan.

Usage:
  node inspect-delivery.mjs --video FILE --plan PLAN --out DIR [--probe-only] [--strict-timing]

Writes report.json, sampled PNGs and contact-sheet.html into DIR.
Measures whole-frame change across native timestamps and within each planned shot.
Existing output files are never replaced. Choose a fresh directory for another run.
--probe-only checks encoded metadata and explicitly leaves sampling undone.
--strict-timing requires the exact encoded frame count and video-track duration.
FFPROBE_PATH / FFMPEG_PATH can select the corresponding executables.
Visual, playback and audio-sync review always remain not-reviewed.
`;

function finite(value) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function rate(value) {
  try {
    const result = parseFps(value);
    return Number.isFinite(result) && result > 0 ? result : null;
  } catch { return null; }
}

function matroskaDuration(stream, end, packets) {
  const start = finite(stream.start_time);
  // With missing leading PTS, a reordered frame can supply a misleading start_time.
  const badPictureStart = stream.codec_type === 'video' && Array.isArray(packets) && packets.some(packet => {
    if (!packet || packet.stream_index !== stream.index) return false;
    const pts = finite(packet.pts_time);
    return pts === null || pts < start;
  });
  if (start === null || badPictureStart) return { value: null, source: 'unreliable Matroska start timestamp' };

  // Codec delay shifts demuxed audio timestamps earlier than Lavf's millisecond clock.
  const padding = finite(stream.initial_padding), sampleRate = finite(stream.sample_rate);
  if (stream.codec_type === 'audio' && padding > 0 && sampleRate > 0) {
    const delay = Math.round(1000 * padding / sampleRate) / 1000;
    return { value: end - start - delay, source: 'stream.tags.DURATION - stream.start_time - codec delay' };
  }
  return { value: end - start, source: start === 0 ? 'stream.tags.DURATION' : 'stream.tags.DURATION - stream.start_time' };
}

function durationOf(stream, { format, packets }, fps = null) {
  // A container can outlast its picture because of a long soundtrack. Never use
  // format.duration as proof of either a video track or an audio track's length.
  if (stream.duration !== undefined && stream.duration !== 'N/A') {
    return { value: finite(stream.duration), source: 'stream.duration' };
  }
  const ticks = finite(stream.duration_ts);
  const base = typeof stream.time_base === 'string' ? stream.time_base.split('/').map(Number) : [];
  if (ticks !== null && base.length === 2 && base.every(Number.isFinite) && base[1] > 0) {
    return { value: ticks * base[0] / base[1], source: 'stream.duration_ts × time_base' };
  }
  const clock = stream.tags?.DURATION;
  if (typeof clock === 'string' && /^\d+:\d{2}:\d{2}(?:\.\d+)?$/.test(clock)) {
    const [hours, minutes, seconds] = clock.split(':').map(Number);
    if (minutes < 60 && seconds < 60) {
      const value = hours * 3600 + minutes * 60 + seconds;
      // Lavf writes an end timestamp. The track can start on either side of zero.
      if (value > 0 && format?.format_name === 'matroska,webm' && /^Lavf\d/.test(format.tags?.ENCODER)) {
        return matroskaDuration(stream, value, packets);
      }
      return { value, source: 'stream.tags.DURATION' };
    }
  }
  const frames = finite(stream.nb_frames);
  if (fps && Number.isInteger(frames) && frames > 0) return { value: frames / fps, source: 'stream.nb_frames / fps' };
  return { value: null, source: 'unavailable' };
}

/** Compare real ffprobe JSON with a compiled plan. No processes or file writes. */
export function evaluateProbe(probe, compiled, { strictTiming = false } = {}) {
  const checks = [];
  const check = (name, passed, expected, actual, detail) => checks.push({ name, passed, expected, actual, ...(detail ? { detail } : {}) });
  const expected = compiled?.video;
  const fps = rate(expected?.fps);
  const frameCount = compiled?.frameCount;
  const planUsable = expected && Number.isInteger(expected.width) && expected.width > 0
    && Number.isInteger(expected.height) && expected.height > 0 && fps
    && Number.isFinite(expected.duration) && expected.duration > 0
    && Number.isInteger(frameCount) && frameCount > 0
    && ['required', 'optional', 'forbidden'].includes(expected.audio);
  if (!planUsable) {
    return { status: 'failed', errors: ['A valid compiled production plan is required.'], checks, actual: null };
  }
  if (!probe || typeof probe !== 'object' || !Array.isArray(probe.streams)) {
    return { status: 'failed', errors: ['ffprobe did not return a streams array.'], checks, actual: null };
  }
  const videos = probe.streams.filter(stream => stream && stream.codec_type === 'video' && !stream.disposition?.attached_pic);
  check('video-stream', videos.length === 1, 'exactly one primary video stream', videos.length);
  if (videos.length !== 1) {
    return { status: 'failed', errors: ['Expected exactly one primary video stream; attached pictures do not count.'], checks, actual: null };
  }
  const video = videos[0];
  const avgRate = rate(video.avg_frame_rate), nominalRate = rate(video.r_frame_rate);
  const actualFps = avgRate ?? nominalRate;
  const duration = durationOf(video, probe, actualFps);
  const videoStart = finite(video.start_time) ?? 0;
  const audio = probe.streams.filter(stream => stream?.codec_type === 'audio').map(stream => {
    const length = durationOf(stream, probe);
    return { index: stream.index, codec: stream.codec_name ?? null, start: finite(stream.start_time) ?? 0,
      duration: length.value, duration_source: length.source };
  });
  // FFmpeg sampling and players apply the display matrix, while ffprobe's
  // width/height describe the coded pixels. Check the orientation users see.
  const rotationData = video.side_data_list?.find(item => item.side_data_type === 'Display Matrix');
  const rotation = finite(rotationData ? rotationData.rotation : video.tags?.rotate ?? 0);
  const normalizedRotation = rotation === null ? null : ((rotation % 360) + 360) % 360;
  const orthogonal = [0, 90, 180, 270].includes(normalizedRotation);
  const swapped = normalizedRotation === 90 || normalizedRotation === 270;
  const actual = {
    video_index: video.index,
    width: (swapped ? video.height : video.width) ?? null,
    height: (swapped ? video.width : video.height) ?? null,
    coded_width: video.width ?? null, coded_height: video.height ?? null, rotation,
    fps: actualFps, fps_source: avgRate ? 'avg_frame_rate' : nominalRate ? 'r_frame_rate' : 'unavailable',
    duration: duration.value, duration_source: duration.source, start: videoStart,
    frame_count: finite(video.nb_frames), codec: video.codec_name ?? null, pixel_format: video.pix_fmt ?? null,
    container: probe.format?.format_name ?? null, container_duration: finite(probe.format?.duration), audio,
  };
  const encodedDuration = frameCount / fps;
  const durationTolerance = 1 / fps + 0.002;
  const fpsTolerance = Math.max(0.001, fps * 0.00001);
  const audioTolerance = Math.max(0.05, Math.min(2 / fps, 0.1));
  check('display-rotation', orthogonal, 'a multiple of 90 degrees', rotation,
    'Dimensions account for display rotation; bake other transforms into the encoded frames.');
  check('width', actual.width === expected.width, expected.width, actual.width);
  check('height', actual.height === expected.height, expected.height, actual.height);
  check('fps', actualFps !== null && Math.abs(actualFps - fps) <= fpsTolerance, fps, actualFps,
    `Tolerance ${fpsTolerance}; average frame rate is preferred.`);
  check('duration', duration.value !== null && duration.value > 0 && Math.abs(duration.value - encodedDuration) <= durationTolerance,
    encodedDuration, duration.value, `Tolerance ${durationTolerance}s (one frame); source: ${duration.source}.`);
  if (strictTiming) {
    check('exact-frame-count', actual.frame_count === frameCount, frameCount, actual.frame_count,
      'Reported stream.nb_frames is required.');
    // Use the native clock, not rounded decimal time, container length or a
    // duration calculated from the frame count that we just checked.
    const tick = rate(video.time_base), ticks = finite(video.duration_ts);
    const timed = tick !== null && Number.isSafeInteger(ticks) && ticks > 0 ? ticks * tick : null;
    const trackDuration = Number.isFinite(timed) ? timed : null;
    const arithmeticNoise = Number.EPSILON * Math.max(encodedDuration, trackDuration ?? 0) * 8;
    check('exact-video-duration',
      trackDuration !== null && tick < 0.5 / fps && Math.abs(trackDuration - encodedDuration) <= tick + arithmeticNoise,
      encodedDuration, trackDuration, 'Requires stream.duration_ts and time_base; one tick of tolerance on a clock finer than half a frame.');
  }
  if (expected.codec !== undefined) check('codec', actual.codec === expected.codec, expected.codec, actual.codec);
  if (expected.pixel_format !== undefined) check('pixel-format', actual.pixel_format === expected.pixel_format, expected.pixel_format, actual.pixel_format);
  check('audio-policy', expected.audio === 'optional' || (expected.audio === 'required' ? audio.length > 0 : audio.length === 0),
    expected.audio, `${audio.length} audio stream(s)`);
  if (expected.audio === 'required' && audio.length) {
    const coversPicture = duration.value > 0 && audio.some(track => track.duration > 0
      && track.start <= videoStart + audioTolerance
      && track.start + track.duration >= videoStart + duration.value - audioTolerance);
    check('audio-coverage', Boolean(coversPicture), 'at least one audio track covers the video interval',
      audio.map(track => ({ start: track.start, duration: track.duration })), `Tolerance ${audioTolerance}s; container length is not audio coverage.`);
  }
  const errors = checks.filter(item => !item.passed).map(item => `${item.name}: expected ${JSON.stringify(item.expected)}, received ${JSON.stringify(item.actual)}.`);
  return { status: errors.length ? 'failed' : 'passed', errors, checks, actual,
    expected: { ...expected, fps, encoded_duration: encodedDuration, frame_count: frameCount },
    tolerances: { fps: fpsTolerance, duration_seconds: durationTolerance, audio_seconds: audioTolerance } };
}

function parseArgs(argv) {
  const opts = { probeOnly: false, strictTiming: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--probe-only') { opts.probeOnly = true; continue; }
    if (arg === '--strict-timing') { opts.strictTiming = true; continue; }
    if (!['--video', '--plan', '--out'].includes(arg)) throw new Error(`Unknown option: ${arg}`);
    const key = arg.slice(2), value = argv[++i];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}.`);
    if (opts[key]) throw new Error(`Duplicate option: ${arg}`);
    opts[key] = resolve(value);
  }
  for (const key of ['video', 'plan', 'out']) if (!opts[key]) throw new Error(`Missing --${key}.`);
  return opts;
}

async function canonical(path) {
  try { return await realpath(path); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return join(await realpath(dirname(path)), basename(path));
  }
}

async function protectInputs(paths, inputs) {
  for (const path of paths) {
    const actual = await canonical(path);
    if (inputs.includes(actual)) throw new Error(`Output would overwrite an input: ${path}`);
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

// Keep cut pairs in the film total and out of both adjacent shots. The first
// PTS is zero. All reported timestamps and frame indices belong to the film.
export function summarizeShots(samples, { shots, video }, threshold) {
  const epsilon = tolerance(video.duration, video.fps);
  let cursor = 0;
  return shots.map(({ id, start, end, focal_subject }) => {
    while (cursor < samples.length && samples[cursor].time + epsilon < start) cursor++;
    const first = cursor;
    while (cursor < samples.length && samples[cursor].time + epsilon < end) cursor++;
    const shot = { id, start, end, focal_subject, frame_count: cursor - first };
    if (shot.frame_count < 2) return { ...shot, temporal_summary: null };
    const part = samples.slice(first, cursor);
    part[0] = { time: part[0].time, change: null };
    const summary = summarizeSamples(part, { threshold });
    if (summary.longest_low_change) {
      summary.longest_low_change.first_frame += first;
      summary.longest_low_change.last_frame += first;
    }
    return { ...shot, temporal_summary: summary };
  });
}

async function inspectMotion(video, compiled, actual) {
  if (compiled.frameCount === 1) return { status: 'insufficient-frames' };
  const threshold = 0.002;
  const pixels = regionPixels({ bounds: [0, 0, 1, 1] }, actual.coded_width, actual.coded_height);
  const { samples } = await decodeRegion(video, actual.video_index, pixels);
  return {
    status: 'measured', frame_count: samples.length, pixels, threshold,
    metric: 'mean absolute gray8 difference / 255',
    temporal_summary: summarizeSamples(samples, { threshold }),
    shots: summarizeShots(samples, compiled, threshold),
  };
}

function motionTable(motion) {
  if (motion.status !== 'measured') return '<p>Fewer than two planned frames. No motion comparison.</p>';
  const percent = value => value === null ? '—' : (value * 100).toFixed(1) + '%';
  const row = (label, summary) => {
    if (!summary) return `<tr><th scope="row">${escapeHTML(label)}</th><td colspan="3">Fewer than two frames</td></tr>`;
    const hold = summary.longest_low_change;
    const range = hold ? `${hold.start.toFixed(3)}–${hold.end.toFixed(3)} s` : '—';
    return `<tr><th scope="row">${escapeHTML(label)}</th><td>${percent(summary.low_change_fraction)}</td><td>${range}</td><td>${percent(summary.effective_change_fraction)}</td></tr>`;
  };
  return `<section><h2>Movement by shot</h2>
<p>Review the longest low-change spans against the intended action. Cuts count only in the film total. A small effective fraction means most change occurs in brief bursts. A dash in that column means no change. Camera moves and flicker can conceal a still subject.</p>
<div style="overflow:auto"><table><thead><tr><th>Shot · subject</th><th>Low change</th><th>Longest span</th><th>Effective fraction</th></tr></thead>
<tbody>${row('Entire film', motion.temporal_summary)}${motion.shots.map(s => row(s.id + ' · ' + s.focal_subject, s.temporal_summary)).join('')}</tbody></table></div></section>`;
}

// Keep the director's intentions folded away on first viewing.
function storyStrip(report) {
  if (!report.plan.story_beats?.length) return '';
  const frames = new Map(report.sampling.samples.map(sample => [sample.frame, sample]));
  const cards = report.plan.story_beats.map(beat => {
    const { first_frame: first, last_frame: last } = beat;
    const moments = new Set([first, beat.middle_frame, last]);
    const stills = [...moments].map(frame => {
      const sample = frames.get(frame);
      return `<a href="${sample.file}"><img src="${sample.file}" alt="Frame ${frame}"></a>`;
    }).join('');
    return `<figure><div class="strip">${stills}</div><figcaption>Frames ${first}–${last} · ${last - first + 1} frames
<details><summary>Show planned change</summary><p>${escapeHTML(beat.visible)}</p>
<p>${escapeHTML(beat.shot)} · ${escapeHTML(beat.event)} · planned minimum ${beat.min_hold} s</p></details></figcaption></figure>`;
  });
  return `<section><h2>Story beats</h2>
<p>Read the images in order before opening the notes. What changed, why, and what remained visible at the end? These samples use planned frame numbers. Check timing and comprehension during playback.</p>
<div class="beats">${cards.join('')}</div></section>`;
}

function contactSheet(report) {
  const selection = report.plan.inspection_events;
  const coverage = selection
    ? `<p>Selected ${selection.length} of ${report.plan.event_count} events for frame sampling. Shot boundaries, story beats, text holds and audio anchors are sampled independently.</p>`
    : '';
  const cards = report.sampling.samples.map(sample => `<figure><a href="${escapeHTML(sample.file)}"><img src="${escapeHTML(sample.file)}" alt="Frame ${sample.frame}" loading="lazy"></a><figcaption><strong>${sample.seconds.toFixed(3)} s · frame ${sample.frame}</strong><p>${sample.reasons.map(escapeHTML).join(' · ')}</p></figcaption></figure>`).join('\n');
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Motion delivery contact sheet</title>
<style>body{margin:0;padding:32px;font:16px/1.5 system-ui,sans-serif;color:#17221c;background:#f7f8f6}main{max-width:1440px;margin:auto}h1{font-weight:550;letter-spacing:-.03em}header{margin-bottom:32px}header p{max-width:80ch;color:#4b584f}.frames{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:24px}figure{margin:0;background:white}img{display:block;width:100%;height:260px;object-fit:contain;background:#e9ece7}figcaption{padding:16px}figcaption p{font-size:13px;color:#4b584f;overflow-wrap:anywhere}strong{font-weight:600}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}td,th{padding:8px 12px;border-bottom:1px solid #dfe5df;text-align:left}td{white-space:nowrap}th{overflow-wrap:anywhere}h2{font-size:1.2rem}
.beats{display:grid;gap:24px}.strip{display:flex;gap:4px;background:#f7f8f6}
.strip a{flex:1;min-width:0}.strip img{height:auto;max-height:44vh}summary{cursor:pointer;color:#126549}
@media(max-width:600px){body{padding:16px}.strip{overflow:auto;scroll-snap-type:x mandatory}.strip a{flex:1 0 85%;scroll-snap-align:start}}
</style>
<main><header><h1>Delivery contact sheet</h1><p>${escapeHTML(basename(report.input.video))} · ${report.sampling.completed} sampled frames. Technical checks passed. Visual, playback and audio-sync review remain <strong>not-reviewed</strong>.</p>${coverage}<p>Open a thumbnail to inspect its original-resolution frame. Review each action, handoff and reading hold against the plan. These stills do not establish full playback or audio synchronization.</p></header>${storyStrip(report)}${motionTable(report.motion)}<section class="frames">${cards}</section></main></html>\n`;
}

async function runTool(executable, args, options = {}) {
  try {
    return await execute(executable, args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 300000, ...options });
  } catch (error) {
    const detail = error.code === 'ENOENT' ? 'executable not found' : String(error.stderr || error.message).trim().slice(-3000);
    throw new Error(`${basename(executable)} failed: ${detail}`, { cause: error });
  }
}

async function sampleFrames(opts, compiled, report, inputs) {
  const samples = compiled.samples;
  if (!Array.isArray(samples) || !samples.length || samples.some(sample => !Number.isInteger(sample.frame)
    || sample.frame < 0 || sample.frame >= compiled.frameCount || !Number.isFinite(sample.seconds) || !Array.isArray(sample.reasons))) {
    throw new Error('The compiled plan must contain at least one valid sample frame.');
  }
  if (new Set(samples.map(sample => sample.frame)).size !== samples.length) throw new Error('Compiled samples must have unique frame numbers.');
  const sorted = [...samples].sort((a, b) => a.frame - b.frame);
  const numbered = sorted.map((sample, i) => ({ ...sample, file: `frame-${String(i + 1).padStart(6, '0')}.png` }));
  const outputPaths = [...numbered.map(sample => join(opts.out, sample.file)), join(opts.out, 'contact-sheet.html')];
  await protectInputs(outputPaths, inputs);
  for (const path of outputPaths) {
    try { await lstat(path); throw new Error(`Output already exists; choose a fresh --out directory: ${path}`); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  report.sampling = { status: 'running', requested: numbered.length, completed: 0, scale: 'native (no resampling)', samples: [] };
  // A flat sum exceeds FFmpeg's expression parser depth on dense plans.
  // Balance the same predicates so depth grows logarithmically, not per sample.
  function selectRange(start, end) {
    if (end - start === 1) return `eq(n\\,${sorted[start].frame})`;
    const middle = start + Math.floor((end - start) / 2);
    return `(${selectRange(start, middle)}+${selectRange(middle, end)})`;
  }
  const selection = selectRange(0, sorted.length);
  const streamIndex = report.technical.actual.video_index;
  await runTool(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n',
    '-i', opts.video, '-map', Number.isInteger(streamIndex) ? `0:${streamIndex}` : '0:v:0', '-an',
    '-vf', `select=${selection}`, '-fps_mode', 'passthrough', '-frames:v', String(numbered.length),
    '-threads', '2', '-start_number', '1', 'frame-%06d.png'], { cwd: opts.out });
  for (const sample of numbered) {
    const file = await open(join(opts.out, sample.file), 'r');
    try {
      const metadata = await file.stat(), signature = Buffer.alloc(8);
      const { bytesRead } = await file.read(signature, 0, 8, 0);
      if (!metadata.isFile() || metadata.size <= 8 || bytesRead !== 8 || !signature.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
        throw new Error(`Sample is not a nonempty PNG: ${sample.file}`);
      }
    } finally { await file.close(); }
    report.sampling.samples.push(sample);
    report.sampling.completed++;
  }
  if (report.sampling.completed !== report.sampling.requested) throw new Error('Not every planned frame was extracted.');
  report.sampling.status = 'passed';
}

export async function inspectDelivery(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) { process.stdout.write(help); return 0; }
  // Resolve the original files before touching output paths, including aliases.
  const inputs = await Promise.all([opts.video, opts.plan].map(path => canonical(path)));
  for (const input of inputs) if (!(await stat(input)).isFile()) throw new Error(`Input is not a regular file: ${input}`);
  await mkdir(opts.out, { recursive: true });
  const reportPath = join(opts.out, 'report.json');
  await protectInputs([reportPath], inputs);
  let reportFile;
  try { reportFile = await open(reportPath, 'wx'); }
  catch (error) {
    if (error.code === 'EEXIST') throw new Error(`Report already exists; choose a fresh --out directory: ${reportPath}`);
    throw error;
  }
  const report = {
    schema_version: 1, generated_at: new Date().toISOString(), input: { video: opts.video, plan: opts.plan },
    technical: { status: 'not-run', errors: [], checks: [] },
    sampling: { status: opts.probeOnly ? 'not-requested' : 'not-run', requested: 0, completed: 0, samples: [],
      ...(opts.probeOnly ? { reason: '--probe-only: no frames were extracted.' } : {}) },
    motion: { status: opts.probeOnly ? 'not-requested' : 'not-run' },
    visual: { status: 'not-reviewed' }, playback: { status: 'not-reviewed' }, audio_sync: { status: 'not-reviewed' },
  };
  let phase = 'plan', exitCode = 1;
  try {
    const plan = JSON.parse(await readFile(opts.plan, 'utf8'));
    const compiled = compilePlan(plan);
    report.plan = { frame_count: compiled.frameCount, fps: compiled.video.fps, sample_count: compiled.samples.length };
    if (compiled.inspection_events) {
      report.plan.event_count = compiled.events.length;
      report.plan.inspection_events = compiled.inspection_events;
    }
    if (compiled.story_beats?.length) report.plan.story_beats = compiled.story_beats;
    phase = 'probe';
    // Check a bounded packet prefix for missing or contradictory picture timestamps.
    const { stdout } = await runTool(process.env.FFPROBE_PATH || 'ffprobe', ['-v', 'error', '-show_streams', '-show_format',
      '-read_intervals', '%+#32', '-show_entries', 'packet=stream_index,pts_time', '-of', 'json', opts.video]);
    let probe;
    try { probe = JSON.parse(stdout); } catch { throw new Error('ffprobe returned invalid JSON.'); }
    report.technical = evaluateProbe(probe, compiled, { strictTiming: opts.strictTiming });
    if (report.technical.status !== 'passed') {
      if (!opts.probeOnly) report.sampling = { ...report.sampling, status: 'blocked', reason: 'Technical contract did not pass.' };
    } else {
      if (!opts.probeOnly) {
        phase = 'sampling';
        await sampleFrames(opts, compiled, report, inputs);
        phase = 'motion';
        report.motion = await inspectMotion(opts.video, compiled, report.technical.actual);
        phase = 'sampling';
        await writeFile(join(opts.out, 'contact-sheet.html'), contactSheet(report), { flag: 'wx' });
        report.sampling.contact_sheet = 'contact-sheet.html';
      }
      exitCode = 0;
    }
  } catch (error) {
    if (phase === 'motion') report.motion = { status: 'failed', error: error.message };
    else if (phase === 'sampling') report.sampling = { ...report.sampling, status: 'failed', error: error.message };
    else {
      report.technical = { status: 'failed', phase, errors: [error.message], checks: [] };
      if (!opts.probeOnly) report.sampling = { ...report.sampling, status: 'blocked', reason: `${phase} failed.` };
    }
  } finally {
    try { await reportFile.writeFile(`${JSON.stringify(report, null, 2)}\n`); } finally { await reportFile.close(); }
  }
  process.stdout.write(`Report: ${reportPath}\nTechnical: ${report.technical.status}; sampling: ${report.sampling.status} (${report.sampling.completed}/${report.sampling.requested}). Motion: ${report.motion.status}.\nVisual, playback and audio-sync review: not-reviewed.\n`);
  if (exitCode) process.stderr.write(`${[...(report.technical.errors || []), report.sampling.error, report.motion.error].filter(Boolean).join('\n')}\n`);
  return exitCode;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  inspectDelivery().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write(`Delivery inspection failed: ${error.message}\n`); process.exitCode = 1;
  });
}
