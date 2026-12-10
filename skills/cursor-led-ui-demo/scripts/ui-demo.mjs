const finite = (value, name) => {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
};
const nonnegative = (value, name) => {
  finite(value, name);
  if (value < 0) throw new RangeError(`${name} must be nonnegative`);
  return value;
};
const point = (value, name) => {
  if (!Array.isArray(value) || value.length !== 2) throw new TypeError(`${name} must be [x, y]`);
  value.forEach((component, index) => finite(component, `${name}[${index}]`));
  return value;
};

/** Return the cursor hotspot in source coordinates, with a settled arrival. */
export function cursorPoint(time, { start, duration, from, to, control } = {}) {
  nonnegative(time, 'time');
  nonnegative(start, 'start');
  finite(duration, 'duration');
  if (duration <= 0) throw new RangeError('duration must be positive');
  point(from, 'from');
  point(to, 'to');
  const bend = control === undefined
    ? [from[0] / 2 + to[0] / 2, from[1] / 2 + to[1] / 2]
    : point(control, 'control');
  const phase = Math.min(1, Math.max(0, (time - start) / duration));
  const u = phase * phase * (3 - 2 * phase);
  return from.map((value, index) => finite(
    (1 - u) ** 2 * value + 2 * (1 - u) * u * bend[index] + u ** 2 * to[index],
    'cursor coordinate',
  ));
}

/** Apply the same source-to-screen transform as the UI layer. */
export function projectPoint(value, { scale = 1, offset = [0, 0] } = {}) {
  point(value, 'point');
  point(offset, 'offset');
  finite(scale, 'scale');
  if (scale <= 0) throw new RangeError('scale must be positive');
  return value.map((component, index) => finite(component * scale + offset[index], 'projected coordinate'));
}

/** Resolve causal phases; this function does not execute UI events. */
export function eventStage(time, { arriveAt, activateAt, resultAt, leaveAt } = {}) {
  nonnegative(time, 'time');
  for (const [name, value] of Object.entries({ arriveAt, activateAt, resultAt, leaveAt })) {
    nonnegative(value, name);
  }
  if (activateAt < arriveAt || resultAt < activateAt || leaveAt <= resultAt) {
    throw new RangeError('require arriveAt <= activateAt <= resultAt < leaveAt');
  }
  if (time < arriveAt) return 'travel';
  if (time < activateAt) return 'dwell';
  if (time < resultAt) return 'waiting';
  if (time < leaveAt) return 'reading';
  return 'left';
}

/** Fit a phrase to allowed cuts. Marks are absolute seconds, budgets are whole output frames. */
export function planFeatureCuts({ fps, marks, shots } = {}) {
  if (!Number.isFinite(fps) || fps <= 0) throw new RangeError('fps must be positive and finite');
  if (!Array.isArray(marks) || marks.length < 2) throw new TypeError('Supply start and end marks');
  if (!Array.isArray(shots) || !shots.length) throw new TypeError('Supply at least one shot');

  const frames = [];
  for (const time of marks) {
    const frame = Math.round(nonnegative(time, 'mark') * fps);
    if (!Number.isSafeInteger(frame) || frame <= (frames.at(-1) ?? -1)) {
      throw new RangeError('Marks must land on distinct increasing safe frames');
    }
    frames.push(frame);
  }

  const ids = new Set();
  const spans = [];
  let previous = 0;
  for (const { id, endMark, leadFrames = 0, holdFrames, tailFrames = 0 } of shots) {
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) throw new TypeError('Use unique nonempty shot ids');
    ids.add(id);
    if (!Number.isSafeInteger(endMark) || endMark <= previous || endMark >= frames.length) {
      throw new RangeError(`${id} needs an increasing endMark index within marks`);
    }
    previous = endMark;
    const span = leadFrames + holdFrames + tailFrames;
    if (![leadFrames, holdFrames, tailFrames, span].every(Number.isSafeInteger) ||
        leadFrames < 0 || holdFrames < 1 || tailFrames < 0) {
      throw new RangeError(`${id} needs whole frame budgets and a positive hold`);
    }
    spans.push(span);
  }
  if (previous !== frames.length - 1) throw new RangeError('The last shot must end on the final mark');

  // Reserve the latest feasible start for each suffix before spending slack.
  const latest = new Array(shots.length + 1);
  let mark = frames.length - 1;
  latest[shots.length] = mark;
  for (let i = shots.length - 1; i >= 0; i--) {
    const limit = frames[mark] - spans[i];
    while (mark >= 0 && frames[mark] > limit) mark--;
    if (mark < 0) throw new RangeError(`Insufficient marks for ${shots[i].id} and following holds`);
    latest[i] = mark;
  }

  // Prefer the requested cut in edit order, constrained by both adjacent holds.
  mark = 0;
  return shots.map(({ id, endMark, leadFrames = 0, tailFrames = 0 }, i) => {
    const startFrame = frames[mark];
    while (frames[mark] - startFrame < spans[i]) mark++;
    mark = Math.min(latest[i + 1], Math.max(mark, endMark));
    const endFrame = frames[mark];
    return {
      id, startFrame, endFrame, endMark: mark, shiftFrames: endFrame - frames[endMark],
      readableFrom: startFrame + leadFrames, readableUntil: endFrame - tailFrames,
    };
  });
}

/** Index local drawings from elapsed seconds. Never quantize the control's pose. */
export function reactionTicks(time, { motion, motionHz, accentHz = 0, reducedMotion = false } = {}) {
  nonnegative(time, 'time');
  if (!Array.isArray(motion)) throw new TypeError('motion must be an array of movement intervals');
  if (finite(motionHz, 'motionHz') <= 0) throw new RangeError('motionHz must be positive');
  nonnegative(accentHz, 'accentHz');
  if (typeof reducedMotion !== 'boolean') throw new TypeError('reducedMotion must be boolean');

  let moving = 0, lastMotion = 0, previousEnd = 0;
  for (const span of motion) {
    if (!Array.isArray(span) || (span.length !== 1 && span.length !== 2)) {
      throw new TypeError('Use [start, end] or a final open [start]');
    }
    const start = nonnegative(span[0], 'start');
    const end = span.length === 1 ? Infinity : nonnegative(span[1], 'end');
    if (start < previousEnd || end <= start) throw new RangeError('Use ordered, disjoint positive intervals');
    if (time > start) {
      lastMotion = Math.min(time, end);
      moving += lastMotion - start;
    }
    previousEnd = end;
  }

  function tick(seconds, hz, timestamp) {
    if (reducedMotion || hz === 0) return 0;
    const value = seconds * hz;
    // Correct round-off at a drawing boundary after subtracting timestamps.
    const nearest = Math.round(value);
    const tolerance = 4 * Number.EPSILON * Math.max(1, timestamp * hz);
    const index = Math.abs(value - nearest) <= tolerance ? nearest : Math.floor(value);
    if (!Number.isSafeInteger(index)) throw new RangeError('Drawing index exceeds integer precision');
    return index;
  }
  return { motionTick: tick(moving, motionHz, lastMotion), accentTick: tick(time, accentHz, time) };
}
