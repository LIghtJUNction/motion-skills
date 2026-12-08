import test from 'node:test';
import assert from 'node:assert/strict';
import { compileScore, renderScore, encodeWave, duckGainAt } from './render-score.mjs';

const cue = { id: 'note', stem: 'music', voice: 'sine', at: .1, duration: .5, notes: [69], gainDb: -18 };
const score = (patch = {}) => ({ duration: 1, sampleRate: 8000, cues: [{ ...cue }], ...patch });

test('semantic events and musical beats resolve without changing the plan', () => {
  const plan = { video: { duration: 1, audio: 'required' }, events: [{ id: 'contact', at: .3 }] };
  const input = score({ tempoBpm: 120, cues: [{ ...cue, at: undefined, event: 'contact', offset: -.05 }, { ...cue, id: 'beat', at: undefined, beat: .5 }] });
  const before = JSON.stringify(plan), compiled = compileScore(input, plan);
  assert.equal(compiled.cues[0].at, .25); assert.equal(compiled.cues[1].at, .25);
  assert.equal(JSON.stringify(plan), before);
  assert.throws(() => compileScore({ ...input, events: [] }, plan), /Omit score.events/);
  assert.throws(() => compileScore(input, { ...plan, video: { duration: 1, audio: 'forbidden' } }), /forbids/);
});

test('incorrect cues fail before rendering and explicit scores have no melody fallback', () => {
  for (const bad of [{ event: 'missing', at: undefined }, { event: 'x' }, { notes: [] }, { at: .8 }, { gainDb: NaN }, { pan: 2 }, { beat: 1, at: undefined }, { offset: .2 }]) {
    assert.throws(() => compileScore(score({ cues: [{ ...cue, ...bad }] })));
  }
  assert.throws(() => compileScore(score({ cues: [] })), /authored/);
  assert.throws(() => compileScore(score({ events: [{ id: 'x', at: .2 }, { id: 'x', at: .3 }] })), /Duplicate event/);
});

test('PCM is stereo, exact length, bounded and quiet at both ends', () => {
  const result = renderScore(score());
  const wav = encodeWave(result.mix, result.score.sampleRate);
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF'); assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt32LE(24), 8000); assert.equal(wav.length, 44 + 8000 * 4);
  assert.equal(result.mix[0][0], 0); assert.equal(result.mix[0].at(-1), 0);
  assert.ok(result.report.mix.samplePeakDb < -18);
  assert.equal(result.report.attenuationDb, 0); assert.equal(result.report.listeningReview, 'pending');
  assert.equal(result.report.stems.sfx.samplePeakDb, null);
});

test('noise is reproducible and changes with the authored seed', () => {
  const input = score({ cues: [{ ...cue, voice: 'noise', notes: [], stem: 'sfx' }] });
  const a = renderScore(input), b = renderScore(input), c = renderScore({ ...input, seed: 92 });
  assert.deepEqual(a.mix, b.mix); assert.notDeepEqual(a.mix, c.mix);
});

test('common attenuation preserves stem balance and caps their sum', () => {
  const input = score({ peakDb: -12, cues: [0, 1, 2, 3].map(i => ({ ...cue, id: `n${i}`, stem: i % 2 ? 'sfx' : 'music', gainDb: 0 })) });
  const result = renderScore(input);
  assert.ok(result.report.attenuationDb < 0); assert.ok(result.report.mix.samplePeakDb <= -12 + 1e-5);
  for (let i = 0; i < result.mix[0].length; i++) {
    assert.ok(Math.abs(result.mix[0][i] - result.stems.music[0][i] - result.stems.sfx[0][i]) < 1e-7);
  }
});

test('voice windows duck music only and overlapping windows do not stack', () => {
  const windows = [{ start: .3, end: .6, duckDb: -12, attack: .1, release: .1 }];
  assert.equal(duckGainAt(.1, windows), 1);
  assert.ok(Math.abs(duckGainAt(.4, windows) - 10 ** (-12 / 20)) < 1e-12);
  assert.equal(duckGainAt(.4, [...windows, ...windows]), duckGainAt(.4, windows));
  const input = score({ cues: [{ ...cue }, { ...cue, id: 'fx', stem: 'sfx' }] });
  const dry = renderScore(input), ducked = renderScore({ ...input, voiceWindows: windows });
  assert.deepEqual(dry.stems.sfx, ducked.stems.sfx);
  assert.ok(Math.abs(ducked.stems.music[0][3300]) < Math.abs(dry.stems.music[0][3300]));
});

test('all pitched voices produce finite nonzero audio below Nyquist', () => {
  for (const voice of ['sine', 'triangle', 'pluck', 'bell', 'kick']) {
    const output = renderScore(score({ cues: [{ ...cue, voice, notes: [60, 67] }] }));
    assert.ok(output.mix[0].every(Number.isFinite)); assert.notEqual(output.report.mix.samplePeakDb, null);
  }
  assert.throws(() => compileScore(score({ cues: [{ ...cue, notes: [127] }] })), /Nyquist/);
});

test('reported silence and peaks describe actual quantized PCM', () => {
  const result = renderScore(score({ cues: [{ ...cue, gainDb: -96 }] }));
  const wav = encodeWave(result.mix, 8000);
  assert.ok(wav.subarray(44).every(value => value === 0));
  assert.equal(result.report.mix.samplePeakDb, null);
  assert.equal(result.report.mix.rmsDb, null);
  assert.equal(result.report.mix.firstNonSilentSample, null);
});

test('music ducking leaves loud effects unchanged even under peak attenuation', () => {
  const input = score({ peakDb: -12, cues: [{ ...cue, gainDb: 0 }, { ...cue, gainDb: 0, id: 'fx', stem: 'sfx' }] });
  const dry = renderScore(input), ducked = renderScore({ ...input, voiceWindows: [{ start: 0, end: 1, duckDb: -12, attack: 0, release: 0 }] });
  assert.ok(dry.report.attenuationDb < 0);
  assert.equal(dry.report.attenuationDb, ducked.report.attenuationDb);
  assert.deepEqual(dry.stems.sfx, ducked.stems.sfx);
});
