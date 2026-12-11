import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { analyzeSamples, GrayFrames, meanDifference, regionPixels, summarizeSamples } from '../skills/motion-skills/scripts/measure-motion.mjs';

const script = fileURLToPath(new URL('../skills/motion-skills/scripts/measure-motion.mjs', import.meta.url));
const directory = mkdtempSync(join(tmpdir(), 'motion-measurement-'));
const fixture = join(directory, 'moving-background.mkv'), variable = join(directory, 'variable-timestamps.mkv');
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
const create = args => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-nostdin', ...args], { timeout: 30000 });
function cli(output, extra = [], video = fixture) {
  return spawnSync(process.execPath, [script, '--video', video, '--out', output, ...extra], { encoding: 'utf8', timeout: 30000 });
}
function json(output) { return JSON.parse(readFileSync(join(output, 'report.json'), 'utf8')); }

before(() => {
  // The left half is frozen; the right half changes on every native frame.
  create(['-f', 'lavfi', '-i', "nullsrc=s=96x64:r=12:d=1.25,geq=lum='if(gte(X,48),mod(N,2)*200,64)':cb=128:cr=128",
    '-c:v', 'ffv1', fixture]);
  // A known timestamp jump must survive analysis, with the nonzero origin removed.
  create(['-f', 'lavfi', '-i', 'testsrc=s=96x64:r=12:d=1.25', '-vf', "setpts='(N+if(gte(N,3),6,0)+60)/(12*TB)'",
    '-fps_mode', 'passthrough', '-c:v', 'ffv1', variable]);
});
after(() => rmSync(directory, { recursive: true, force: true }));

test('normalized difference and chunk framing retain complete frames', () => {
  assert.equal(meanDifference(Uint8Array.of(0, 255), Uint8Array.of(255, 0)), 1);
  assert.equal(meanDifference(Uint8Array.of(0, 100), Uint8Array.of(0, 100)), 0);
  assert.throws(() => meanDifference(Uint8Array.of(0), Uint8Array.of(0, 1)), /equally sized/);
  const frames = new GrayFrames(2);
  frames.push(Buffer.from([0])); frames.push(Buffer.from([255, 255])); frames.push(Buffer.from([0, 0, 255]));
  assert.deepEqual(frames.finish(), { changes: [null, 1, 1], endpoint_difference: 0 });
  const broken = new GrayFrames(2); broken.push(Buffer.from([0, 0, 1]));
  assert.throws(() => broken.finish(), /incomplete raw frame/);
  assert.throws(() => new GrayFrames(2).finish(), /two decoded frames/);
  const single = new GrayFrames(2); single.push(Buffer.from([0, 0]));
  assert.throws(() => single.finish(), /two decoded frames/);
});

test('low-change durations use PTS, while long VFR presentations remain visible', () => {
  const result = analyzeSamples([
    { time: 0, change: null }, { time: 0.1, change: 0.8 },
    { time: 0.6, change: 0 }, { time: 1, change: 0.001 },
  ], { threshold: 0.002, minStill: 0.45, finalDuration: 0.7 });
  assert.equal(result.low_change_intervals.length, 1);
  assert.equal(result.low_change_intervals[0].start, 0.1);
  assert.equal(result.low_change_intervals[0].end, 1);
  assert.equal(result.low_change_intervals[0].duration, 0.9);
  assert.deepEqual(result.long_presentation_intervals.map(item => item.duration), [0.5, 0.7]);
  assert.equal(result.presentation_end, 1.7);
  assert.equal(analyzeSamples([{ time: 0, change: null }, { time: 1, change: 0.9 }]).low_change_intervals.length, 0);
  assert.equal(analyzeSamples([{ time: 0, change: null }, { time: 1, change: 0.9 }]).long_presentation_intervals.length, 1);
});

test('four short slides concentrate change even though no hold reaches the minimum', () => {
  const slides = Array.from({ length: 48 }, (_, i) => ({ time: i / 24, change: i === 0 ? null : i % 12 === 0 ? 1 : 0 }));
  const { temporal_summary: summary, low_change_intervals } = analyzeSamples(slides);
  assert.deepEqual(low_change_intervals, []);
  assert.deepEqual(summary, summarizeSamples(slides));
  assert.deepEqual(summary.longest_low_change, { start: 0, end: 11 / 24, duration: 11 / 24, first_frame: 0, last_frame: 11 });
  assert(Math.abs(summary.low_change_fraction - 44 / 47) < 1e-10);
  assert(Math.abs(summary.effective_change_fraction - 3 / 47) < 1e-10);
});

test('uneven sample spacing weights time, excludes the last frame tail and preserves constant change rates', () => {
  const samples = [{ time: 7, change: null }, { time: 7.75, change: 0.75 }, { time: 8, change: 0.25 }];
  const summary = summarizeSamples(samples, { threshold: 0.25 });
  assert.deepEqual(summary, analyzeSamples(samples, { threshold: 0.25, finalDuration: 2 }).temporal_summary);
  assert.deepEqual(summary, {
    comparison_seconds: 1, low_change_fraction: 0.25, effective_change_fraction: 1,
    longest_low_change: { start: 7.75, end: 8, duration: 0.25, first_frame: 1, last_frame: 2 },
  });
  assert.equal(summarizeSamples(samples).longest_low_change, null);
  samples[1].change = 0;
  assert.equal(summarizeSamples(samples).effective_change_fraction, 0.25);
  assert.equal(summarizeSamples(samples).low_change_fraction, 0.75);
});

test('isolated low-change pairs retain frame spacing even below the hold duration', () => {
  const samples = [null, 1, 0, 1, 1, 0.002, 1, 1, 0, 1, 0, 1]
    .map((change, i) => ({ time: i * i / 1000, change }));
  const result = analyzeSamples(samples);
  assert.deepEqual(result.low_change_intervals, []);
  assert.deepEqual(result.low_change_spacing, {
    adjacent_pairs: 11, low_pairs: 4, isolated_pairs: 4,
    gaps: [{ frames: 3, count: 2 }, { frames: 2, count: 1 }],
  });
});

test('unbounded, held and intervening still pairs never create a cadence across a hold', () => {
  const samples = [null, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0]
    .map((change, time) => ({ time, change }));
  assert.deepEqual(analyzeSamples(samples).low_change_spacing,
    { adjacent_pairs: 10, low_pairs: 6, isolated_pairs: 2, gaps: [] });
});

test('invalid or insufficient observations cannot become a successful review', () => {
  assert.throws(() => analyzeSamples([]), /two timestamped/);
  assert.throws(() => analyzeSamples([{ time: 0, change: null }]), /two timestamped/);
  assert.throws(() => analyzeSamples([{ time: 0, change: null }, { time: 0, change: 0 }]), /strictly increasing/);
  assert.throws(() => analyzeSamples([{ time: 0, change: null }, { time: 1, change: NaN }]), /Invalid normalized/);
  assert.throws(() => analyzeSamples([{ time: 0, change: null }, { time: 1, change: 0 }], { minStill: 0 }), /positive/);
  assert.throws(() => analyzeSamples([{ time: 0, change: null }, { time: 1, change: 0 }], { threshold: 2 }), /Threshold/);
  assert.throws(() => regionPixels({ id: 'outside', bounds: [0.9, 0, 0.2, 1] }, 96, 64), /fit normalized/);
  assert.deepEqual(regionPixels({ id: 'left', bounds: [0, 0, 0.5, 1] }, 96, 64, 320), {
    x: 0, y: 0, width: 48, height: 64, analysis_width: 48, analysis_height: 64,
  });
});

test('encoded moving background does not hide a frozen inspected region', () => {
  const output = join(directory, 'regions');
  const result = cli(output, ['--region', 'subject:0,0,0.5,1', '--threshold', '0.002', '--min-still', '0.3', '--width', '96']);
  assert.equal(result.status, 0, result.stderr);
  const report = json(output), [full, subject] = report.regions;
  assert.equal(report.status, 'measured');
  assert.equal(full.frame_count, 15);
  assert.equal(full.low_change_intervals.length, 0);
  assert.equal(subject.low_change_intervals.length, 1);
  assert(subject.low_change_intervals[0].duration > 1.1);
  assert.equal(subject.temporal_summary.effective_change_fraction, null);
  assert.equal(subject.temporal_summary.low_change_fraction, 1);
  assert.equal(full.temporal_summary.low_change_fraction, 0);
  assert(full.temporal_summary.effective_change_fraction > 0.99);
  assert(full.samples.slice(1).every(item => item.change > 0.1));
  assert(subject.samples.slice(1).every(item => item.change === 0));
  assert(Object.values(report.review).every(value => value === 'not-reviewed'));
  assert.equal(report.input.sha256, createHash('sha256').update(readFileSync(fixture)).digest('hex'));
  assert(Number.isFinite(Date.parse(report.generated_at)));
  assert.match(readFileSync(join(output, 'plot.svg'), 'utf8'), /No visual or playback approval/);
});

test('native VFR PTS are retained without duplicated samples and normalized from a nonzero start', () => {
  const output = join(directory, 'vfr');
  const result = cli(output, ['--min-still', '0.4', '--width', '96'], variable);
  assert.equal(result.status, 0, result.stderr);
  const report = json(output), full = report.regions[0];
  assert(Number(report.input.start_time) >= 5);
  assert.equal(full.frame_count, 15);
  assert.equal(full.samples[0].time, 0);
  assert(Math.abs(full.samples[3].time - 0.75) < 0.002);
  assert(full.long_presentation_intervals.some(item => item.duration > 0.5));
  assert.equal(report.review.playback, 'not-reviewed');
});

test('existing outputs and input aliases are preserved, and decoder failures are explicit', () => {
  const output = join(directory, 'existing'); mkdirSync(output);
  writeFileSync(join(output, 'plot.svg'), 'KEEP');
  assert.notEqual(cli(output).status, 0);
  assert.equal(readFileSync(join(output, 'plot.svg'), 'utf8'), 'KEEP');
  const alias = join(directory, 'alias'); mkdirSync(alias); symlinkSync(fixture, join(alias, 'report.json'));
  const original = readFileSync(fixture);
  assert.notEqual(cli(alias).status, 0);
  assert.deepEqual(readFileSync(fixture), original);
  const invalid = join(directory, 'invalid.mp4'); writeFileSync(invalid, 'not video');
  const failed = join(directory, 'failed');
  assert.notEqual(cli(failed, [], invalid).status, 0);
  assert.equal(json(failed).status, 'failed');
  assert.equal(json(failed).review.playback, 'not-reviewed');
});
