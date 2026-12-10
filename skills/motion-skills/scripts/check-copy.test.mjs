import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkCopy } from './check-copy.mjs';

const inventory = texts => ({ schema_version: 1, entries: texts.map((text, i) => ({ surface: 'screen', text, at: i })) });

test('rejects the actual FOLD headlines without requiring a comma', () => {
  const result = checkCopy(inventory(['让想法舒展。', '让工作自然展开。']));
  assert.equal(result.status, 'failed');
  assert.equal(result.violations.length, 2);
  assert.deepEqual(result.violations.map(x => x.at), [0, 1]);
  assert.equal(result.violations[0].text, '让想法舒展。');
});

test('rejects punctuation, line breaks, zero-width and directional-format variations', () => {
  const result = checkCopy(inventory(['让每个动作，都有位置', '让\n想法\n舒展', '\u200b让\u200c想法\u2060舒展', '\u202e让想法舒展\u202c']));
  assert.equal(result.violations.length, 4);
});

test('checks decoded, joined rendered text, including a noninitial causative phrase', () => {
  // The collection step decoded &#35753; and joined the visible DOM nodes.
  const decodedNodes = ['让', '想法', '舒展。'].join('');
  const result = checkCopy(inventory([decodedNodes, '新工具让工作更轻松']));
  assert.equal(result.violations.length, 2);
});

test('accepts concrete labels and fixed ordinary lexical compounds', () => {
  const result = checkCopy(inventory(['打开文件', '已保存 3 个文件', '转让所有权', '谦让', '双方已作出让步。']));
  assert.equal(result.status, 'passed');
  assert.equal(result.entries_checked, 5);
  assert.match(result.scope, /does not establish.*originality/);
});

test('a lexical exception does not suppress another causative phrase', () => {
  const result = checkCopy(inventory(['转让后让你轻松工作', '让步伐更稳健', '让步骤更简单']));
  assert.equal(result.violations.length, 3);
});

test('preserves ordinary dialogue while flagging promotional promises by purpose', () => {
  assert.equal(checkCopy(inventory(['请让一让', '让开！'])).status, 'passed');
  const data = inventory(['不妨让画面停在这里', '让开心成为每天的习惯']);
  data.entries[0].purpose = 'dialogue';
  data.entries[1].purpose = 'promotional';
  const result = checkCopy(data);
  assert.equal(result.status, 'failed');
  assert.equal(result.violations[0].text, data.entries[1].text);
  assert.equal(result.review_candidates[0].text, data.entries[0].text);
  data.entries.pop();
  assert.equal(checkCopy(data).status, 'passed');
  data.entries[0].purpose = 'skip';
  assert.equal(checkCopy(data).status, 'invalid');
});

test('rejects caller-controlled skip and allow fields', () => {
  const data = inventory(['让想法舒展']);
  data.allow = true;
  data.entries[0].skip = true;
  const result = checkCopy(data);
  assert.equal(result.status, 'invalid');
  assert.equal(result.violations.length, 1);
  assert.equal(result.errors.filter(x => /unsupported/i.test(x)).length, 2);
});

test('requires explicit, nonblank fields and valid time/source metadata', () => {
  assert.equal(checkCopy({}).status, 'invalid');
  const result = checkCopy({ schema_version: 1, entries: [{ surface: '\u200b', text: ' \n\u200b', at: -1, source: '' }, null] });
  assert.equal(result.status, 'invalid');
  assert.equal(result.errors.length, 5);
});

test('an absent-text declaration only applies to an explicitly empty inventory', () => {
  assert.equal(checkCopy({ schema_version: 1, entries: [] }).status, 'invalid');
  assert.equal(checkCopy({ schema_version: 1, entries: [], text_absent_reason: 'No displayed, spoken or captioned text in the inspected clip.' }).status, 'passed');
  assert.equal(checkCopy({ ...inventory(['打开']), text_absent_reason: 'none' }).status, 'invalid');
});

test('CLI fails for missing, empty and malformed input, and exits nonzero for rejected copy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-copy-check-'));
  const script = fileURLToPath(new URL('./check-copy.mjs', import.meta.url));
  try {
    const cases = [
      { name: 'empty.json', text: '', code: 2, diagnostic: /empty/ },
      { name: 'malformed.json', text: '{', code: 2, diagnostic: /valid JSON/ },
      { name: 'rejected.json', text: JSON.stringify(inventory(['让工作自然展开'])), code: 1 },
      { name: 'valid.json', text: JSON.stringify(inventory(['系统设置'])), code: 0 },
    ];
    for (const item of cases) {
      const path = join(dir, item.name);
      writeFileSync(path, item.text);
      const run = spawnSync(process.execPath, [script, path], { encoding: 'utf8' });
      assert.equal(run.status, item.code, item.name);
      const parsed = JSON.parse(run.stdout);
      if (item.diagnostic) assert.match(parsed.errors.join(' '), item.diagnostic);
    }
    const missing = spawnSync(process.execPath, [script, join(dir, 'absent.json')], { encoding: 'utf8' });
    assert.equal(missing.status, 2);
    assert.match(JSON.parse(missing.stdout).errors[0], /ENOENT/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
