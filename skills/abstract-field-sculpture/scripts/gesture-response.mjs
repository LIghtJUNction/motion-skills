/** Deterministic authored input fields; coordinates and pressure are dimensionless. */
const finite = (value, name) => {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
  return value;
};
const positive = (value, name) => {
  if (finite(value, name) <= 0) throw new RangeError(`${name} must be positive.`);
  return value;
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;

function ordered(points, fields) {
  if (!Array.isArray(points) || !points.length) throw new TypeError('Supply a nonempty keyframe array.');
  let previous = -Infinity;
  return points.map((point) => {
    const time = finite(point.time, 'time');
    if (time <= previous) throw new RangeError('Keyframe times must be strictly increasing.');
    previous = time;
    return Object.freeze(Object.fromEntries([['time', time], ...fields.map((field) => [field, finite(point[field], field)])]));
  });
}

function interpolate(points, time, fields) {
  if (time <= points[0].time) return { ...points[0] };
  if (time >= points.at(-1).time) return { ...points.at(-1) };
  const right = points.findIndex((point) => point.time >= time);
  const a = points[right - 1], b = points[right];
  const phase = (time - a.time) / (b.time - a.time);
  return Object.fromEntries([['time', time], ...fields.map((field) => [field, mix(a[field], b[field], phase)])]);
}

/** Invert a Canvas-style affine domain→screen matrix [a,b,c,d,e,f]. */
export function screenToDomain(point, matrix) {
  if (!Array.isArray(point) || point.length !== 2 || !Array.isArray(matrix) || matrix.length !== 6) {
    throw new TypeError('Supply a two-coordinate point and six-coordinate affine matrix.');
  }
  const [x, y] = point.map((value) => finite(value, 'point'));
  const [a, b, c, d, e, f] = matrix.map((value) => finite(value, 'matrix'));
  const determinant = a * d - b * c;
  if (!Number.isFinite(determinant) || determinant === 0) throw new RangeError('The affine matrix must be invertible.');
  return [(d * (x - e) - c * (y - f)) / determinant, (-b * (x - e) + a * (y - f)) / determinant];
}

/** Continuous linear values; hold the first/last value outside the track. */
export function controlAt(keys, time) {
  finite(time, 'time');
  return interpolate(ordered(keys, ['value']), time, ['value']).value;
}

/** Compile finite gestures once; sample independently of playback order or fps. */
export function createGestureField({ gestures, stepSeconds = 1 / 60, decaySeconds = 0.65,
  lifetimeSeconds = 2.4, responseDelaySeconds = 0 } = {}) {
  positive(stepSeconds, 'stepSeconds');
  positive(decaySeconds, 'decaySeconds');
  positive(lifetimeSeconds, 'lifetimeSeconds');
  if (finite(responseDelaySeconds, 'responseDelaySeconds') < 0) throw new RangeError('responseDelaySeconds must be nonnegative.');
  if (!Array.isArray(gestures)) throw new TypeError('gestures must be an array.');
  const ids = new Set();
  const tracks = gestures.map(({ id, points }) => {
    if (typeof id !== 'string' || !id || ids.has(id)) throw new TypeError('Gesture IDs must be nonempty and unique.');
    ids.add(id);
    const keys = ordered(points?.map((point) => ({ ...point, pressure: point.pressure ?? 1 })), ['x', 'y', 'pressure']);
    if (keys.length < 2) throw new TypeError('Each gesture needs at least two timed points.');
    if (keys.some((point) => point.pressure < 0)) throw new RangeError('pressure must be nonnegative.');
    return Object.freeze({ id, keys: Object.freeze(keys) });
  });
  const deposits = [];
  for (const { id, keys } of tracks) {
    const start = keys[0].time, end = keys.at(-1).time;
    const count = Math.ceil((end - start) / stepSeconds);
    if (!Number.isSafeInteger(count)) throw new RangeError('Gesture duration and stepSeconds produce an invalid sample count.');
    for (let index = 0; index < count; index++) {
      const left = start + index * stepSeconds;
      const right = Math.min(end, start + (index + 1) * stepSeconds);
      if (right <= left) continue;
      const point = interpolate(keys, (left + right) / 2, ['x', 'y', 'pressure']);
      deposits.push(Object.freeze({ id, time: point.time + responseDelaySeconds,
        x: point.x, y: point.y, mass: (right - left) * point.pressure }));
    }
  }
  return (time) => {
    finite(time, 'time');
    const pointers = tracks.map(({ id, keys }) => ({ id,
      ...interpolate(keys, time, ['x', 'y', 'pressure']),
      active: time >= keys[0].time && time < keys.at(-1).time }));
    const visible = [];
    for (const deposit of deposits) {
      const age = time - deposit.time;
      if (age < 0 || age >= lifetimeSeconds || deposit.mass === 0) continue;
      const tail = clamp((age - lifetimeSeconds * 0.8) / (lifetimeSeconds * 0.2));
      const weight = deposit.mass * Math.exp(-age / decaySeconds) * (1 - tail * tail * (3 - 2 * tail));
      visible.push({ id: deposit.id, time: deposit.time, x: deposit.x, y: deposit.y, age, weight });
    }
    return { time, pointers, deposits: visible };
  };
}

/** Additive Gaussian display field, without a physical-unit interpretation. */
export function fieldValue([x, y], deposits, { radius = 0.08 } = {}) {
  finite(x, 'x'); finite(y, 'y'); positive(radius, 'radius');
  return deposits.reduce((total, deposit) => total + deposit.weight *
    Math.exp(-((x - deposit.x) ** 2 + (y - deposit.y) ** 2) / (2 * radius * radius)), 0);
}
