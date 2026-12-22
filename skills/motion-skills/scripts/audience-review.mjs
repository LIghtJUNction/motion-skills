// Private review notes and human ballots are separate inputs. Neither approves an export.
import { readFileSync } from 'node:fs';
import { study } from './audience-study.mjs';

const goals = ['like', 'save', 'replay'];
const versions = ['baseline', 'change'];
const choices = [...versions, 'tie', 'neither'];
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const check = (ok, message) => { if (!ok) throw new Error(message); };
const filled = s => typeof s === 'string' && s.trim().length > 0;
const labels = (row, keys) => {
  for (const k of keys) check(filled(row?.[k]) && row[k] === row[k].trim(), 'Missing or untrimmed ' + k);
};

export function blank() {
  return {
    cut: '', context: '', goal: '', seconds: null, picture: 'unseen', sound: 'unheard',
    sampleTimes: [], audioMeasuredRange: null, sync: 'unverified',
    expectation: '', beats: ['stay', 'risk', 'payoff'].map(role => ({ role, at: null, observed: '' })),
    hypotheses: { like: '', save: '', replay: '' },
    keep: '', change: '', measure: '', revertIf: '', rework: false
  };
}

export function card(row) {
  labels(row, ['cut', 'context', 'expectation', 'keep', 'change', 'measure', 'revertIf']);
  labels(row.hypotheses, goals);
  check(goals.includes(row.goal), 'Choose like, save or replay');
  check(Number.isFinite(row.seconds) && row.seconds > 0, 'Invalid runtime');
  check(['sample', 'full'].includes(row.picture), 'Inspect the image first');
  check(['unheard', 'measured', 'sample', 'full', 'silent'].includes(row.sound), 'Unknown sound scope');
  check(typeof row.rework === 'boolean', 'Declare rework');
  check(Array.isArray(row.beats) && row.beats.length === 3, 'Need stay, risk and payoff beats');
  for (const role of ['stay', 'risk', 'payoff']) {
    const beat = row.beats.find(b => b?.role === role);
    labels(beat, ['observed']);
    check(Number.isFinite(beat.at) && beat.at >= 0 && beat.at < row.seconds, 'Invalid time for ' + role);
  }
  const coverage = { picture: row.picture, sound: row.sound };
  if (row.sampleTimes !== undefined) {
    const times = row.sampleTimes;
    check(Array.isArray(times), 'Expected sample times');
    check(times.every((t, i) => Number.isFinite(t) && t >= 0 && t < row.seconds &&
      (i === 0 || t > times[i - 1])), 'Sample times must increase within runtime');
    if (times.length) {
      const bounds = [0, ...times, row.seconds];
      coverage.sampleTimes = [...times];
      coverage.largestUnobservedGap = Math.max(...bounds.slice(1).map((t, i) => t - bounds[i]));
    }
  }
  if (row.audioMeasuredRange != null) {
    const span = row.audioMeasuredRange;
    check(row.sound === 'measured' && Array.isArray(span) && span.length === 2 &&
      span.every(Number.isFinite) && span[0] >= 0 && span[0] < span[1] && span[1] <= row.seconds,
      'Invalid measured audio interval');
    coverage.audioMeasuredRange = [...span];
  }
  const sync = row.sync ?? 'unverified';
  check(['unverified', 'checked'].includes(sync), 'Unknown sync scope');
  check(sync !== 'checked' || (row.picture === 'full' && row.sound === 'full'),
    'Sync check requires full playback and listening');
  if (row.picture === 'full' && row.sound === 'full') coverage.sync = sync;
  const pending = [];
  if (row.picture !== 'full') pending.push('playback');
  if (!['full', 'silent'].includes(row.sound)) pending.push('listening');
  if (row.picture === 'full' && row.sound === 'full' && sync !== 'checked') pending.push('sync');
  return {
    scope: 'editor-hypothesis', status: row.rework ? 'rework' : pending.length ? 'pending' : 'reviewed',
    pending, coverage,
    cut: row.cut, context: row.context, goal: row.goal, expectation: row.expectation,
    timeline: [...row.beats].sort((a, b) => a.at - b.at),
    hypotheses: Object.fromEntries(goals.map(k => [k, row.hypotheses[k]])),
    test: { keep: row.keep, change: row.change, measure: row.measure, revertIf: row.revertIf }
  };
}

function tally(rows, field) {
  return Object.fromEntries((field === 'pick' ? choices : versions).map(v =>
    [v, rows.filter(r => r[field] === v).length]));
}

// Vote on a direction within each project. A majority of all ballots is required,
// including ties and rejections in the denominator. Each film then has one vote.
function majority(values) {
  for (const version of versions) {
    if (values.filter(x => x === version).length > values.length / 2) return version;
  }
  return 'undecided';
}

function estimate(rows) {
  const projects = new Map();
  for (const r of rows) {
    if (!projects.has(r.project)) projects.set(r.project, []);
    projects.get(r.project).push(r.pick);
  }
  const films = [...projects.values()].map(majority);
  const forecast = train => train.length < 2 ? 'undecided' : majority(train);
  const heldOut = { hits: 0, baselineHits: 0, predicted: 0, eligible: 0 };
  for (let i = 0; i < films.length; i++) {
    if (films[i] === 'undecided') continue;
    heldOut.eligible++;
    const guess = forecast(films.filter((_, j) => j !== i));
    if (guess === 'undecided') continue;
    heldOut.predicted++;
    if (guess === films[i]) heldOut.hits++;
    if (films[i] === 'baseline') heldOut.baselineHits++;
  }
  const { context, feature, goal } = rows[0];
  const first = tally(rows, 'first');
  const order = versions.map(v => majority(rows.filter(r => r.first === v).map(r => r.pick)));
  const direction = forecast(films);
  const orderWarning = !first.baseline || !first.change || order.includes('undecided') ||
    order[0] !== order[1] || (direction !== 'undecided' && order[0] !== direction);
  return {
    context, feature, goal, votes: tally(rows, 'pick'), first, orderWarning,
    viewers: new Set(rows.map(r => r.viewer)).size, projects: films.length,
    undecided: films.filter(v => v === 'undecided').length, heldOut,
    nextTest: !orderWarning && heldOut.predicted >= 3 && heldOut.hits > heldOut.baselineHits &&
      heldOut.hits > heldOut.predicted / 2 ? direction : 'undecided'
  };
}

export function fit(rows) {
  check(Array.isArray(rows) && rows.length, 'No ballots');
  const groups = new Map(), seen = new Set(), orders = new Map();
  for (const r of rows) {
    labels(r, ['project', 'context', 'feature', 'viewer']);
    check(r.source === 'human' && goals.includes(r.goal) && versions.includes(r.first) &&
      choices.includes(r.pick), 'Expected a human blind ballot');
    const pair = JSON.stringify([r.project, r.feature, r.viewer]);
    const id = JSON.stringify([pair, r.goal]);
    check(!seen.has(id), 'Duplicate ballot');
    seen.add(id);
    const setup = JSON.stringify([r.first, r.context]);
    check(!orders.has(pair) || orders.get(pair) === setup, 'Inconsistent order or context');
    orders.set(pair, setup);
    const group = JSON.stringify([r.context, r.feature, r.goal]);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(r);
  }
  return [...groups.values()].map(estimate);
}

// Predictions must be recorded before unmasking the counters. Never turn counts into ballots.
export function pairs(rows) {
  check(Array.isArray(rows) && rows.length, 'No comparisons');
  const seen = new Set();
  const results = rows.map(r => {
    labels(r, ['id', 'reason']);
    check(!seen.has(r.id), 'Duplicate comparison');
    seen.add(r.id);
    check(['a', 'b', 'skip'].includes(r.pick), 'Choose a, b or skip');
    for (const item of [r.a, r.b]) {
      for (const k of ['likes', 'saves']) {
        check(item?.[k] === null || (Number.isSafeInteger(item?.[k]) && item[k] >= 0),
          'Expected a nonnegative count or null');
      }
    }
    const {a, b} = r;
    const winner = (x,y) => x == null || y == null ? 'unknown' : x === y ? 'tie' : x > y ? 'a' : 'b';
    const ratio = a.likes && b.likes && a.saves !== null && b.saves !== null
      ? winner(BigInt(a.saves) * BigInt(b.likes), BigInt(b.saves) * BigInt(a.likes)) : 'unknown';
    const likes = winner(a.likes,b.likes);
    const saves = winner(a.saves,b.saves);
    return {id:r.id, pick:r.pick, ratio, likes, saves};
  });
  const decisive = v => v === 'a' || v === 'b';
  const called = results.filter(r => decisive(r.pick) && decisive(r.ratio));
  const matched = called.filter(r => decisive(r.likes));
  return {
    scope:'public-counts', total:rows.length, skipped:results.filter(r => r.pick === 'skip').length,
    scored:called.length, ratioHits:called.filter(r => r.pick === r.ratio).length,
    sameSideHasMoreSaves:called.filter(r => r.pick === r.saves).length,
    versusMoreLikes:{ scored:matched.length, hits:matched.filter(r => r.pick === r.ratio).length,
      baselineHits:matched.filter(r => r.likes === r.ratio).length },
    results
  };
}

export function review([action, ...files]) {
  if (action === 'study' && (files.length === 1 || files.length === 2)) {
    const floor = files.length === 2 ? Number(files[1]) : 1000;
    return study(read(files[0] === '-' ? 0 : files[0]), floor);
  }
  if (action === 'new' && !files.length) return blank();
  if (action === 'pairs' && files.length === 1) return pairs(read(files[0]));
  if (action === 'card' && files.length === 1) return card(read(files[0]));
  if (action === 'fit' && files.length) return fit(files.flatMap(file => {
    const data = read(file);
    check(Array.isArray(data), 'Use ballot arrays');
    return data;
  }));
  throw new Error('review new | review study WORKS.json [MIN_LIKES] | review card NOTES.json | review pairs PAIRS.json | review fit BALLOT.json [BALLOT.json ...]');
}
