import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compilePlan } from '../skills/motion-skills/scripts/production-plan.mjs';
import { evaluateProbe, summarizeShots } from '../skills/motion-skills/scripts/inspect-delivery.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const inspector = join(root, 'skills/motion-skills/scripts/inspect-delivery.mjs');
const hasFFmpeg = ['ffmpeg', 'ffprobe'].every(command => spawnSync(command, ['-version'], { encoding: 'utf8' }).status === 0);

function plan(overrides = {}) {
  const video = { width: 64, height: 64, fps: 12, duration: 1, audio: 'optional', codec: 'h264', pixel_format: 'yuv420p', ...overrides };
  return {
    schema_version: 1, video,
    shots: [{ id: 'proof', start: 0, end: video.duration, purpose: 'Show the requested color throughout the clip.',
      focal_subject: 'the color field', camera_reason: 'A fixed frame makes the technical fixture stable.' }],
    events: [{ id: 'result', at: video.duration / 2, kind: 'result' }], sound_cues: [], text: [],
  };
}

function probe(video = {}, audio = []) {
  return {
    streams: [{ index: 0, codec_type: 'video', width: 64, height: 64, avg_frame_rate: '12/1', r_frame_rate: '12/1',
      duration: '1.000000', start_time: '0', nb_frames: '12', codec_name: 'h264', pix_fmt: 'yuv420p', ...video }, ...audio],
    format: { format_name: 'mov,mp4,m4a,3gp,3g2,mj2', duration: '1.000000' },
  };
}

test('encoded metadata must match every specified dimension, frame rate and format', () => {
  const compiled = compilePlan(plan());
  assert.equal(evaluateProbe(probe(), compiled).status, 'passed');
  for (const [change, check] of [
    [{ width: 128 }, 'width'], [{ height: 128 }, 'height'], [{ avg_frame_rate: '24/1' }, 'fps'],
    [{ duration: '0.5' }, 'duration'], [{ codec_name: 'vp9' }, 'codec'], [{ pix_fmt: 'yuv444p' }, 'pixel-format'],
  ]) {
    const result = evaluateProbe(probe(change), compiled);
    assert.equal(result.status, 'failed');
    assert.equal(result.checks.find(item => item.name === check).passed, false);
  }
});

test('fractional fps and one-frame duration tolerance are handled without rounding fps to an integer', () => {
  const compiled = compilePlan(plan({ fps: '30000/1001', duration: 1.001 }));
  const input = probe({ avg_frame_rate: '30000/1001', r_frame_rate: '30000/1001', duration: '1.001', nb_frames: '30' });
  const result = evaluateProbe(input, compiled);
  assert.equal(result.status, 'passed');
  assert.equal(result.actual.fps, 30000 / 1001);
  input.streams[0].avg_frame_rate = '30/1';
  assert.equal(evaluateProbe(input, compiled).status, 'failed', '30 fps must not be silently accepted as 29.97 fps.');
  const regular = compilePlan(plan());
  assert.equal(evaluateProbe(probe({ duration: String(1 + 1 / 12) }), regular).status, 'passed');
  assert.equal(evaluateProbe(probe({ duration: String(1 + 2 / 12) }), regular).status, 'failed');
});

test('strict timing checks 300 frames against an independent 30 fps track clock', () => {
  const compiled = compilePlan(plan({ fps: 30, duration: 10, audio: 'required' }));
  const audio = { index: 1, codec_type: 'audio', duration: '10', start_time: '0' };
  const makeProbe = (overrides = {}) => {
    const input = probe({ avg_frame_rate: '30/1', r_frame_rate: '30/1', nb_frames: '300',
      duration: '10', duration_ts: '153600', time_base: '1/15360', ...overrides }, [audio]);
    input.format.duration = '10';
    return input;
  };
  const strict = overrides => evaluateProbe(makeProbe(overrides), compiled, { strictTiming: true });
  assert.equal(strict().status, 'passed');
  assert.equal(strict({ duration_ts: '153599' }).status, 'passed', 'Allow quantization by one native tick.');
  const short = { duration: '9.966667', duration_ts: '153088' };
  assert.equal(evaluateProbe(makeProbe(short), compiled).status, 'passed', 'Non-strict duration still allows one frame.');
  for (const [overrides, check] of [
    [short, 'exact-video-duration'],
    [{ duration_ts: '153598' }, 'exact-video-duration'],
    [{ duration_ts: 'N/A', duration: 'N/A' }, 'exact-video-duration'],
    [{ duration_ts: '100', time_base: '1/10' }, 'exact-video-duration'],
    [{ nb_frames: '299' }, 'exact-frame-count'],
    [{ nb_frames: '301' }, 'exact-frame-count'],
    [{ nb_frames: 'N/A' }, 'exact-frame-count'],
  ]) {
    const result = strict(overrides);
    assert.equal(result.status, 'failed');
    assert.equal(result.checks.find(item => item.name === check).passed, false, JSON.stringify(overrides));
  }
});

test('a long audio track or container cannot conceal truncated or unknown video duration', () => {
  const input = probe({ duration: '0.4' }, [{ index: 1, codec_type: 'audio', duration: '2', start_time: '0' }]);
  input.format.duration = '2';
  const compiled = compilePlan(plan({ duration: 2 }));
  const result = evaluateProbe(input, compiled);
  assert.equal(result.status, 'failed');
  assert.equal(result.actual.duration, 0.4);
  assert.equal(result.actual.duration_source, 'stream.duration');
  delete input.streams[0].duration;
  delete input.streams[0].nb_frames;
  assert.equal(evaluateProbe(input, compiled).actual.duration, null, 'Container duration cannot stand in for a track.');
});

test('missing, invalid, attached-only and ambiguous video streams fail closed', () => {
  const compiled = compilePlan(plan());
  for (const input of [null, {}, { streams: [] }, { streams: [{ codec_type: 'audio' }] },
    probe({ disposition: { attached_pic: 1 } }),
    probe({ avg_frame_rate: '0/0', r_frame_rate: '0/0' }), probe({ duration: '0' }),
    probe({ duration: 'NaN' }), { streams: [probe().streams[0], { ...probe().streams[0], index: 1 }] }]) {
    assert.equal(evaluateProbe(input, compiled).status, 'failed');
  }
  assert.equal(evaluateProbe(probe(), {}).status, 'failed');
});

test('stream time-base duration can be verified when the decimal duration is unavailable', () => {
  const input = probe({ duration: 'N/A', duration_ts: 12000, time_base: '1/12000' });
  assert.equal(evaluateProbe(input, compilePlan(plan())).status, 'passed');
});

test('audio policies include coverage, start offset and an explicit silent-film option', () => {
  const required = compilePlan(plan({ audio: 'required' }));
  assert.equal(evaluateProbe(probe(), required).status, 'failed');
  const audio = { index: 1, codec_type: 'audio', codec_name: 'aac', start_time: '0', duration: '1' };
  assert.equal(evaluateProbe(probe({}, [audio]), required).status, 'passed');
  assert.equal(evaluateProbe(probe({}, [{ ...audio, duration: '0.2' }]), required).status, 'failed');
  assert.equal(evaluateProbe(probe({}, [{ ...audio, start_time: '0.5' }]), required).status, 'failed');
  assert.equal(evaluateProbe(probe({}, [{ ...audio, duration: 'N/A' }]), required).status, 'failed');
  assert.equal(evaluateProbe(probe(), compilePlan(plan({ audio: 'forbidden' }))).status, 'passed');
  assert.equal(evaluateProbe(probe({}, [audio]), compilePlan(plan({ audio: 'forbidden' }))).status, 'failed');
  assert.equal(evaluateProbe(probe({}, [audio]), compilePlan(plan({ audio: 'optional' }))).status, 'passed');
});

test('Lavf Matroska tag correction respects explicit durations, other muxers and missing picture timestamps', () => {
  const input = probe({ duration: 'N/A', start_time: '-0.25', tags: { DURATION: '00:00:00.750' } });
  const compiled = compilePlan(plan());
  const actual = () => evaluateProbe(input, compiled).actual.duration;
  input.format = { format_name: 'matroska,webm', tags: { ENCODER: 'Lavf61.7.103' } };
  assert.equal(actual(), 1);
  input.format.tags.ENCODER = 'another muxer';
  assert.equal(actual(), 0.75);
  input.format.tags.ENCODER = 'Lavf61.7.103';
  input.streams[0].start_time = '0.083';
  // A missing leading PTS or a later B-frame at zero contradicts the reported start.
  input.packets = [{ stream_index: 0 }, { stream_index: 0, pts_time: '0.083' }];
  assert.equal(actual(), null);
  input.packets[0].pts_time = '0.167';
  input.packets.push({ stream_index: 0, pts_time: '0' });
  assert.equal(actual(), null);
  Object.assign(input.streams[0], { duration_ts: 900, time_base: '1/1000' });
  assert.equal(actual(), 0.9);
  input.streams[0].duration = '0.8';
  assert.equal(actual(), 0.8);
});

test('Matroska audio coverage accounts for encoder padding when converting an end tag', () => {
  const input = probe({ start_time: '0.5' }, [{ index: 1, codec_type: 'audio', codec_name: 'aac',
    start_time: '0.479', initial_padding: 1024, sample_rate: '48000', tags: { DURATION: '00:00:01.411' } }]);
  input.format = { format_name: 'matroska,webm', tags: { ENCODER: 'Lavf61.7.103' } };
  const compiled = compilePlan(plan({ audio: 'required' }));
  const result = evaluateProbe(input, compiled);
  assert.equal(result.checks.find(item => item.name === 'audio-coverage').passed, false);
  // Exactly at the 100 ms tolerance after rounding codec delay to the muxer's clock.
  input.streams[1].tags.DURATION = '00:00:01.421';
  assert.equal(evaluateProbe(input, compiled).status, 'passed');
});

function encode(file, { fps = '12', duration = '1', audioDuration, width = 64, height = 64, offset } = {}) {
  const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-f', 'lavfi', '-i', `color=c=0x2f735b:s=${width}x${height}:r=${fps}:d=${duration}`];
  if (audioDuration) args.push('-f', 'lavfi', '-i', `sine=frequency=440:sample_rate=48000:duration=${audioDuration}`);
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-threads', '1');
  if (audioDuration) args.push('-c:a', 'aac');
  if (offset) args.push('-output_ts_offset', offset);
  args.push(file);
  const output = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  assert.equal(output.status, 0, output.stderr);
}

function runCLI(directory, name, video, inputPlan, { probeOnly = true, strictTiming = false, env = {} } = {}) {
  const planPath = join(directory, `${name}.json`), out = join(directory, name);
  writeFileSync(planPath, JSON.stringify(inputPlan));
  const result = spawnSync(process.execPath, [inspector, '--video', video, '--plan', planPath, '--out', out,
    ...(probeOnly ? ['--probe-only'] : []), ...(strictTiming ? ['--strict-timing'] : [])], { encoding: 'utf8', env: { ...process.env, ...env } });
  const reportPath = join(out, 'report.json');
  return { ...result, out, report: existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, 'utf8')) : null };
}

test('an offset Matroska clip uses elapsed picture time, not its end timestamp', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion offset '));
  try {
    const video = join(dir, 'shifted.mkv');
    encode(video, { offset: '0.5' });
    const correct = runCLI(dir, 'elapsed', video, plan());
    assert.equal(correct.status, 0, correct.stderr);
    assert.equal(correct.report.technical.actual.start, 0.5);
    assert.equal(correct.report.technical.actual.duration, 1);
    const wrong = runCLI(dir, 'end', video, plan({ duration: 1.5 }));
    assert.equal(wrong.status, 1);
    assert.equal(wrong.report.technical.checks.find(item => item.name === 'duration').passed, false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('negative WebM picture timestamps survive a longer timed subtitle track', { skip: !hasFFmpeg }, t => {
  const encoders = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' });
  if (!encoders.stdout.includes('libvpx-vp9')) return t.skip('libvpx-vp9 unavailable');
  const dir = mkdtempSync(join(tmpdir(), 'motion signed webm '));
  try {
    const video = join(dir, 'negative.webm'), cues = join(dir, 'cues.vtt');
    writeFileSync(cues, 'WEBVTT\n\n00:00:00.300 --> 00:00:01.800\nTest cue\n');
    const encoded = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-f', 'lavfi', '-i', 'color=s=64x64:r=20:d=1',
      '-i', cues, '-c:v', 'libvpx-vp9', '-threads', '1', '-c:s', 'webvtt',
      '-avoid_negative_ts', 'disabled', '-output_ts_offset', '-0.25', video], { encoding: 'utf8' });
    assert.equal(encoded.status, 0, encoded.stderr);
    const native = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=start_time',
      '-of', 'json', video], { encoding: 'utf8' });
    assert.equal(native.status, 0, native.stderr);
    if (!(Number(JSON.parse(native.stdout).streams[0].start_time) < 0)) {
      return t.skip('This FFmpeg build does not retain negative VP9 timestamps');
    }
    const contract = { fps: 20, codec: 'vp9' };
    const correct = runCLI(dir, 'elapsed', video, plan(contract));
    assert.equal(correct.status, 0, correct.stderr);
    const actual = correct.report.technical.actual;
    assert.equal(actual.start, -0.25);
    assert.equal(actual.duration, 1);
    assert.equal(actual.container_duration, 1.55);
    const wrong = runCLI(dir, 'end', video, plan({ ...contract, duration: 0.75 }));
    assert.equal(wrong.report.technical.checks.find(item => item.name === 'duration').passed, false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the real CLI probes encoded silent, voiced and fractional-fps clips and rejects mismatches', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion delivery metadata '));
  try {
    const silent = join(dir, 'silent film.mp4');
    encode(silent);
    const passing = runCLI(dir, 'silent-pass', silent, plan({ audio: 'forbidden' }));
    assert.equal(passing.status, 0, passing.stderr);
    assert.equal(passing.report.sampling.status, 'not-requested');
    assert.equal(passing.report.sampling.completed, 0);
    assert.equal(passing.report.motion.status, 'not-requested');
    assert.match(passing.report.sampling.reason, /probe-only/);
    for (const [name, changes] of [
      ['width', { width: 128 }], ['fps', { fps: 24 }], ['duration', { duration: 2 }],
      ['codec', { codec: 'vp9' }], ['audio-required', { audio: 'required' }],
    ]) {
      const result = runCLI(dir, `wrong-${name}`, silent, plan(changes));
      assert.notEqual(result.status, 0, name);
      assert.equal(result.report.technical.status, 'failed');
    }
    const voiced = join(dir, 'long audio.mp4');
    encode(voiced, { audioDuration: '2' });
    assert.equal(runCLI(dir, 'voiced-pass', voiced, plan({ audio: 'required' })).status, 0);
    const masked = runCLI(dir, 'container-not-video', voiced, plan({ duration: 2, audio: 'required' }));
    assert.notEqual(masked.status, 0);
    assert.equal(masked.report.technical.actual.duration, 1);
    assert(masked.report.technical.actual.container_duration > 1.9);
    const shortAudio = join(dir, 'short audio.mp4');
    encode(shortAudio, { audioDuration: '0.2' });
    const truncated = runCLI(dir, 'audio-short', shortAudio, plan({ audio: 'required' }));
    assert.notEqual(truncated.status, 0);
    assert.equal(truncated.report.technical.checks.find(item => item.name === 'audio-coverage').passed, false);
    const fractional = join(dir, 'fractional.mp4');
    encode(fractional, { fps: '30000/1001', duration: '1.001' });
    const rational = runCLI(dir, 'fractional-pass', fractional, plan({ fps: '30000/1001', duration: 1.001 }), { strictTiming: true });
    assert.equal(rational.status, 0, rational.stderr);
    assert.equal(rational.report.technical.actual.fps, 30000 / 1001);
    assert.equal(rational.report.technical.checks.find(item => item.name === 'exact-video-duration').passed, true);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('strict timing rejects a real one-frame picture underrun even with full-length audio', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion strict timing '));
  try {
    const video = join(dir, 'picture underrun.mp4');
    encode(video, { duration: '0.91', audioDuration: '1' });
    const contract = plan({ audio: 'required' });
    const legacy = runCLI(dir, 'tolerant', video, contract);
    assert.equal(legacy.status, 0, legacy.stderr);
    assert.equal(legacy.report.technical.actual.frame_count, 11);
    assert.equal(legacy.report.technical.actual.container_duration, 1);
    const strict = runCLI(dir, 'strict', video, contract, { strictTiming: true });
    assert.equal(strict.status, 1);
    for (const name of ['exact-frame-count', 'exact-video-duration']) {
      assert.equal(strict.report.technical.checks.find(item => item.name === name).passed, false);
    }
    assert.equal(strict.report.sampling.status, 'not-requested');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('real frame extraction completes the plan and generates an escaped contact sheet without claiming review', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion delivery frames '));
  try {
    const video = join(dir, "film <script> 'quoted'.mp4");
    encode(video, { width: 1024 });
    const result = runCLI(dir, 'sampled', video, plan({ width: 1024 }), { probeOnly: false });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.report.technical.status, 'passed');
    assert.equal(result.report.sampling.status, 'passed');
    assert.equal(result.report.motion.status, 'measured');
    assert.equal(result.report.motion.frame_count, 12);
    assert.equal(result.report.motion.temporal_summary.low_change_fraction, 1);
    assert.equal(result.report.motion.shots[0].temporal_summary.effective_change_fraction, null);
    assert(result.report.sampling.requested > 0);
    assert.equal(result.report.sampling.completed, result.report.sampling.requested);
    assert.equal(result.report.sampling.samples.length, compilePlan(plan()).samples.length);
    for (const sample of result.report.sampling.samples) {
      assert(sample.frame >= 0 && sample.frame < 12);
      assert(sample.reasons.length > 0);
      assert(existsSync(join(result.out, sample.file)));
      const png = readFileSync(join(result.out, sample.file));
      assert.equal(png.readUInt32BE(16), 1024, 'Inspection frames must not be downsampled.');
      assert.equal(png.readUInt32BE(20), 64);
    }
    for (const key of ['visual', 'playback', 'audio_sync']) assert.equal(result.report[key].status, 'not-reviewed');
    const html = readFileSync(join(result.out, 'contact-sheet.html'), 'utf8');
    assert.match(html, /&lt;script&gt;/);
    assert.doesNotMatch(html, /<script>/);
    assert.match(html, /frame 0/);
    assert.match(html, /not-reviewed/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a dense production plan extracts every declared frame in order with the correct pixels', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion delivery dense frames '));
  try {
    const video = join(dir, 'changing frames.mp4');
    const encoded = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y',
      '-f', 'lavfi', '-i', 'testsrc2=size=64x64:rate=24:duration=12',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-threads', '1', video], { encoding: 'utf8' });
    assert.equal(encoded.status, 0, encoded.stderr);
    const inputPlan = plan({ fps: 24, duration: 12, audio: 'forbidden' });
    inputPlan.events = Array.from({ length: 48 }, (_, i) => ({
      id: `cut-${i + 1}`, at: (i + 1) * 5 / 24, kind: 'match-cut',
    }));
    const compiled = compilePlan(inputPlan);
    assert(compiled.samples.length > 130, 'Exercise a dense, non-contiguous production sampling plan.');
    const result = runCLI(dir, 'dense', video, inputPlan, { probeOnly: false });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.report.sampling.status, 'passed');
    assert.equal(result.report.sampling.completed, compiled.samples.length);
    assert.deepEqual(result.report.sampling.samples.map(({ file, ...sample }) => sample), compiled.samples,
      'Frame numbers, times and all reasons must survive extraction.');

    // Decode the complete source independently, without a select expression.
    // Compare pixels rather than accepting files that are merely numbered correctly.
    const decode = input => spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin',
      '-i', input, '-an', '-fps_mode', 'passthrough', '-pix_fmt', 'rgb24', '-threads', '1', '-f', 'rawvideo', 'pipe:1'],
    { maxBuffer: 8 * 1024 * 1024 });
    const sourcePixels = decode(video), samplePixels = decode(join(result.out, 'frame-%06d.png'));
    assert.equal(sourcePixels.status, 0, String(sourcePixels.stderr));
    assert.equal(samplePixels.status, 0, String(samplePixels.stderr));
    const bytesPerFrame = 64 * 64 * 3;
    assert.equal(sourcePixels.stdout.length, compiled.frameCount * bytesPerFrame);
    assert.equal(samplePixels.stdout.length, compiled.samples.length * bytesPerFrame);
    compiled.samples.forEach((sample, index) => {
      const expected = sourcePixels.stdout.subarray(sample.frame * bytesPerFrame, (sample.frame + 1) * bytesPerFrame);
      const actual = samplePixels.stdout.subarray(index * bytesPerFrame, (index + 1) * bytesPerFrame);
      assert(actual.equals(expected), `Sample ${index + 1} must contain source frame ${sample.frame}.`);
    });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('bad contracts, absent tools and invalid probe JSON are failures recorded in report.json', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion delivery failures '));
  try {
    const video = join(dir, 'input.mp4');
    encode(video);
    const invalid = runCLI(dir, 'bad-contract', video, { schema_version: 1 }, { probeOnly: false });
    assert.notEqual(invalid.status, 0);
    assert.equal(invalid.report.technical.phase, 'plan');
    assert.equal(invalid.report.sampling.status, 'blocked');
    const missing = runCLI(dir, 'no-probe', video, plan(), { env: { FFPROBE_PATH: join(dir, 'missing-ffprobe') } });
    assert.notEqual(missing.status, 0);
    assert.match(missing.report.technical.errors.join(' '), /executable not found/);
    const noExtractor = runCLI(dir, 'no-ffmpeg', video, plan(), { probeOnly: false, env: { FFMPEG_PATH: join(dir, 'missing-ffmpeg') } });
    assert.notEqual(noExtractor.status, 0);
    assert.equal(noExtractor.report.technical.status, 'passed');
    assert.equal(noExtractor.report.sampling.status, 'failed');
    if (process.platform !== 'win32') {
      const fake = join(dir, 'invalid-json-probe');
      writeFileSync(fake, '#!/bin/sh\nprintf "%s\\n" "invalid JSON"\n', { mode: 0o755 });
      const malformed = runCLI(dir, 'bad-json', video, plan(), { env: { FFPROBE_PATH: fake } });
      assert.notEqual(malformed.status, 0);
      assert.match(malformed.report.technical.errors.join(' '), /invalid JSON/);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('outputs cannot overwrite a production plan, source film or existing sampled file', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion delivery preserve '));
  try {
    const video = join(dir, 'input.mp4'), planPath = join(dir, 'report.json');
    encode(video);
    writeFileSync(planPath, JSON.stringify(plan()));
    const originalPlan = readFileSync(planPath), originalVideo = readFileSync(video);
    const collision = spawnSync(process.execPath, [inspector, '--video', video, '--plan', planPath, '--out', dir], { encoding: 'utf8' });
    assert.notEqual(collision.status, 0);
    assert.match(collision.stderr, /overwrite an input/);
    assert(readFileSync(planPath).equals(originalPlan));
    assert(readFileSync(video).equals(originalVideo));
    const out = join(dir, 'occupied');
    mkdirSync(out);
    writeFileSync(join(out, 'frame-000001.png'), 'keep this existing file');
    const occupied = runCLI(dir, 'occupied', video, plan(), { probeOnly: false });
    assert.notEqual(occupied.status, 0);
    assert.equal(occupied.report.sampling.status, 'failed');
    assert.equal(readFileSync(join(out, 'frame-000001.png'), 'utf8'), 'keep this existing file');
    const oldReport = readFileSync(join(out, 'report.json'));
    const again = runCLI(dir, 'occupied', video, plan());
    assert.notEqual(again.status, 0);
    assert.match(again.stderr, /Report already exists/);
    assert(readFileSync(join(out, 'report.json')).equals(oldReport));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});


test('the CLI checks displayed dimensions after MP4 rotation and samples the same orientation', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion delivery rotation '));
  try {
    const source = join(dir, 'source.mp4'), rotated = join(dir, 'rotated.mp4');
    encode(source, { width: 64, height: 128 });
    // Set the ISO BMFF track display matrix directly: newer FFmpeg versions
    // no longer write rotation via -metadata, and the fixture needs no remuxer.
    const bytes = readFileSync(source);
    const trackHeader = bytes.indexOf(Buffer.from('tkhd'));
    assert(trackHeader > 0);
    assert.equal(bytes[trackHeader + 4], 0, 'Fixture uses a version-zero track header.');
    [0, 65536, 0, -65536, 0, 0, 0, 0, 1073741824].forEach((value, index) => {
      bytes.writeInt32BE(value, trackHeader + 44 + index * 4);
    });
    writeFileSync(rotated, bytes);
    const wrong = runCLI(dir, 'wrong-orientation', rotated, plan({ width: 64, height: 128 }));
    assert.notEqual(wrong.status, 0, 'Coded dimensions must not hide a rotated delivery.');
    assert.equal(wrong.report.technical.checks.find(item => item.name === 'width').passed, false);
    const correct = runCLI(dir, 'display-orientation', rotated, plan({ width: 128, height: 64 }), { probeOnly: false });
    assert.equal(correct.status, 0, correct.stderr);
    assert.equal(Math.abs(correct.report.technical.actual.rotation), 90);
    for (const sample of correct.report.sampling.samples) {
      const png = readFileSync(join(correct.out, sample.file));
      assert.equal(png.readUInt32BE(16), 128);
      assert.equal(png.readUInt32BE(20), 64);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});


test('display rotation supports legacy tags and fails closed on unsupported angles', () => {
  const compiled = compilePlan(plan({ width: 128, height: 64 }));
  const input = probe({ width: 64, height: 128, tags: { rotate: '-270' } });
  assert.equal(evaluateProbe(input, compiled).status, 'passed');
  input.streams[0].side_data_list = [{ side_data_type: 'Display Matrix', rotation: -90 }];
  input.streams[0].tags.rotate = '0';
  assert.equal(evaluateProbe(input, compiled).status, 'passed', 'Display matrix takes precedence over tags.');
  for (const rotation of [45, 'invalid', null]) {
    input.streams[0].side_data_list[0].rotation = rotation;
    const result = evaluateProbe(input, compiled);
    assert.equal(result.checks.find(item => item.name === 'display-rotation').passed, false);
  }
  assert.equal(evaluateProbe(probe({ tags: { rotate: '360' } }), compilePlan(plan())).status, 'passed');
});

test('shot summaries exclude cross-cut pairs and keep global VFR time and indices', () => {
  const samples = [0, 0.1, 0.5, 0.7, 1, 1.1].map((time, i) => ({ time, change: [null, 0, 1, 0, 1, 1][i] }));
  const shots = [[0, 0.5], [0.5, 1], [1, 1.1], [1.1, 1.2]].map(([start, end], id) => ({ id, start, end }));
  shots[1].start += 1e-8;
  const result = summarizeShots(samples, { shots, video: { fps: 24, duration: 1.2 } }, 0.002);
  assert.deepEqual(result.map(s => s.frame_count), [2, 2, 1, 1]);
  assert.equal(result[0].temporal_summary.low_change_fraction, 1);
  const second = result[1].temporal_summary;
  assert.equal(second.effective_change_fraction, null);
  assert.equal(second.longest_low_change.start, 0.5);
  assert.equal(second.longest_low_change.first_frame, 2);
  assert.equal(second.longest_low_change.last_frame, 3);
  assert.equal(result[2].temporal_summary, null);
  assert.equal(samples[2].change, 1);
});

test('encoded half-second slides reveal concentrated change and still interiors', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion slides '));
  try {
    const video = join(dir, 'slides.mp4');
    const output = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i',
      "nullsrc=s=64x64:r=24:d=2,geq=lum='32+64*mod(floor(N/12),2)':cb=128:cr=128",
      '-threads', '1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', video], { encoding: 'utf8' });
    assert.equal(output.status, 0, output.stderr);
    const p = plan({ duration: 2, fps: 24 });
    p.shots = Array.from({ length: 4 }, (_, i) => ({
      ...p.shots[0], id: 'plate-' + i, start: i / 2, end: (i + 1) / 2, focal_subject: 'A <shape>',
    }));
    const result = runCLI(dir, 'review', video, p, { probeOnly: false });
    assert.equal(result.status, 0, result.stderr);
    const { temporal_summary: film, shots } = result.report.motion;
    assert(Math.abs(film.low_change_fraction - 44 / 47) < 1e-9);
    assert(Math.abs(film.effective_change_fraction - 3 / 47) < 1e-9);
    assert(shots.every(s => s.temporal_summary.low_change_fraction === 1));
    const sheet = readFileSync(join(result.out, 'contact-sheet.html'), 'utf8');
    assert.match(sheet, /plate-3 · A &lt;shape&gt;/);
    assert.match(sheet, /93\.6%/);
    assert.match(sheet, /1\.500–1\.958 s/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a one-frame delivery leaves temporal comparisons unmeasured', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion single '));
  try {
    const video = join(dir, 'one.mp4');
    encode(video, { fps: '1' });
    const result = runCLI(dir, 'one', video, plan({ fps: 1 }), { probeOnly: false });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.report.motion.status, 'insufficient-frames');
    assert.equal(result.report.sampling.completed, 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the story strip shows the planned frames before disclosing the intended result', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion story '));
  try {
    const video = join(dir, 'beat.mp4');
    encode(video);
    const input = plan();
    input.events.push({ id: 'fade', kind: 'exit', at: 11 / 12 });
    input.story_beats = [{ event: 'result', visible: 'Green <script> & light', until: 'fade', min_hold: 0.4 }];
    const result = runCLI(dir, 'story', video, input, { probeOnly: false });
    assert.equal(result.status, 0, result.stderr);
    const [beat] = result.report.plan.story_beats;
    assert.deepEqual([beat.first_frame, beat.last_frame], [6, 10]);
    const html = readFileSync(join(result.out, 'contact-sheet.html'), 'utf8');
    const strip = html.split('<h2>Story beats</h2>')[1].split('</section>')[0];
    assert.deepEqual([...strip.matchAll(/alt="Frame (\d+)"/g)].map(m => Number(m[1])), [6, 8, 10]);
    assert.match(strip, /<details><summary>Show planned change<\/summary><p>Green &lt;script&gt; &amp; light<\/p>/);
    assert.equal(result.report.visual.status, 'not-reviewed');
    const probe = runCLI(dir, 'metadata', video, input);
    assert.equal(probe.report.sampling.status, 'not-requested');
    assert(!existsSync(join(probe.out, 'contact-sheet.html')));
    input.story_beats[0].min_hold = 0.5;
    const rejected = runCLI(dir, 'truncated', video, input, { probeOnly: false });
    assert.equal(rejected.status, 1);
    assert.equal(rejected.report.technical.phase, 'plan');
    assert.equal(rejected.report.sampling.status, 'blocked');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the delivery report identifies selected events and measures every frame', { skip: !hasFFmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion selection '));
  try {
    const video = join(dir, 'clip.mp4');
    encode(video);
    const input = plan();
    input.events.push({ id: 'end', at: 0.8, kind: 'release' });
    input.inspection_events = ['result'];
    const result = runCLI(dir, 'scoped', video, input, { probeOnly: false });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.report.plan.event_count, 2);
    assert.deepEqual(result.report.plan.inspection_events, ['result']);
    assert.equal(result.report.motion.frame_count, 12);
    const sheet = readFileSync(join(result.out, 'contact-sheet.html'), 'utf8');
    assert.match(sheet, /Selected 1 of 2 events/);
    assert.match(sheet, /event:result:nearest/);
    assert.doesNotMatch(sheet, /event:end:/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
