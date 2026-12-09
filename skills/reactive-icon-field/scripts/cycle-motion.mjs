/** Deterministic 2D motion. Time is seconds; offset and path input are cycles. */
const TAU = Math.PI * 2;
const wrap = (value) => {
  const remainder = value % 1;
  return remainder < 0 ? remainder + 1 : remainder || 0;
};

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
}

function positive(value, name) {
  finite(value, name);
  if (value <= 0) throw new RangeError(`${name} must be positive`);
  return value;
}

function point(value, name = 'point') {
  if (!value || typeof value !== 'object') {
    throw new TypeError(`${name} must contain finite x and y`);
  }
  return { x: finite(value.x, `${name}.x`), y: finite(value.y, `${name}.y`) };
}

function readPath(path, phase) {
  if (typeof path !== 'function') throw new TypeError('path must be a function');
  return point(path(wrap(phase)), 'path result');
}

/**
 * Return a phase in [0, 1). start is a phase origin, not a visibility gate.
 * Negative and pre-start times wrap so historical trail samples stay continuous.
 * The caller controls whether the actual task is pending and the mark is visible.
 */
export function cyclePhase(time, { period = 1, start = 0, offset = 0 } = {}) {
  finite(time, 'time');
  positive(period, 'period');
  finite(start, 'start');
  finite(offset, 'offset');
  return wrap(finite((time - start) / period + offset, 'phase'));
}

/**
 * Sample one periodic path. velocity is units/second, tangent is a unit vector.
 * Central differences estimate velocity; an actual corner remains a corner.
 * A stationary sample returns a zero tangent. No geometry is retained or mutated.
 */
export function cycleSample(path, time, clock = {}) {
  const phase = cyclePhase(time, clock);
  const period = clock.period ?? 1;
  const delta = 1e-5;
  const position = readPath(path, phase);
  const before = readPath(path, phase - delta);
  const after = readPath(path, phase + delta);
  const velocity = {
    x: (after.x - before.x) / (2 * delta * period),
    y: (after.y - before.y) / (2 * delta * period),
  };
  const speed = Math.hypot(velocity.x, velocity.y);
  const tangent = speed > 0
    ? { x: velocity.x / speed, y: velocity.y / speed }
    : { x: 0, y: 0 };
  return { phase, position, velocity, speed, tangent };
}

/**
 * Sample the same path at past times, oldest first. history is seconds.
 * opacity and widthScale taper from zero at the tail to one at the head.
 * Explicit sampling works at a seam and during out-of-order frame rendering.
 */
export function cycleTrail(path, time, {
  period = 1, start = 0, offset = 0, history = period / 5, samples = 12,
} = {}) {
  positive(history, 'history');
  if (!Number.isInteger(samples) || samples < 2 || samples > 4096) {
    throw new RangeError('samples must be an integer between 2 and 4096');
  }
  const clock = { period, start, offset };
  cyclePhase(time, clock);
  return Array.from({ length: samples }, (_, index) => {
    const weight = index / (samples - 1);
    const age = history * (1 - weight);
    const phase = cyclePhase(time - age, clock);
    return {
      phase, position: readPath(path, phase), age,
      opacity: weight * weight, widthScale: weight,
    };
  });
}

/**
 * Traverse a closed polyline at constant distance per cycle. Coordinates may use
 * any consistent unit. Adjacent duplicates are skipped; sharp corners are kept.
 * Round the authored path when continuous direction is part of the design.
 */
export function closedPolyline(points, phase) {
  if (!Array.isArray(points) || points.length < 2) {
    throw new TypeError('points must contain at least two positions');
  }
  finite(phase, 'phase');
  const vertices = points.map((value) => point(value));
  const segments = vertices.map((from, index) => {
    const to = vertices[(index + 1) % vertices.length];
    return { from, to, length: Math.hypot(to.x - from.x, to.y - from.y) };
  }).filter(({ length }) => length > 0);
  const length = segments.reduce((sum, segment) => sum + segment.length, 0);
  positive(length, 'path length');
  let distance = wrap(phase) * length;
  for (const segment of segments) {
    if (distance < segment.length) {
      const mix = distance / segment.length;
      return {
        x: segment.from.x + (segment.to.x - segment.from.x) * mix,
        y: segment.from.y + (segment.to.y - segment.from.y) * mix,
      };
    }
    distance -= segment.length;
  }
  return { ...vertices[0] };
}

/** A sinusoidal displacement traveling in the positive distance direction. */
export function travelingWave(distance, time, {
  period = 1, start = 0, offset = 0, wavelength = 1, amplitude = 1,
} = {}) {
  finite(distance, 'distance');
  positive(wavelength, 'wavelength');
  finite(amplitude, 'amplitude');
  const phase = cyclePhase(time, { period, start, offset });
  return amplitude * Math.sin(TAU * (phase - distance / wavelength));
}

/**
 * Preserve the pivot-to-bob distance. angle is radians from downward vertical
 * in screen coordinates (positive x right, positive y down).
 */
export function pendulumPoint(angle, { pivot = { x: 0, y: 0 }, length = 1 } = {}) {
  finite(angle, 'angle');
  const origin = point(pivot, 'pivot');
  positive(length, 'length');
  return {
    x: origin.x + length * Math.sin(angle),
    y: origin.y + length * Math.cos(angle),
  };
}
