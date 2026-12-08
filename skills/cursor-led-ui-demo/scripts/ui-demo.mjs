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
