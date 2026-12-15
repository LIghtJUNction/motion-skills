import test from 'node:test';
import { readFileSync } from 'node:fs';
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
  for (const voice of ['sine', 'triangle', 'pluck', 'bowed', 'kick']) {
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

test('brush and thud are seeded, unpitched and have different envelopes', () => {
  for (const sampleRate of [8000, 48000, 96000]) {
    for (const voice of ['brush', 'thud']) {
      const fx = { ...cue, voice, notes: undefined, stem: 'sfx', attack: .003, release: .02 };
      const input = score({ sampleRate, cues: [fx] });
      const a = renderScore(input);
      assert.deepEqual(a.mix, renderScore(input).mix);
      assert.notDeepEqual(a.mix, renderScore({ ...input, seed: 92 }).mix);
      assert.equal(a.report.stems.music.samplePeakDb, null);
      const samples = a.stems.sfx[0];
      assert.ok(samples.every(Number.isFinite));
      const energy = t => samples.subarray(Math.round(t * sampleRate), Math.round((t + .06) * sampleRate))
        .reduce((sum, x) => sum + x * x, 0);
      assert.ok(energy(.11) > 0);
      const ratio = energy(.4) / energy(.11);
      assert.ok(voice === 'thud' ? ratio < .001 : ratio > .05);
      assert.throws(() => compileScore(score({ cues: [{ ...cue, voice }] })), /takes no notes/);
    }
  }
});

test('reject bell cues and stop repeated dings across stems before writing audio', () => {
  for (const stem of ['music', 'sfx']) {
    assert.throws(() => compileScore(score({ cues: [{ ...cue, stem, voice: 'bell' }] })), /note: bell is disabled/);
  }
  const cues = [
    { ...cue, id: 'third', at: undefined, beat: 1, duration: .15, notes: [81] },
    { ...cue, id: 'first', voice: 'triangle' },
    { ...cue, id: 'layer', at: .105, voice: 'pluck' },
    { ...cue, id: 'middle', stem: 'sfx', at: undefined, event: 'mark', offset: -.1, voice: 'pluck' },
    { ...cue, id: 'next', at: 1.75, voice: 'pluck' },
  ];
  const input = score({ duration: 3, tempoBpm: 120, cues, events: [{ id: 'mark', at: .4 }] });
  assert.throws(() => renderScore(input), /Repeated dings.*0\.100s.*first, layer.*0\.300s.*middle.*0\.500s.*third/);
  assert.deepEqual(renderScore({ ...input, cues: cues.slice(1) }).report.repeatedAccents, []);
  for (const patch of [{ voice: 'triangle', attack: .1 }, { voice: 'pluck', notes: [41] }, { voice: 'bowed' }]) {
    const result = renderScore({ ...input, cues: cues.map(c => ({ ...c, ...patch })) });
    assert.deepEqual(result.report.cues.map(c => c.id), cues.map(c => c.id));
    assert.deepEqual(result.report.repeatedAccents, []);
  }
});

test('a bowed guide holds its energy instead of ringing down after the attack', () => {
  const { mix } = renderScore(score({ cues: [{ ...cue, voice: 'bowed' }] }));
  const energy = start => mix[0].slice(start, start + 480).reduce((v, x) => v + x * x, 0);
  assert.ok(energy(3200) > .8 * energy(1500));
});

test('starter score ends the slide with one unpitched contact and lets the music decay', () => {
  const input = JSON.parse(readFileSync(new URL('../assets/score.example.json', import.meta.url), 'utf8'));
  const { score, report } = renderScore(input);
  assert.deepEqual(score.cues.filter(c => c.stem === 'sfx').map(c => c.voice), ['brush', 'thud']);
  assert.equal(score.cues.find(c => c.voice === 'thud').at, input.events[0].at);
  assert.deepEqual(report.repeatedAccents, []);
  assert.ok(report.stems.sfx.lastNonSilentSample < report.stems.music.lastNonSilentSample);
});
