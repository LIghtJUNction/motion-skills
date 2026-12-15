import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lyricCues } from './lyric-cues.mjs';

const example = JSON.parse(readFileSync(new URL('../assets/missing-beat.json', import.meta.url), 'utf8'));

test('the missing reply stays empty, including the pause before the coda', () => {
  const { lrc, ass } = lyricCues(example);
  const rows = ass.split('\n').filter(x => x.startsWith('Dialogue:'));
  assert.equal(rows.length, 18);
  assert.equal((ass.match(/\\kf/g) ?? []).length, 121);
  assert.match(rows[15], /0:00:53.98,0:00:58.90/);
  assert.match(rows[16], /0:01:03.84,0:01:08.09/);
  assert.ok(lrc.endsWith('[01:12.65]是我唱快了\n'));
  assert.ok(rows[14].includes('手，'));
});

test('one syllable across tied notes and a pickup after the line begins', () => {
  const data = { title: 'pickup', duration: 2, hook: 0, lines: [[0, '等，你']],
    syllables: [[.1, .4, 60, '等'], [.4, .6, 62, ''], [.6, 1.1, 63, '你']] };
  assert.ok(lyricCues(data).ass.includes('{\\k10}{\\kf50}等，{\\kf50}你'));
  assert.throws(() => lyricCues({...data, lines: [[0, '{等}你']]}), /ASS control/);
});

test('paper flower leaves a longer gap before the returning answer without reattacking vowels', () => {
  const flower = JSON.parse(readFileSync(new URL('../assets/paper-flower.json', import.meta.url), 'utf8'));
  const { lrc, ass } = lyricCues(flower);
  const rows = ass.split('\n').filter(line => line.startsWith('Dialogue:'));
  assert.equal(rows.length, 4);
  assert.match(rows[2], /0:00:05\.50,0:00:06\.86/);
  assert.match(rows[3], /0:00:08\.00,0:00:09\.40/);
  assert.equal((ass.match(/\\kf/g) ?? []).length, 12);
  assert.ok(rows[3].endsWith('{\\kf90}开！'));
  assert.ok(lrc.endsWith('[00:08.00]花就开！\n'));
});
