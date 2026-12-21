import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('./motion.mjs', import.meta.url));
const run = (...args) => JSON.parse(execFileSync(process.execPath, [cli, ...args, '--json'], { encoding: 'utf8' }));

test('explicit promo names resolve to one local tutorial in either language', () => {
  const row = run('show', 'ssmcp-promo');
  for (const name of ['ssmcp风格宣传片', 'SSMCP 风格宣传片', 'SSMCP-style promo', 'ssmcp']) {
    assert.deepEqual(run('find', name), [row]);
  }
  assert.equal(row.kind, 'treatment');
  assert.match(readFileSync(row.path, 'utf8'), /^# ssmcp风格宣传片/u);
  assert.equal(row.scripts.length, 1);
  assert.ok(readFileSync(new URL('./ssmcp_promo.py', import.meta.url), 'utf8').includes('from video_shell import Session'));
  assert.ok(!run('find', 'other unrelated ssmcp query').some(entry => entry.id === row.id));
});
