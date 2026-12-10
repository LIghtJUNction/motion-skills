#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SCOPE = 'Checks only the supplied, decoded audience-facing text. A pass does not establish meaningful copy, originality, usability, complete collection, or absence of text in the render.';
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const normalize = value => value.normalize('NFKC').replace(/[\p{Cf}\s]/gu, '');
const nonblank = value => typeof value === 'string' && normalize(value).length > 0;
const entryKeys = new Set(['surface', 'text', 'at', 'source', 'purpose']);
const rootKeys = new Set(['schema_version', 'entries', 'text_absent_reason']);
const purposes = new Set(['promotional', 'dialogue', 'factual', 'quotation', 'interface']);

function hasCausativeCandidate(text) {
  const normalized = normalize(text);
  for (let i = 0; i < normalized.length; i += 1) {
    if (normalized[i] !== '\u8ba9') continue;
    if (normalized.slice(i, i + 3) === '让一让') { i += 2; continue; }
    if (normalized[i + 1] === '开' && !/[\p{L}\p{N}]/u.test(normalized[i + 2] || '')) continue;
    // Fixed lexical exceptions, not a caller-controlled allowlist.
    if (normalized[i - 1] === '转' || normalized[i - 1] === '谦') continue;
    // Do not mistake the noun/verb 让步 for a causative sentence. The longer
    // words 步伐 / 步骤 / 步调 belong to a different construction.
    if (normalized[i + 1] === '步' && !/[伐骤调幅距速]/u.test(normalized[i + 2] || '')) continue;
    return true;
  }
  return false;
}

export function checkCopy(inventory) {
  const errors = [], violations = [], review_candidates = [];
  let entriesChecked = 0;
  const report = () => ({
    check: 'copy-regression',
    status: errors.length ? 'invalid' : violations.length ? 'failed' : 'passed',
    entries_checked: entriesChecked,
    errors, violations, review_candidates, scope: SCOPE,
  });
  if (!object(inventory)) {
    errors.push('Inventory must be a JSON object.');
    return report();
  }
  for (const key of Object.keys(inventory)) {
    if (!rootKeys.has(key)) errors.push(`Unsupported inventory field: ${key}. No skip or allow fields are accepted.`);
  }
  if (inventory.schema_version !== 1) errors.push('schema_version must be 1.');
  if (!Array.isArray(inventory.entries)) {
    errors.push('entries must be an explicit array.');
    return report();
  }
  if (inventory.entries.length === 0) {
    if (!nonblank(inventory.text_absent_reason)) errors.push('An empty entries array requires a nonblank text_absent_reason. Verify the actual absence of audience-facing text separately.');
  } else if (Object.hasOwn(inventory, 'text_absent_reason')) {
    errors.push('text_absent_reason is only valid when entries is empty.');
  }
  for (const [index, entry] of inventory.entries.entries()) {
    if (!object(entry)) {
      errors.push(`entries[${index}] must be an object.`);
      continue;
    }
    for (const key of Object.keys(entry)) {
      if (!entryKeys.has(key)) errors.push(`entries[${index}] has unsupported field ${key}. No skip or allow fields are accepted.`);
    }
    if (!nonblank(entry.surface)) errors.push(`entries[${index}].surface must name the audience-facing surface.`);
    if (!nonblank(entry.text)) errors.push(`entries[${index}].text must contain decoded text; omit absent text instead of adding a blank entry.`);
    if (Object.hasOwn(entry, 'purpose') && !purposes.has(entry.purpose)) {
      errors.push(`entries[${index}].purpose must be promotional, dialogue, factual, quotation or interface.`);
    }
    if (Object.hasOwn(entry, 'at') && (!Number.isFinite(entry.at) || entry.at < 0)) errors.push(`entries[${index}].at must be a finite, nonnegative time in seconds.`);
    if (Object.hasOwn(entry, 'source') && !nonblank(entry.source)) errors.push(`entries[${index}].source must be a nonblank string when supplied.`);
    if (!nonblank(entry.text)) continue;
    entriesChecked += 1;
    if (hasCausativeCandidate(entry.text)) {
      const requiresRewrite = entry.purpose === undefined || entry.purpose === 'promotional';
      const findings = requiresRewrite ? violations : review_candidates;
      findings.push({
        surface: entry.surface ?? null,
        ...(Object.hasOwn(entry, 'at') ? { at: entry.at } : {}),
        ...(Object.hasOwn(entry, 'source') ? { source: entry.source } : {}),
        ...(Object.hasOwn(entry, 'purpose') ? { purpose: entry.purpose } : {}),
        text: entry.text,
        reason: requiresRewrite
          ? 'Contains a Chinese causative-copy candidate. Rewrite the promotional promise; punctuation, line breaks and invisible characters do not exempt it. Review the meaning as well as this match.'
          : 'Check the line in context and confirm its stated purpose. Revise a promotional promise if the line functions as one.',
      });
    }
  }
  return report();
}

export function main(args = process.argv.slice(2)) {
  let result;
  try {
    if (args.length !== 1 || !args[0].trim()) throw new Error('Usage: node check-copy.mjs inventory.json');
    const raw = readFileSync(args[0], 'utf8');
    if (!raw.trim()) throw new Error('Inventory file is empty.');
    let inventory;
    try { inventory = JSON.parse(raw); }
    catch { throw new Error('Inventory file is not valid JSON.'); }
    result = checkCopy(inventory);
  } catch (error) {
    result = { check: 'copy-regression', status: 'invalid', entries_checked: 0, errors: [error.message], violations: [], review_candidates: [], scope: SCOPE };
  }
  console.log(JSON.stringify(result, null, 2));
  return result.status === 'passed' ? 0 : result.status === 'failed' ? 1 : 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
