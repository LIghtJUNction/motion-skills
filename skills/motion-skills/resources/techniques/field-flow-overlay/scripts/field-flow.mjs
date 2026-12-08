function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
}

function checkBounds(bounds) {
  if (!bounds || typeof bounds !== 'object') throw new TypeError('bounds are required');
  for (const k of ['x0', 'y0', 'x1', 'y1']) finite(bounds[k], `bounds.${k}`);
  if (bounds.x1 <= bounds.x0 || bounds.y1 <= bounds.y0) throw new RangeError('bounds must have positive width and height');
  return bounds;
}

function inside(x, y, b) {
  return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
}

function vectorAt(velocity, x, y, time) {
  const v = velocity(x, y, time);
  if (!Array.isArray(v) || v.length !== 2) throw new TypeError('velocity must return [vx, vy]');
  return [finite(v[0], 'vx'), finite(v[1], 'vy')];
}

/** Fixed normalization; report saturation instead of hiding it. */
export function normalizeFieldValue(value, {min, max}) {
  [value, min, max].forEach((v, i) => finite(v, ['value', 'min', 'max'][i]));
  if (max <= min) throw new RangeError('max must exceed min');
  const unit = (value - min) / (max - min);
  return {unit: Math.max(0, Math.min(1, unit)), clipped: unit < 0 || unit > 1};
}

/** Generate stable identities once; do not call again for each frame. */
export function seedParticles({count, bounds, seed = 1}) {
  const b = checkBounds(bounds);
  if (!Number.isInteger(count) || count < 0) throw new RangeError('count must be a nonnegative integer');
  if (!Number.isInteger(seed)) throw new TypeError('seed must be an integer');
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  return Array.from({length: count}, (_, id) => ({
    id,
    x: b.x0 + random() * (b.x1 - b.x0),
    y: b.y0 + random() * (b.y1 - b.y0),
    age: 0,
    active: true
  }));
}

/** Midpoint step in domain units. Rectangular exits stop; solids need a model. */
export function advectParticles(particles, velocity, {time, dt, bounds}) {
  const b = checkBounds(bounds);
  finite(time, 'time');
  finite(dt, 'dt');
  if (dt < 0) throw new RangeError('dt must be nonnegative');
  if (!Array.isArray(particles)) throw new TypeError('particles must be an array');
  if (typeof velocity !== 'function') throw new TypeError('velocity must be a function');
  return particles.map(p => {
    finite(p?.x, 'particle.x');
    finite(p?.y, 'particle.y');
    const age = finite(p.age ?? 0, 'particle.age');
    if (age < 0) throw new RangeError('particle.age must be nonnegative');
    const previous = [p.x, p.y];
    if (p.active === false || !inside(p.x, p.y, b)) return {...p, previous, age, active: false};
    if (!dt) return {...p, previous, age, active: true};
    const v0 = vectorAt(velocity, p.x, p.y, time);
    const mx = finite(p.x + v0[0] * dt / 2, 'midpoint.x');
    const my = finite(p.y + v0[1] * dt / 2, 'midpoint.y');
    // A field callback must cover the half-step stencil, including an exit.
    const vm = vectorAt(velocity, mx, my, time + dt / 2);
    const x = finite(p.x + vm[0] * dt, 'next.x');
    const y = finite(p.y + vm[1] * dt, 'next.y');
    return {...p, x, y, previous, age: age + dt, active: inside(x, y, b)};
  });
}

/** Precompute repeatable states, independent of the output frame rate. */
export function buildFlowCache(particles, velocity, {startTime = 0, duration, dt, bounds}) {
  finite(startTime, 'startTime');
  finite(duration, 'duration');
  finite(dt, 'dt');
  if (duration < 0 || dt <= 0) throw new RangeError('duration must be nonnegative and dt positive');
  let current = advectParticles(particles, velocity, {time: startTime, dt: 0, bounds});
  const result = [{time: startTime, particles: current}];
  const count = Math.ceil(duration / dt);
  if (!Number.isSafeInteger(count)) throw new RangeError('too many integration steps');
  for (let i = 1; i <= count; i++) {
    const offset = Math.min(i * dt, duration);
    const previousOffset = Math.min((i - 1) * dt, duration);
    if (offset <= previousOffset) continue;
    current = advectParticles(current, velocity, {time: startTime + previousOffset, dt: offset - previousOffset, bounds});
    result.push({time: startTime + offset, particles: current});
  }
  return result;
}
