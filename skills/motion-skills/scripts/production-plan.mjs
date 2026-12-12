#!/usr/bin/env node
/**
 * Validate declared production intent and choose reproducible inspection frames.
 * This is a plan check, not a measurement of rendered pixels, speech, or sound.
 * All intervals use seconds; readable_until is an exclusive boundary.
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_SAMPLES = 512;
const finite = value => typeof value === 'number' && Number.isFinite(value);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
// Allow arithmetic noise, not gaps measured in frames.
export const tolerance = (duration, fps) => Math.max(
  Number.EPSILON * Math.max(Number.MIN_VALUE, duration) * 8,
  Math.min(1e-7, fps === undefined ? 1e-7 : (1 / fps) * 1e-6),
);
const nearInteger = value => {
  const nearest = Math.round(value);
  return Math.abs(value - nearest) <= Number.EPSILON * Math.max(1, Math.abs(value)) * 8 ? nearest : value;
};

export function parseFps(value) {
  let result = value;
  if (typeof value === 'string') {
    const match = /^(\d+)\/(\d+)$/.exec(value.trim());
    if (!match) throw new Error('fps must be a positive finite number or integer ratio such as 30000/1001.');
    const numerator = Number(match[1]), denominator = Number(match[2]);
    if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || numerator <= 0 || denominator <= 0) {
      throw new Error('fps ratio must have positive finite numerator and denominator.');
    }
    result = numerator / denominator;
  }
  if (!finite(result) || result <= 0) throw new Error('fps must be a positive finite number.');
  return result;
}

// Frames are indexed at their presentation timestamps. End is exclusive.
function frameRange(start, end, fps, frameCount) {
  const first = Math.ceil(nearInteger(start * fps));
  const last = Math.min(frameCount, Math.ceil(nearInteger(end * fps))) - 1;
  return { first, last };
}

const requiredFrames = (seconds, fps) => Math.max(1, Math.ceil(nearInteger(seconds * fps)));

function checkTextPlacement(items, fps, frameCount, errors) {
  const ranges = items.map(item => ({
    ...frameRange(item.readable_from, item.readable_until, fps, frameCount), item,
  })).sort((a, b) => a.first - b.first);
  for (let i = 0; i < ranges.length; i++) {
    const { item: left, last } = ranges[i];
    for (let j = i + 1; j < ranges.length && ranges[j].first <= last; j++) {
      const { item: right, first } = ranges[j];
      if (left.overlap_group && left.overlap_group === right.overlap_group) continue;
      const a = left.bounds, b = right.bounds;
      if (a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y) continue;
      errors.push(`Readable text ${JSON.stringify(left.id)} and ${JSON.stringify(right.id)} overlap on frames ${first}–${Math.min(last, ranges[j].last)}. Separate their bounds or timing.`);
    }
  }
}

// A beat begins when its evidence first reads. Neither another beat nor a cut
// may supply the frames missing from this one.
function resolveStory(beats, eventTimes, shots, fps, frameCount, errors) {
  if (beats === undefined) return [];
  if (!Array.isArray(beats)) {
    errors.push('story_beats must be an array when supplied.');
    return [];
  }
  const resolved = [];
  let shotIndex = 0;
  for (const [i, beat] of beats.entries()) {
    const path = `story_beats[${i}]`;
    if (!record(beat)) { errors.push(`${path} must be an object.`); continue; }
    if (!nonempty(beat.visible)) errors.push(`${path}.visible must describe the visible evidence.`);
    if (!finite(beat.min_hold) || beat.min_hold <= 0) {
      errors.push(`${path}.min_hold must be positive finite seconds.`);
      continue;
    }
    if (!eventTimes.has(beat.event)) { errors.push(`${path}.event must name a known event.`); continue; }
    const start = eventTimes.get(beat.event);
    if (i && start <= eventTimes.get(beats[i - 1]?.event)) {
      errors.push(`${path}.event must follow the previous beat in presentation order.`);
      continue;
    }
    // Treat 0.3 and 0.1 + 0.2 as the same editorial cut.
    while (shotIndex < shots.length && start + tolerance(start, fps) >= shots[shotIndex].end) shotIndex++;
    const shot = shots[shotIndex];
    if (!shot) {
      errors.push(`${path}.event has no encoded frame before the cut.`);
      continue;
    }
    const next = eventTimes.get(beats[i + 1]?.event);
    let end = Math.min(shot.end, next ?? shot.end);
    if (beat.until !== undefined) {
      const until = eventTimes.get(beat.until);
      if (until === undefined || until <= start || until > end + tolerance(end, fps)) {
        errors.push(`${path}.until must name a later event at or before the next beat or cut.`);
        continue;
      }
      end = Math.min(end, until);
    }
    const { first, last } = frameRange(start, end, fps, frameCount);
    const needed = requiredFrames(beat.min_hold, fps);
    if (end <= start || last - first + 1 < needed || end - start + tolerance(end, fps) < beat.min_hold) {
      errors.push(`${path} (${beat.event}) is shorter than min_hold before ${end}s. Found ${Math.max(0, last - first + 1)} frames, need ${needed} for ${beat.min_hold}s.`);
    }
    resolved.push({ ...beat, shot: shot.id, start, end,
      first_frame: first, middle_frame: first + Math.floor((last - first) / 2), last_frame: last });
  }
  return resolved;
}

function analyzePlan(plan) {
  const errors = [];
  if (!record(plan)) return { valid: false, errors: ['plan must be an object.'] };
  if (plan.schema_version !== 1) errors.push('schema_version must be 1.');
  const video = record(plan.video) ? plan.video : {};
  if (!record(plan.video)) errors.push('video must be an object.');
  for (const key of ['width', 'height']) {
    if (!Number.isSafeInteger(video[key]) || video[key] <= 0) errors.push(`video.${key} must be a positive safe integer.`);
  }
  let fps;
  try { fps = parseFps(video.fps); } catch (error) { errors.push(`video.${error.message}`); }
  if (!finite(video.duration) || video.duration <= 0) errors.push('video.duration must be positive finite seconds.');
  if (!['required', 'optional', 'forbidden'].includes(video.audio)) errors.push('video.audio must be required, optional, or forbidden.');
  for (const key of ['codec', 'pixel_format']) {
    if (video[key] !== undefined && !nonempty(video[key])) errors.push(`video.${key} must be a nonempty string when supplied.`);
  }
  const duration = finite(video.duration) && video.duration > 0 ? video.duration : undefined;
  const eps = tolerance(duration ?? 1, fps);
  let frameCount;
  if (fps !== undefined && duration !== undefined) {
    const count = nearInteger(duration * fps);
    if (!Number.isFinite(count) || count < 1 || !Number.isSafeInteger(Math.round(count))) {
      errors.push('video.duration × fps must contain at least one frame and yield a safe finite frame count.');
    } else {
      frameCount = Math.round(count);
      if (!Number.isFinite(frameCount / fps)) errors.push('video frame duration must be finite.');
    }
  }
  const textField = (value, path) => {
    if (!nonempty(value)) errors.push(`${path} must be a nonempty string.`);
  };
  const numberField = (value, path, condition = () => true, description = 'finite') => {
    if (!finite(value) || !condition(value)) { errors.push(`${path} must be ${description}.`); return false; }
    return true;
  };
  const timeField = (value, path) => {
    if (!numberField(value, path, n => n >= 0, 'finite nonnegative seconds')) return false;
    if (duration !== undefined && value > duration + eps) errors.push(`${path} exceeds video.duration.`);
    return true;
  };
  const collection = (name, required = false) => {
    if (!Array.isArray(plan[name])) { errors.push(`${name} must be an array${required ? ' with at least one entry' : ' (use [] when unused)'}.`); return []; }
    if (required && plan[name].length === 0) errors.push(`${name} must contain at least one entry.`);
    const ids = new Set();
    plan[name].forEach((item, index) => {
      const path = `${name}[${index}]`;
      if (!record(item)) { errors.push(`${path} must be an object.`); return; }
      textField(item.id, `${path}.id`);
      if (nonempty(item.id)) {
        if (ids.has(item.id)) errors.push(`${path}.id duplicates ${JSON.stringify(item.id)} in ${name}.`);
        ids.add(item.id);
      }
    });
    return plan[name];
  };

  const shots = collection('shots', true);
  shots.forEach((shot, index) => {
    if (!record(shot)) return;
    const path = `shots[${index}]`;
    for (const key of ['purpose', 'focal_subject', 'camera_reason']) textField(shot[key], `${path}.${key}`);
    const start = timeField(shot.start, `${path}.start`), end = timeField(shot.end, `${path}.end`);
    if (start && end && shot.end <= shot.start) errors.push(`${path}.end must be after start.`);
    if (start && end && frameCount !== undefined && shot.end > shot.start) {
      const { first, last } = frameRange(shot.start, shot.end, fps, frameCount);
      if (first > last) errors.push(`${path} has no encoded frame between cuts.`);
    }
    if (index === 0 && start && Math.abs(shot.start) > eps) errors.push('shots must start at zero.');
    const previous = shots[index - 1];
    if (index > 0 && start && record(previous) && finite(previous.end) && Math.abs(shot.start - previous.end) > eps) {
      errors.push(`${path}.start must equal the previous shot's end (no gap or overlap).`);
    }
    if (index === shots.length - 1 && end && duration !== undefined && Math.abs(shot.end - duration) > eps) {
      errors.push('shots must cover video.duration through the final shot.');
    }
  });

  const events = collection('events'), eventTimes = new Map();
  events.forEach((event, index) => {
    if (!record(event)) return;
    textField(event.kind, `events[${index}].kind`);
    if (timeField(event.at, `events[${index}].at`) && nonempty(event.id)) eventTimes.set(event.id, event.at);
  });

  // Frame selection must never prune the performance clock used by renderers.
  if (plan.inspection_events !== undefined) {
    if (!Array.isArray(plan.inspection_events) || !plan.inspection_events.length) {
      errors.push('inspection_events must be a nonempty array of event IDs when supplied.');
    } else {
      const selected = new Set();
      for (const [index, id] of plan.inspection_events.entries()) {
        const path = `inspection_events[${index}]`;
        if (!eventTimes.has(id)) errors.push(`${path} must name a known event.`);
        else if (selected.has(id)) errors.push(`${path} duplicates event ${JSON.stringify(id)}.`);
        selected.add(id);
      }
    }
  }

  const cues = collection('sound_cues');
  if (video.audio === 'forbidden' && cues.length) errors.push('sound_cues must be empty when video.audio is forbidden.');
  cues.forEach((cue, index) => {
    if (!record(cue)) return;
    const path = `sound_cues[${index}]`, offset = cue.offset === undefined ? 0 : cue.offset, length = cue.duration === undefined ? 0 : cue.duration;
    const anchor = cue.asset_anchor === undefined ? 0 : cue.asset_anchor;
    textField(cue.event, `${path}.event`);
    if (nonempty(cue.event) && !eventTimes.has(cue.event)) errors.push(`${path}.event references an unknown event ${JSON.stringify(cue.event)}.`);
    const offsetOk = numberField(offset, `${path}.offset`), lengthOk = numberField(length, `${path}.duration`, n => n >= 0, 'finite nonnegative seconds');
    const anchorOk = numberField(anchor, `${path}.asset_anchor`, n => n >= 0, 'finite nonnegative seconds within the retained clip');
    if (lengthOk && anchorOk && ((length === 0 && anchor !== 0) || (length > 0 && anchor >= length))) {
      errors.push(`${path}.asset_anchor must be before duration; an instantaneous cue requires a zero anchor.`);
    }
    if (eventTimes.has(cue.event) && offsetOk && lengthOk && anchorOk) {
      const at = eventTimes.get(cue.event) + offset - anchor;
      timeField(at, `${path} resolved time`);
      if (!Number.isFinite(at + length) || (duration !== undefined && at + length > duration + eps)) {
        errors.push(`${path} resolved end exceeds video.duration.`);
      }
    }
  });

  const texts = collection('text');
  texts.forEach((item, index) => {
    if (!record(item)) return;
    const path = `text[${index}]`;
    textField(item.text, `${path}.text`);
    if (item.overlap_group !== undefined) textField(item.overlap_group, `${path}.overlap_group`);
    const timesOk = ['enter', 'readable_from', 'readable_until', 'exit'].map(key => timeField(item[key], `${path}.${key}`)).every(Boolean);
    const holdOk = numberField(item.min_hold, `${path}.min_hold`, n => n > 0, 'explicit positive finite seconds');
    if (timesOk) {
      if (item.enter > item.readable_from || item.readable_from >= item.readable_until || item.readable_until > item.exit) {
        errors.push(`${path} must satisfy enter ≤ readable_from < readable_until ≤ exit.`);
      }
      if (holdOk && item.readable_until - item.readable_from + eps < item.min_hold) {
        errors.push(`${path} readable hold is shorter than min_hold; entrance/reveal time does not count.`);
      }
      if (frameCount !== undefined && fps !== undefined) {
        const { first, last } = frameRange(item.readable_from, item.readable_until, fps, frameCount);
        if (first > last) errors.push(`${path} has no encoded frame inside its readable interval.`);
        else if (holdOk && last - first + 1 < requiredFrames(item.min_hold, fps)) {
          errors.push(`${path} has too few readable frames for min_hold at ${fps} fps.`);
        }
      }
    }
    if (!record(item.bounds)) { errors.push(`${path}.bounds must be an object.`); return; }
    const b = item.bounds;
    const positions = ['x', 'y'].map(key => numberField(b[key], `${path}.bounds.${key}`, n => n >= 0, 'finite nonnegative pixels'));
    const sizes = ['width', 'height'].map(key => numberField(b[key], `${path}.bounds.${key}`, n => n > 0, 'positive finite pixels'));
    if (positions.every(Boolean) && sizes.every(Boolean)) {
      if (finite(video.width) && b.x + b.width > video.width + 1e-7) errors.push(`${path}.bounds is clipped horizontally.`);
      if (finite(video.height) && b.y + b.height > video.height + 1e-7) errors.push(`${path}.bounds is clipped vertically.`);
    }
  });
  if (errors.length) return { valid: false, errors };
  checkTextPlacement(texts, fps, frameCount, errors);
  const story = resolveStory(plan.story_beats, eventTimes, shots, fps, frameCount, errors);
  return { valid: errors.length === 0, errors, story };
}

export function validatePlan(plan) {
  const { valid, errors } = analyzePlan(plan);
  return { valid, errors };
}

export function compilePlan(plan) {
  const result = analyzePlan(plan);
  if (!result.valid) throw new Error(`Invalid production plan:\n${result.errors.join('\n')}`);
  const copy = structuredClone(plan), video = { ...copy.video, fps: parseFps(copy.video.fps) };
  const frameCount = Math.round(nearInteger(video.duration * video.fps));
  const eventTimes = new Map(copy.events.map(event => [event.id, event.at]));
  const sound_cues = copy.sound_cues.map(cue => ({
    ...cue, offset: cue.offset ?? 0, duration: cue.duration ?? 0,
    at: eventTimes.get(cue.event) + (cue.offset ?? 0) - (cue.asset_anchor ?? 0),
    ...(cue.asset_anchor !== undefined ? { anchor_at: eventTimes.get(cue.event) + (cue.offset ?? 0) } : {}),
  }));
  const frames = new Map();
  const add = (requested, reason) => {
    const frame = Math.max(0, Math.min(frameCount - 1, requested));
    if (!frames.has(frame)) {
      if (frames.size === MAX_SAMPLES) throw new Error(`Production plan needs more than ${MAX_SAMPLES} inspection samples. Select inspection_events for dense scores or split the review into segments.`);
      frames.set(frame, new Set());
    }
    frames.get(frame).add(reason + (frame === requested ? '' : ':clamped'));
  };
  const around = (seconds, reason) => {
    const position = nearInteger(seconds * video.fps), exact = Number.isInteger(position);
    add(exact ? position - 1 : Math.floor(position), `${reason}:before`);
    add(Math.round(position), `${reason}:nearest`);
    add(exact ? position + 1 : Math.ceil(position), `${reason}:after`);
  };
  add(0, 'video:first-frame');
  add(frameCount - 1, 'video:last-frame');
  for (const shot of copy.shots) {
    around(shot.start, `shot:${shot.id}:start`);
    around(shot.end, `shot:${shot.id}:end`);
    const { first, last } = frameRange(shot.start, shot.end, video.fps, frameCount);
    const middle = Math.round(nearInteger((shot.start + (shot.end - shot.start) / 2) * video.fps));
    add(Math.max(first, Math.min(last, middle)), `shot:${shot.id}:midpoint`);
  }
  const selected = copy.inspection_events && new Set(copy.inspection_events);
  for (const event of copy.events) {
    if (!selected || selected.has(event.id)) around(event.at, `event:${event.id}`);
  }
  for (const cue of sound_cues.filter(item => item.asset_anchor > 0)) {
    around(cue.at, `sound:${cue.id}:clip-start`);
    around(cue.anchor_at, `sound:${cue.id}:anchor`);
  }
  for (const beat of result.story) {
    add(beat.first_frame, `story:${beat.event}:first`);
    add(beat.middle_frame, `story:${beat.event}:middle`);
    add(beat.last_frame, `story:${beat.event}:last`);
  }
  for (const item of copy.text) {
    const { first, last } = frameRange(item.readable_from, item.readable_until, video.fps, frameCount);
    const middle = Math.max(first, Math.min(last, Math.round(nearInteger((item.readable_from + (item.readable_until - item.readable_from) / 2) * video.fps))));
    add(first, `text:${item.id}:readable-first`);
    add(middle, `text:${item.id}:readable-middle`);
    add(last, `text:${item.id}:readable-last`);
  }
  const samples = [...frames].sort(([a], [b]) => a - b).map(([frame, reasons]) => ({ frame, seconds: frame / video.fps, reasons: [...reasons].sort() }));
  return { video, frameCount, shots: copy.shots, events: copy.events, sound_cues, text: copy.text, samples,
    ...(selected && { inspection_events: copy.inspection_events }),
    ...(copy.story_beats !== undefined ? { story_beats: structuredClone(result.story) } : {}) };
}

async function main(args) {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
    process.stdout.write('Usage: node production-plan.mjs PLAN.json\nValidates declared timing and prints a compiled plan with inspection samples.\nThis does not inspect rendered pixels or audio.\n');
    return;
  }
  if (args.length !== 1) throw new Error('Usage: node production-plan.mjs PLAN.json');
  const plan = JSON.parse(await readFile(resolve(args[0]), 'utf8'));
  process.stdout.write(`${JSON.stringify(compilePlan(plan), null, 2)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => { process.stderr.write(`Production plan failed: ${error.message}\n`); process.exitCode = 1; });
}
