// Local companion to the audience card. Nothing from the cut is uploaded.
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const ensure = (ok, why) => { if (!ok) throw new Error(why); };
const compact = value => typeof value === 'string' ? value.normalize('NFKC').replace(/[\p{P}\p{Z}\p{Cf}\s]/gu, '') : '';
const present = value => !!compact(value);
const validTime = (time, duration) => Number.isFinite(time) && time >= 0 && time < duration;
const sources = ['live', 'fixture', 'illustration'];
const verdicts = ['clear', 'uncertain', 'broken'];

export async function inspect(path) {
  const file = resolve(path);
  const prior = statSync(file);
  ensure(prior.isFile(), 'Use a local film file');
  const hash = createHash('sha256');
  for await (const buf of createReadStream(file)) hash.update(buf);
  const info = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-protocol_whitelist', 'file', '-f', 'mov',
    '-show_entries', 'stream=codec_type,duration:format=duration', '-of', 'json', file
  ], { encoding: 'utf8' }));
  const video = info.streams.find(s => s.codec_type === 'video');
  const seconds = Number(video?.duration ?? info.format?.duration);
  ensure(video && seconds > 0 && Number.isFinite(seconds), 'No timed video track');
  const after = statSync(file);
  ensure(['dev', 'ino', 'size', 'mtimeMs', 'ctimeMs'].every(k => prior[k] === after[k]), 'File changed while being inspected');
  return { sha256: hash.digest('hex'), seconds, audio: info.streams.some(s => s.codec_type === 'audio') };
}

export function template(media) {
  return {
    ...media, viewer: '', recall: '', muted: false, listened: false, normalPlayback: false,
    cases: [{ problem: '', at: null, action: '', actionAt: null, result: '', resultAt: null,
      until: null, source: '', limit: '', verdict: '' }],
    subtraction: { at: null, removed: '', effect: '', decision: '' },
    cues: []
  };
}

// Check the editor's observations against explicit directions. No OCR or speech inference.
function checkBrief(media, note, pending, revise) {
  const brief = note.brief;
  if (brief === undefined) return;
  const keys = ['opening','noNarration','speech'];
  ensure(brief && typeof brief === 'object' && !Array.isArray(brief) &&
    Object.keys(brief).every(k => keys.includes(k)) && ('opening' in brief || 'noNarration' in brief),
    'Specify an opening or a noNarration interval');
  const range = (v, name) => ensure(Array.isArray(v) && v.length === 2 &&
    validTime(v[0], media.seconds) && Number.isFinite(v[1]) && v[0] < v[1] && v[1] <= media.seconds,
    'Invalid ' + name + ' interval');
  if ('opening' in brief) {
    const o = brief.opening;
    ensure(o && present(o.subject) && validTime(o.by,media.seconds) &&
      typeof o.speakFirst === 'boolean', 'Define the opening subject, deadline and speech requirement');
    const matches = (s, first) => {
      const name = o.subject.normalize('NFKC').trim();
      if (/^[a-z0-9]+$/i.test(name)) {
        // Allow initials spelled aloud, but distinguish two titles that differ by a suffix.
        const left = first ? '^[\\s\\p{P}]*' : '(?:^|[^a-z0-9])';
        return new RegExp(left + [...name].join('\\s*') + '(?![a-z0-9])', 'iu').test(s.normalize('NFKC'));
      }
      return compact(s).toLowerCase()[first ? 'startsWith' : 'includes'](compact(name).toLowerCase());
    };
    if (o.firstVisible === null) pending.push('opening picture not checked');
    else {
      ensure(validTime(o.firstVisible,media.seconds) && present(o.visibleText), 'Record the first visible title');
      if (o.firstVisible > o.by || !matches(o.visibleText, false)) revise.push('opening title');
    }
    if (o.speakFirst) {
      if (!media.audio) revise.push('missing spoken opening');
      else if (!note.listened || !present(o.firstLine)) pending.push('first spoken line not checked');
      else if (!matches(o.firstLine, true)) revise.push('first spoken line');
    }
  }
  if ('speech' in brief) {
    ensure(Array.isArray(brief.speech), 'Expected narration intervals');
    for (const pair of brief.speech) range(pair,'speech');
  }
  if ('noNarration' in brief) {
    ensure(Array.isArray(brief.noNarration) && brief.noNarration.length, 'Specify a noNarration interval');
    for (const [i, pair] of brief.noNarration.entries()) {
      range(pair,'noNarration');
      const overlaps = ([a,b]) => a < pair[1] && b > pair[0];
      const id = 'noNarration ' + (i + 1);
      if (media.audio && (!note.listened || !brief.speech)) pending.push(id + ' check voice track');
      if (brief.speech?.some(overlaps)) revise.push(id + ' speech overlap');
      if (note.cues.some(overlaps)) revise.push(id + ' narration caption overlap');
    }
  }
}

export function assess(media, note) {
  ensure(media.seconds > 0 && Number.isFinite(media.seconds) && /^[a-f0-9]{64}$/.test(media.sha256), 'Invalid film');
  for (const k of ['sha256', 'seconds', 'audio']) ensure(note[k] === media[k], 'Cut changed. Review the new export.');
  ensure(present(note.viewer) && present(note.recall), 'Name the audience and what remains after one viewing');
  for (const k of ['muted', 'listened', 'normalPlayback']) ensure(typeof note[k] === 'boolean', 'Declare ' + k);
  const pending = [], revise = [], flags = [];
  if (!note.muted) pending.push('muted viewing');
  if (media.audio && !note.listened) pending.push('listening');
  if (!note.normalPlayback) pending.push('normal-speed playback');
  ensure(Array.isArray(note.cases) && note.cases.length, 'Add at least one observed problem');
  for (const [i, c] of note.cases.entries()) {
    const id = 'case ' + (i + 1);
    ensure([c.problem,c.action,c.result,c.limit].every(present), id + ' needs a problem, action, result and limit');
    ensure([c.at,c.actionAt,c.resultAt].every(x => validTime(x,media.seconds)) && Number.isFinite(c.until) &&
      c.at <= c.actionAt && c.actionAt <= c.resultAt && c.resultAt < c.until && c.until <= media.seconds,
      id + ' needs ordered observations inside this film');
    ensure(sources.includes(c.source) && verdicts.includes(c.verdict), id + ' needs an evidence type and verdict');
    if (c.verdict === 'broken' || compact(c.action) === compact(c.result)) revise.push(id);
    if (c.verdict === 'uncertain') pending.push(id + ' result unclear');
    if (c.source === 'illustration') flags.push(id + ' illustrates a claim without demonstrating actual execution');
    if (c.until - c.resultAt < 1) flags.push(id + ' result visible for less than one second');
  }
  const s = note.subtraction;
  ensure(s && validTime(s.at,media.seconds) && [s.removed,s.effect,s.decision].every(present), 'Compare one cut with an element removed');
  ensure(Array.isArray(note.cues), 'Provide subtitle intervals as [start, end, text]');
  let last = 0;
  for (const [i,cue] of note.cues.entries()) {
    ensure(Array.isArray(cue) && cue.length === 3, 'Invalid caption ' + i);
    const [start,end,line] = cue;
    ensure(validTime(start,media.seconds) && Number.isFinite(end) && start < end && end <= media.seconds && present(line), 'Invalid caption ' + i);
    if (start < last) flags.push('caption ' + i + ' overlaps or is out of order');
    last = Math.max(last,end);
    const han = line.match(/\p{Script=Han}/gu)?.length || 0;
    if (han / (end - start) > 7) flags.push('caption ' + i + ' exceeds 7 Han characters/s');
    if (/(赋能|极致体验|颠覆性|一站式|保驾护航|全方位提升)/u.test(compact(line))) flags.push('caption ' + i + ' may need a specific observable result');
  }
  checkBrief(media, note, pending, revise);
  return { scope: 'editor observations, no audience vote or aesthetic score', ...media, cases: note.cases.length,
    captions: note.cues.length, status: revise.length ? 'rework' : pending.length ? 'pending' : 'observations recorded',
    revise, pending, flags };
}

export async function demo(args) {
  const [action, file, notes] = args;
  ensure((action === 'demo-new' && args.length === 2) || (action === 'demo' && args.length === 3),
    'review demo-new FILM.mp4 | review demo FILM.mp4 NOTES.json');
  const media = await inspect(file);
  return action === 'demo-new' ? template(media) : assess(media, JSON.parse(readFileSync(notes,'utf8')));
}
