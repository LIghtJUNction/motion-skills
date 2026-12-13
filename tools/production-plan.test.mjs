import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseFps, validatePlan, compilePlan } from '../skills/motion-skills/scripts/production-plan.mjs';

import { captionCue } from '../skills/motion-skills/scripts/caption-cue.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cli = join(root, 'skills/motion-skills/scripts/production-plan.mjs');
const example = JSON.parse(readFileSync(join(root, 'skills/motion-skills/references/production-plan.example.json'), 'utf8'));
const basic = () => ({
  schema_version: 1,
  video: { width: 640, height: 360, fps: 30, duration: 6, audio: 'forbidden' },
  shots: [{ id: 'single', start: 0, end: 6, purpose: 'Inspect a shape.', focal_subject: 'A shape', camera_reason: 'A still camera makes the change legible.' }],
  events: [], sound_cues: [], text: [],
});
const text = () => ({ id: 'label', text: 'Ready', enter: 0, readable_from: 1, readable_until: 5, exit: 6, min_hold: 3, bounds: { x: 10, y: 10, width: 200, height: 50 } });
const expectInvalid = (plan, pattern) => {
  const result = validatePlan(plan);
  assert.equal(result.valid, false);
  assert(result.errors.some(error => pattern.test(error)), JSON.stringify(result.errors));
  assert.throws(() => compilePlan(plan), pattern);
};

test('the reference plan compiles without mutating its rational frame rate or cue declarations', () => {
  const original = structuredClone(example), compiled = compilePlan(example);
  assert.deepEqual(example, original);
  assert.equal(compiled.video.fps, 30000 / 1001);
  assert.equal(compiled.frameCount, Math.round(12 * 30000 / 1001));
  assert.equal(compiled.sound_cues[0].at, 2.5);
  assert.equal(compiled.sound_cues[0].offset, 0);
  compiled.shots[0].purpose = 'Changed';
  assert.deepEqual(example, original);
});

test('frame rates accept positive numbers and integer ratios without string coercion', () => {
  for (const [input, expected] of [[24, 24], [29.97, 29.97], ['30000/1001', 30000 / 1001], [' 60000/1001 ', 60000 / 1001]]) assert.equal(parseFps(input), expected);
  for (const input of [undefined, null, '', '30', '1/0', '0/1', '-30/1', '1/-2', '1.5/1', '1/2/3', true, 0, -1, Infinity, NaN]) assert.throws(() => parseFps(input), /fps/);
});

test('missing input and malformed required structures return validation errors', () => {
  for (const value of [undefined, null, [], 'plan', 1, {}]) expectInvalid(value, /plan|schema_version/);
  for (const key of ['shots', 'events', 'sound_cues', 'text']) {
    const plan = basic(); delete plan[key]; expectInvalid(plan, new RegExp(key));
    plan[key] = [null]; expectInvalid(plan, new RegExp(key));
  }
  const plan = basic(); plan.video = []; expectInvalid(plan, /video/);
});

test('numeric fields reject strings, nonfinite values, nonpositive dimensions and subframe films', () => {
  for (const [key, value] of [['width', 0], ['height', 10.5], ['width', '640'], ['duration', 0], ['duration', -1], ['duration', Infinity], ['fps', NaN], ['fps', true]]) {
    const plan = basic(); plan.video[key] = value; expectInvalid(plan, /video/);
  }
  for (const duration of [0.01, Number.MAX_VALUE]) { const plan = basic(); plan.video.duration = duration; plan.shots[0].end = duration; expectInvalid(plan, /frame count/); }
  const plan = basic(); plan.video.duration = 1 / 30; plan.shots[0].end = 1 / 30;
  assert.equal(compilePlan(plan).frameCount, 1);
});

test('schema, audio policy and optional codec declarations are explicit', () => {
  for (const value of [0, '1', null]) { const plan = basic(); plan.schema_version = value; expectInvalid(plan, /schema_version/); }
  const plan = basic(); plan.video.audio = 'silent'; expectInvalid(plan, /video.audio/);
  for (const key of ['codec', 'pixel_format']) { const plan = basic(); plan.video[key] = ''; expectInvalid(plan, new RegExp(key)); }
});

test('a silent single static shot is valid, with no mandatory style or camera quota', () => {
  const result = compilePlan(basic());
  assert.equal(result.frameCount, 180);
  assert.equal(result.shots.length, 1);
  assert.deepEqual(result.sound_cues, []);
  assert.equal(result.samples[0].frame, 0);
  assert.equal(result.samples.at(-1).frame, 179);
});

test('shots must be nonempty and continuously cover the duration in order', () => {
  const empty = basic(); empty.shots = []; expectInvalid(empty, /at least one/);
  for (const [start, end] of [[0.2, 6], [0, 5.8], [0, 6.2], [2, 1]]) {
    const plan = basic(); Object.assign(plan.shots[0], { start, end }); expectInvalid(plan, /shots/);
  }
  for (const start of [2.9, 3.1]) {
    const plan = basic(); plan.shots[0].end = 3;
    plan.shots.push({ ...plan.shots[0], id: 'second', start, end: 6 }); expectInvalid(plan, /gap or overlap/);
  }
  const plan = basic(); plan.shots[0].end = 3;
  plan.shots.push({ ...plan.shots[0], id: 'second', start: 3 + 1e-9, end: 6 });
  assert.equal(validatePlan(plan).valid, true);
});

test('shot intent and identifiers cannot be blank or duplicated', () => {
  for (const key of ['id', 'purpose', 'focal_subject', 'camera_reason']) { const plan = basic(); plan.shots[0][key] = ' '; expectInvalid(plan, new RegExp(key)); }
  const plan = basic(); plan.shots[0].end = 3; plan.shots.push({ ...plan.shots[0], start: 3, end: 6 }); expectInvalid(plan, /duplicates/);
});

test('duplicate event, sound cue, and text IDs are rejected within their collection', () => {
  for (const key of ['events', 'sound_cues', 'text']) {
    const plan = basic(); plan.video.audio = 'optional';
    plan.events = [{ id: 'contact', at: 2, kind: 'contact' }];
    plan.sound_cues = [{ id: 'foley', event: 'contact' }]; plan.text = [text()];
    plan[key].push(structuredClone(plan[key][0])); expectInvalid(plan, /duplicates/);
  }
});

test('events validate times and kind without depending on declaration order', () => {
  const plan = basic(); plan.events = [{ id: 'later', at: 4, kind: 'land' }, { id: 'earlier', at: 1, kind: 'lift' }];
  assert.equal(validatePlan(plan).valid, true);
  for (const at of [-0.1, 7, '2', Infinity]) { const plan = basic(); plan.events = [{ id: 'event', at, kind: 'land' }]; expectInvalid(plan, /events/); }
  plan.events[0].kind = ''; expectInvalid(plan, /kind/);
});

test('sound cues resolve references and allow explicit anticipation offsets', () => {
  const plan = basic(); plan.video.audio = 'required'; plan.events = [{ id: 'land', at: 3, kind: 'landing' }];
  plan.sound_cues = [{ id: 'early', event: 'land', offset: -0.2, duration: 0.5 }, { id: 'onset', event: 'land' }];
  const cues = compilePlan(plan).sound_cues;
  assert.equal(cues[0].at, 2.8); assert.equal(cues[1].at, 3); assert.equal(cues[1].duration, 0);
  plan.video.audio = 'forbidden'; expectInvalid(plan, /forbidden/);
});

test('sound cue references, numeric values and resolved ends cannot escape the timeline', () => {
  for (const cue of [{ event: 'missing' }, { event: 'event', offset: -3 }, { event: 'event', offset: 5 }, { event: 'event', duration: 5 }, { event: 'event', duration: -1 }, { event: 'event', offset: '1' }, { event: 'event', duration: null }]) {
    const plan = basic(); plan.video.audio = 'optional'; plan.events = [{ id: 'event', at: 2, kind: 'land' }]; plan.sound_cues = [{ id: 'sound', ...cue }];
    expectInvalid(plan, /sound_cues/);
  }
});

test('declared readability excludes entrance time and uses an explicit positive hold budget', () => {
  const plan = basic(); plan.text = [text()]; assert.equal(validatePlan(plan).valid, true);
  plan.text[0].readable_from = 3; expectInvalid(plan, /shorter than min_hold/);
  for (const value of [undefined, 0, -1, Infinity, '2']) { const plan = basic(); plan.text = [{ ...text(), min_hold: value }]; expectInvalid(plan, /min_hold/); }
});

test('text interval ordering, cropped boxes and missing rendered instants fail the plan', () => {
  for (const values of [{ enter: 2 }, { readable_until: 0.5 }, { exit: 4 }, { exit: 7 }]) {
    const plan = basic(); plan.text = [{ ...text(), ...values }]; expectInvalid(plan, /text/);
  }
  for (const bounds of [null, { x: -1, y: 1, width: 100, height: 40 }, { x: 600, y: 1, width: 100, height: 40 }, { x: 1, y: 350, width: 100, height: 40 }, { x: 1, y: 1, width: 0, height: 40 }]) {
    const plan = basic(); plan.text = [{ ...text(), bounds }]; expectInvalid(plan, /bounds/);
  }
  const plan = basic(); plan.text = [{ ...text(), readable_from: 1.001, readable_until: 1.002, min_hold: 0.001 }];
  expectInvalid(plan, /no encoded frame/);
});

test('readability samples stay inside the clear interval, never in the reveal or exit', () => {
  const plan = basic(); plan.text = [{ ...text(), readable_from: 1.01, readable_until: 4.99 }];
  const samples = compilePlan(plan).samples.filter(sample => sample.reasons.some(reason => reason.startsWith('text:')));
  assert.equal(samples.length, 3);
  assert.equal(samples[0].frame, 31); assert.equal(samples.at(-1).frame, 149);
  assert(samples.every(sample => sample.seconds >= 1.01 && sample.seconds < 4.99));
});

test('boundary samples include both shots, event reasons and end-of-film clamping', () => {
  const plan = basic(); plan.shots[0].end = 3;
  plan.shots.push({ ...plan.shots[0], id: 'second', start: 3, end: 6 });
  plan.events = [{ id: 'join', at: 3, kind: 'cut' }, { id: 'finish', at: 6, kind: 'end' }];
  const samples = compilePlan(plan).samples, boundary = samples.find(sample => sample.frame === 90);
  assert(boundary.reasons.includes('shot:single:end:nearest'));
  assert(boundary.reasons.includes('shot:second:start:nearest'));
  assert(boundary.reasons.includes('event:join:nearest'));
  assert(samples.find(sample => sample.frame === 89)); assert(samples.find(sample => sample.frame === 91));
  assert(samples.at(-1).reasons.some(reason => reason.startsWith('event:finish:')));
  assert(samples.every(sample => Number.isInteger(sample.frame) && sample.frame >= 0 && sample.frame < 180 && sample.seconds < 6));
  assert.equal(new Set(samples.map(sample => sample.frame)).size, samples.length);
  assert.deepEqual(samples.map(sample => sample.frame), samples.map(sample => sample.frame).sort((a, b) => a - b));
});

test('one-frame and fractional-rate plans never sample an invalid endpoint', () => {
  for (const [fps, duration] of [[30, 1 / 30], ['30000/1001', 6], [29.97, 6.017]]) {
    const plan = basic(); plan.video.fps = fps; plan.video.duration = duration; plan.shots[0].end = duration;
    plan.events = [{ id: 'end', at: duration, kind: 'finish' }];
    const compiled = compilePlan(plan);
    assert(compiled.samples.every(sample => sample.frame < compiled.frameCount && sample.seconds < duration));
    assert.equal(compiled.samples.at(-1).frame, compiled.frameCount - 1);
  }
});

test('floating-point tolerance cannot admit many extra frames at a very high frame rate', () => {
  const plan = basic(); plan.video.fps = 1e9; plan.video.duration = 1e-9; plan.shots[0].end = 1e-9;
  assert.equal(compilePlan(plan).frameCount, 1);
  plan.events = [{ id: 'late', at: 1e-8, kind: 'change' }];
  expectInvalid(plan, /exceeds video.duration/);
});

test('sample limit fails explicitly without silently discarding review evidence', () => {
  const plan = basic(); plan.video.duration = 900; plan.shots[0].end = 900;
  plan.events = Array.from({ length: 200 }, (_, index) => ({ id: `event-${index}`, at: 1 + index * 4, kind: 'change' }));
  assert.equal(validatePlan(plan).valid, true);
  assert.throws(() => compilePlan(plan), /more than 512 inspection samples/);
});

test('CLI prints machine-readable JSON and uses exit 1 for invalid data or missing inputs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-production-plan-'));
  try {
    const path = join(dir, 'plan with spaces.json');
    writeFileSync(path, JSON.stringify(basic()));
    let result = spawnSync(process.execPath, [cli, path], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr); assert.equal(JSON.parse(result.stdout).frameCount, 180);
    writeFileSync(path, JSON.stringify({}));
    result = spawnSync(process.execPath, [cli, path], { encoding: 'utf8' });
    assert.equal(result.status, 1); assert.match(result.stderr, /Invalid production plan/); assert.equal(result.stdout, '');
    writeFileSync(path, '{');
    assert.equal(spawnSync(process.execPath, [cli, path]).status, 1);
    assert.equal(spawnSync(process.execPath, [cli]).status, 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a retained audio attack aligns with the event instead of the file start', () => {
  const plan = basic(); plan.video.audio = 'required';
  plan.events = [{ id: 'contact', at: 3, kind: 'contact' }];
  plan.sound_cues = [{ id: 'material', event: 'contact', offset: 0.1, duration: 1, asset_anchor: 0.25 }];
  const compiled = compilePlan(plan), cue = compiled.sound_cues[0];
  assert(Math.abs(cue.at - 2.85) < 1e-10);
  assert(Math.abs(cue.anchor_at - 3.1) < 1e-10);
  assert(Math.abs(cue.at + cue.asset_anchor - cue.anchor_at) < 1e-10);
  assert(compiled.samples.some(sample => sample.reasons.includes('sound:material:anchor:nearest')));
  assert.equal(plan.sound_cues[0].asset_anchor, 0.25);
});

test('the live-action rehearsal transfers the grip and lets the sound motivate the camera', () => {
  const path = join(root, 'skills/elastic-character-performance/references/live-action-rehearsal.json');
  const plan = compilePlan(JSON.parse(readFileSync(path, 'utf8')));
  const at = id => plan.events.find(event => event.id === id).at;
  assert(at('grip') < at('transfer') && at('transfer') < at('open'));
  const bell = plan.sound_cues.find(cue => cue.id === 'swinging-bell');
  assert(Math.abs(bell.at + bell.duration - at('damp')) < 1e-9);
  const strings = plan.sound_cues.find(cue => cue.id === 'strings');
  assert.equal(strings.anchor_at, at('pluck'));
  assert(at('brush') < strings.anchor_at && strings.anchor_at < at('follow'));
  assert.equal(plan.story_beats.at(-1).last_frame, plan.frameCount - 1);
});

test('audio anchors remain inside the retained clip and cannot move it outside the film', () => {
  const make = () => {
    const plan = basic(); plan.video.audio = 'optional';
    plan.events = [{ id: 'contact', at: 0.1, kind: 'contact' }];
    plan.sound_cues = [{ id: 'material', event: 'contact', duration: 1, asset_anchor: 0.05 }];
    return plan;
  };
  for (const anchor of [-0.1, 1, 2, Infinity, NaN, true, '0.1', null]) {
    const plan = make(); plan.sound_cues[0].asset_anchor = anchor;
    expectInvalid(plan, /asset_anchor/);
  }
  const early = make(); early.sound_cues[0].asset_anchor = 0.2;
  expectInvalid(early, /resolved time/);
  const marker = make(); marker.sound_cues[0].duration = 0;
  expectInvalid(marker, /asset_anchor/);
  marker.sound_cues[0].asset_anchor = 0;
  assert.equal(compilePlan(marker).sound_cues[0].at, 0.1);
});

test('readable boxes conflict only on shared frames with positive area', () => {
  const a = { ...text(), id: 'caption', readable_until: 3, min_hold: 1 };
  const b = { ...text(), id: 'label', readable_from: 3, min_hold: 1 };
  const plan = { ...basic(), text: [b, a] };
  assert.equal(validatePlan(plan).valid, true, 'a handoff reuses the same bounds');
  b.readable_from = 2.999;
  assert.equal(validatePlan(plan).valid, true, 'the overlap falls between frames');
  b.readable_from = 89 / 30;
  expectInvalid(plan, /"caption" and "label" overlap on frames 89–89/);
  b.bounds.y = a.bounds.y + a.bounds.height;
  assert.equal(validatePlan(plan).valid, true, 'touching edges do not cover pixels');
  b.bounds.y -= 1;
  expectInvalid(plan, /overlap on frames/);
  b.bounds.x += b.bounds.width;
  assert.equal(validatePlan(plan).valid, true);
});

test('intentional lettering layers share a named exception without hiding another caption', () => {
  const plan = { ...basic(), text: [text(), { ...text(), id: 'inlay', overlap_group: 'wordmark' }] };
  expectInvalid(plan, /overlap on frames/);
  plan.text[0].overlap_group = ' ';
  expectInvalid(plan, /overlap_group/);
  plan.text[0].overlap_group = 'wordmark';
  assert.equal(compilePlan(plan).text.length, 2);
  plan.text.push({ ...text(), id: 'captions', overlap_group: 'translation' });
  expectInvalid(plan, /"captions" overlap/);
});

test('every shot owns its midpoint and at least one timestamp, even at fractional rates', () => {
  const plan = basic(), fps = 30000 / 1001;
  plan.video.fps = '30000/1001';
  const shot = plan.shots[0];
  shot.end = 1 / fps;
  plan.shots.push({ ...shot, id: 'next', start: shot.end, end: 6 });
  assert(compilePlan(plan).samples[0].reasons.includes('shot:single:midpoint'));
  plan.shots[1].end = 1.1 / fps;
  plan.shots.push({ ...shot, id: 'flash', start: 1.1 / fps, end: 1.8 / fps },
    { ...shot, id: 'rest', start: 1.8 / fps, end: 6 });
  expectInvalid(plan, /shots\[2\] has no encoded frame/);
});

function storyPlan() {
  const plan = basic();
  plan.shots[0].end = 4;
  plan.shots.push({ ...plan.shots[0], id: 'result', start: 4, end: 6 });
  plan.events = [
    { id: 'open', at: 4, kind: 'result' }, { id: 'release', at: 2, kind: 'action' },
    { id: 'fade', at: 5.4, kind: 'transition' },
  ];
  plan.story_beats = [
    { event: 'release', visible: 'The latch lifts clear.', min_hold: 1 },
    { event: 'open', visible: 'The door opens.', until: 'fade', min_hold: 1.4 },
  ];
  return plan;
}

test('story samples remain inside the shot and stop before the first obscured frame', () => {
  const plan = storyPlan(), before = structuredClone(plan);
  const compiled = compilePlan(plan);
  assert.deepEqual(plan, before);
  assert.deepEqual(compiled.story_beats.map(b => [b.shot, b.first_frame, b.last_frame]), [
    ['single', 60, 119], ['result', 120, 161],
  ]);
  const frames = compiled.samples.filter(s => s.reasons.some(r => r.startsWith('story:open:')));
  assert.deepEqual(frames.map(s => s.frame), [120, 140, 161]);
  assert(frames[0].reasons.includes('event:open:nearest'));
  assert.equal(compilePlan(basic()).story_beats, undefined);
});

test('a cut, a new beat, a fade or the end cannot inflate visible time', () => {
  const plan = storyPlan();
  plan.story_beats[0].min_hold = 2.01;
  expectInvalid(plan, /release.*shorter than min_hold/);
  plan.story_beats[0].min_hold = 1;
  plan.events[0].at = 2.25;
  expectInvalid(plan, /release.*Found 8 frames/);
  plan.events[0].at = 4;
  plan.events[2].at = 5;
  expectInvalid(plan, /open.*Found 30 frames/);
  delete plan.story_beats[1].until;
  plan.events[0].at = 5.98;
  expectInvalid(plan, /open.*Found 0 frames/);
  plan.events[0].at = 6;
  expectInvalid(plan, /no encoded frame/);
});

test('story budgets survive fractional rates and reject subframe shortfalls', () => {
  const plan = storyPlan(), fps = 30000 / 1001;
  plan.video.fps = '30000/1001';
  plan.events[0].at = 122 / fps;
  plan.events[2].at = 164 / fps;
  plan.story_beats[1].min_hold = 42 / fps;
  assert.equal(compilePlan(plan).story_beats[1].last_frame, 163);
  plan.events[0].at = 122.1 / fps;
  plan.story_beats[1].min_hold = 41.8 / fps;
  expectInvalid(plan, /Found 41 frames, need 42/);
});

test('invalid story evidence, budgets, event references and order are reported', () => {
  for (const story_beats of [null, {}, [null], [...storyPlan().story_beats].reverse()]) {
    expectInvalid({ ...storyPlan(), story_beats }, /story_beats/);
  }
  for (const change of [{ event: 'unknown' }, { visible: ' ' }, { min_hold: 0 }, { min_hold: '1' },
    { min_hold: Infinity }, { until: 'missing' }, { until: 'fade' }, { until: 'release' }]) {
    const plan = storyPlan();
    Object.assign(plan.story_beats[0], change);
    expectInvalid(plan, /story_beats\[0\]/);
  }
});

test('a fractional readable interval must supply the requested number of frames', () => {
  const cue = { ...text(), readable_from: 1.01, readable_until: 1.12, min_hold: 0.11 };
  expectInvalid({ ...basic(), text: [cue] }, /too few readable frames/);
  cue.readable_until = 1.14;
  assert.equal(validatePlan({ ...basic(), text: [cue] }).valid, true);
});

test('a beat at a computed shot boundary belongs to the incoming shot', () => {
  const plan = storyPlan();
  plan.shots[0].end = plan.shots[1].start = 0.1 + 0.2;
  plan.events[1].at = 0.3;
  const [beat] = compilePlan(plan).story_beats;
  assert.equal(beat.shot, 'result');
  assert.equal(beat.first_frame, 9);
});

test('dense scores retain all notes and cues while selecting event neighborhoods for inspection', () => {
  const plan = basic();
  Object.assign(plan.video, { fps: 60, duration: 40, audio: 'required' });
  plan.shots[0].end = 40;
  plan.events = Array.from({ length: 600 }, (_, i) => ({ id: 'note-' + i, at: i * 0.06, kind: 'key' }));
  plan.sound_cues = plan.events.map(({ id }) => ({ id: 'cue-' + id, event: id }));
  assert.throws(() => compilePlan(plan), /more than 512 inspection samples/);
  plan.inspection_events = ['note-5', 'note-250', 'note-599'];
  const original = structuredClone(plan);
  const result = compilePlan(plan);
  assert.deepEqual(plan, original);
  assert.deepEqual(result.events, plan.events);
  assert.deepEqual(result.sound_cues.map(cue => cue.at), plan.events.map(event => event.at));
  assert.deepEqual(result.inspection_events, plan.inspection_events);
  const reasons = result.samples.flatMap(sample => sample.reasons);
  for (const id of plan.inspection_events) {
    for (const phase of ['before', 'nearest', 'after']) assert(reasons.includes('event:' + id + ':' + phase));
  }
  assert.equal(reasons.filter(reason => reason.startsWith('event:')).length, 9);
  plan.inspection_events = plan.events.map(event => event.id);
  assert.throws(() => compilePlan(plan), /more than 512 inspection samples/);
});

test('inspection selections require distinct known IDs and leave every event subject to validation', () => {
  const plan = basic();
  plan.events = [{ id: 'intro', at: 1, kind: 'note' }, { id: 'end', at: 5, kind: 'note' }];
  for (const selection of [null, [], 'intro', [1], ['unlisted'], ['intro', 'intro']]) {
    expectInvalid({ ...plan, inspection_events: selection }, /inspection_events/);
  }
  plan.inspection_events = ['intro'];
  plan.events[1].at = 7;
  expectInvalid(plan, /events\[1\].at/);
});

test('frame selection preserves cuts, story holds, readable text and sound anchors for other events', () => {
  const plan = basic();
  plan.video.audio = 'required';
  plan.shots[0].end = 3;
  plan.shots.push({ ...plan.shots[0], id: 'second', start: 3, end: 6 });
  plan.events = [{ id: 'hit', at: 1, kind: 'note' }, { id: 'rest', at: 4, kind: 'release' }];
  plan.story_beats = [{ event: 'rest', visible: 'Key rises.', min_hold: 0.5 }];
  plan.text = [text()];
  plan.sound_cues = [{ id: 'lift', event: 'rest', duration: 0.7, asset_anchor: 0.25 }];
  const expected = compilePlan(plan).samples
    .map(sample => ({ ...sample, reasons: sample.reasons.filter(reason => !reason.startsWith('event:rest:')) }))
    .filter(sample => sample.reasons.length);
  assert.deepEqual(compilePlan({ ...plan, inspection_events: ['hit'] }).samples, expected);
});

const card = {
  id: 'departures', bounds: { x: 10, y: 20, width: 60, height: 40 },
  lineHeight: 20, exit: 3, fade: 0.25, min_hold: 1,
  phrases: [
    { text: '西行', at: 1, settle: 0.75 },
    { text: '列车', at: 1.1, settle: 0.2 },
    { text: '即将出发', at: 1.25, settle: 0.25, accent: true },
  ],
};
const measure = row => row.reduce((w, p) => w + p.text.length * (p.accent ? 15 : 10), 0);

test('wrap whole phrases and reserve the shortest common clear interval', () => {
  const { rows, cue } = captionCue(card, measure);
  assert.equal(cue.text, '西行列车\n即将出发');
  assert.deepEqual(rows[1], [card.phrases[2]]);
  assert.deepEqual([cue.enter, cue.readable_from, cue.readable_until, cue.exit], [1, 1.75, 2.75, 3]);
});
test('reject overflow, missing measurements and truncated holds', () => {
  assert.throws(() => captionCue(card, () => 61), /width/);
  assert.throws(() => captionCue({ ...card, lineHeight: 21 }, measure), /rows/);
  assert.throws(() => captionCue(card, () => NaN), /measurement/);
  assert.throws(() => captionCue({ ...card, exit: 2.99 }, measure), /hold/);
});

test('include complete caption holds in the production inspection frames', () => {
  const plan = basic();
  const { cue } = captionCue(card, measure);
  plan.text.push(cue);
  const { samples } = compilePlan(plan);
  assert.deepEqual(samples.filter(sample => sample.reasons.some(r => r.startsWith('text:departures:')))
    .map(s => s.frame), [53, 68, 82]);
  assert.throws(() => captionCue({ ...card, id: '' }, measure), /ID/);
  assert.throws(() => captionCue({ ...card, phrases: [] }, measure), /timed phrases/);
});
