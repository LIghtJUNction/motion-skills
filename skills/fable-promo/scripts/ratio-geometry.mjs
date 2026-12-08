/** Mathematical coordinates only. The caller owns framing, material and time. */
export const PHI = (1 + Math.sqrt(5)) / 2;
export const GOLDEN_ANGLE = 2 * Math.PI / (PHI * PHI);

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
  return value;
}

function positive(value, name) {
  finite(value, name);
  if (value <= 0) throw new RangeError(`${name} must be positive.`);
  return value;
}

function origin(value) {
  if (!Array.isArray(value) || value.length !== 2) throw new TypeError('center must be [x, y].');
  finite(value[0], 'center[0]'); finite(value[1], 'center[1]');
  return value;
}

function polar(radius, angle, center) {
  if (!Number.isFinite(radius) || radius < 0) throw new RangeError('Calculated radius is outside the finite range.');
  const x = center[0] + radius * Math.cos(angle), y = center[1] + radius * Math.sin(angle);
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new RangeError('Calculated point is outside the finite range.');
  return [x, y];
}

/** Partition a nonnegative length; larger / smaller = ratio for positive length. */
export function ratioSplit(length, ratio = PHI) {
  finite(length, 'length'); finite(ratio, 'ratio');
  if (length < 0) throw new RangeError('length must be nonnegative.');
  if (ratio < 1) throw new RangeError('ratio must be at least one.');
  const smaller = length / (1 + ratio);
  return { larger: length - smaller, smaller };
}

/** A logarithmic spiral whose radius gains a factor of PHI per quarter-turn. */
export function goldenSpiralPoint(angle, { radius = 1, phase = 0, center = [0, 0] } = {}) {
  finite(angle, 'angle'); positive(radius, 'radius'); finite(phase, 'phase'); origin(center);
  const distance = radius * Math.exp(2 * Math.log(PHI) * angle / Math.PI);
  if (distance === 0) throw new RangeError('Calculated spiral radius underflows to zero.');
  return polar(distance, angle + phase, center);
}

/** A stable zero-based point in an authored golden-angle disk arrangement. */
export function phyllotaxisPoint(index, { spacing = 1, phase = 0, center = [0, 0] } = {}) {
  if (!Number.isSafeInteger(index) || index < 0) throw new RangeError('index must be a nonnegative safe integer.');
  positive(spacing, 'spacing'); finite(phase, 'phase'); origin(center);
  return polar(spacing * Math.sqrt(index), index * GOLDEN_ANGLE + phase, center);
}
