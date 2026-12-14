// Compare production originals offline. Only opaque file and source-page keys leave the project.
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, realpathSync, statSync, mkdirSync, appendFileSync } from 'node:fs';
import { dirname, join, resolve, relative, isAbsolute, sep } from 'node:path';
import { homedir } from 'node:os';

function historyFile() {
  const state = process.env.XDG_STATE_HOME;
  return join(state && isAbsolute(state) ? state : join(homedir(), '.local/state'), 'motion-skills', 'footage.keys');
}

export function usedFootage() {
  let data;
  try { data = readFileSync(historyFile(), 'utf8'); }
  catch (error) {
    if (error.code === 'ENOENT') return new Set();
    throw error;
  }
  const keys = data.trim().split('\n').filter(Boolean);
  if (keys.some(key => !/^(page|file):[0-9a-f]{64}$/.test(key))) throw new Error('Invalid footage history.');
  return new Set(keys);
}

export function pageKey(page) {
  return 'page:' + createHash('sha256').update(page.trim().split('#')[0]).digest('hex');
}

async function fileKey(root, name) {
  if (typeof name !== 'string' || !name.trim() || isAbsolute(name)) throw new Error('Expected a relative asset path.');
  const path = realpathSync(resolve(root, name));
  const rel = relative(root, path);
  if (isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep) || !statSync(path).isFile()) {
    throw new Error('Expected a file inside the project.');
  }
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return 'file:' + hash.digest('hex');
}

// Use the start of the known period. A partial date cannot prove a later cutoff.
export function captureDate(value) {
  if (typeof value !== 'string' || !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(value)) return null;
  const [year, month = '01', day = '01'] = value.split('-');
  const iso = [year, month, day].join('-');
  const time = Date.parse(iso);
  return time <= Date.now() && new Date(time).toISOString().startsWith(iso) ? iso : null;
}

function locale(tag) {
  if (typeof tag !== 'string' || !tag) throw new Error('Supply a language tag for the audience and each origin.');
  return new Intl.Locale(tag);
}

function fit(target, origin) {
  if (target.region && target.region === origin.region) return 2;
  if (target.language && target.language === origin.language) return 1;
  return 0;
}

export async function reviewFootage(action, manifest) {
  if (!['check', 'record'].includes(action) || !manifest) throw new Error('Usage: motion.mjs footage check|record FILE.json');
  const path = realpathSync(manifest);
  const { audience, setting, since, assets } = JSON.parse(readFileSync(path, 'utf8'));
  const target = locale(setting ?? audience);
  const cutoff = captureDate(since);
  if (!cutoff || !Array.isArray(assets) || !assets.length) throw new Error('Supply a valid since date and a nonempty assets list.');
  const used = usedFootage();
  const selected = new Set();
  const candidates = [], blocked = [];
  for (const [index, clip] of assets.entries()) {
    const keys = [await fileKey(dirname(path), clip.path)];
    if (clip.page !== undefined) {
      if (typeof clip.page !== 'string' || !/^https?:\/\//i.test(clip.page)) throw new Error('Supply the canonical source page.');
      keys.push(pageKey(clip.page));
    }
    const reasons = [];
    if (keys.some(key => used.has(key))) reasons.push('used');
    if (clip.overused !== false) reasons.push(clip.overused === true ? 'overused' : 'review-required');
    const captured = captureDate(clip.captured);
    if (!captured) reasons.push('verify-capture-date');
    const archive = captured !== null && captured < cutoff;
    if (archive && !(typeof clip.archiveReason === 'string' && clip.archiveReason.trim())) reasons.push('archive-reason-required');
    if (keys.some(key => selected.has(key))) reasons.push('duplicate');
    if (reasons.length) {
      blocked.push({ index, reasons });
      continue;
    }
    for (const key of keys) selected.add(key);
    candidates.push({ index, archive, captured: clip.captured, fit: fit(target, locale(clip.origin)) });
  }
  // A required setting takes precedence over recency. Audience locale alone is a preference.
  candidates.sort((a, b) => (setting ? b.fit - a.fit : 0) || a.archive - b.archive ||
    b.fit - a.fit || b.captured.localeCompare(a.captured));
  if (action === 'record') {
    if (blocked.length) throw new Error('Nothing recorded. Resolve blocked assets with footage check first.');
    const file = historyFile();
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    appendFileSync(file, [...selected].join('\n') + '\n', { mode: 0o600 });
  }
  return { candidates, blocked, recorded: action === 'record' ? candidates.length : 0 };
}
