import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSongbook, compileSong, hookMatches } from './songbook.mjs';

const fixture = {
  title: 'Study', duration: 4, hook: 0,
  lines: [[0, '一二三'], [2, '四五六七']],
  syllables: [...'一二三_四五六七'].map((s, i) =>
    [i / 2, (i + 1) / 2, 60 + i, s === '_' ? '' : s]),
};

test('rapid high syllables use a sustained guide and preserve the lyric clock', () => {
  const syllables = fixture.syllables.map(([a, b, pitch, word]) => [a / 4, b / 4, pitch + 12, word]);
  const { score } = compileSong({ ...fixture, lines: [[0, '一二三'], [.5, '四五六七']], syllables });
  assert.deepEqual(score.cues.map(c => [c.at, c.at + c.duration, c.notes[0]]),
    syllables.map(row => row.slice(0, 3)));
  assert.ok(score.cues.every(c => c.voice === 'bowed' && c.attack > .04 && c.release > .04));
});

test('one sung syllable can span notes and LRC rolls over the minute', () => {
  const song = compileSong(fixture);
  assert.equal(song.score.cues[3].syllable, '');
  assert.deepEqual(song.range, [60, 67]);
  assert.equal(song.phrases[0].ending, '三');
  const late = compileSong({ ...fixture, duration: 61,
    lines: [[59.999, '好']], syllables: [[59.999, 60.5, 63, '好']] });
  assert.equal(late.lrc, '[01:00.00]好\n');
});

test('reject overlapping notes, missed words, misplaced lines and invalid hook', () => {
  for (const change of [
    { syllables: [[0, 2, 60, '一'], [1, 3, 62, '二']] },
    { lines: [[0, '一']] }, { hook: 4 },
    { lines: [[0, '一二三四'], [2, '五六七']] },
    { syllables: [[0, 1, 60, '']] },
  ]) assert.throws(() => compileSong({ ...fixture, ...change }));
});

test('same hook survives transposition and tempo scaling, changed notes break it', () => {
  const shifted = { ...fixture, syllables: fixture.syllables.map(([a, b, p, s]) => [2*a, 2*b, p-5, s]) };
  assert.deepEqual(hookMatches([fixture, shifted]), [[[1, 0], [2, 0]]]);
  shifted.syllables[3][2]++;
  assert.deepEqual(hookMatches([fixture, shifted]), []);
});

test('embed private content as data and preserve existing output', t => {
  const dir = mkdtempSync(join(tmpdir(), 'songs '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'book.json'), out = join(dir, 'out');
  writeFileSync(join(dir, 'demo.mp3'), 'ID3-header-only');
  const title = '</script><bad>';
  writeFileSync(file, JSON.stringify({ title, tracks: [{ ...fixture, audio: 'demo.mp3' }] }));
  buildSongbook(file, out);
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  assert.ok(!html.includes(title) && html.includes('data:audio/mpeg;base64,'));
  assert.throws(() => buildSongbook(file, out), /EEXIST/);
});
