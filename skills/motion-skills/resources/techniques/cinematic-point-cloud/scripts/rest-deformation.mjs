/** Evaluate a spatial rotation from an immutable rest coordinate; no frame history. */
function vector(value, name) {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) {
    throw new TypeError(`${name} must contain three finite coordinates`);
  }
  return value;
}

export function axialDeform(rest, { origin = [0, 0, 0], axis = [0, 1, 0], angle = 0, profile = () => 1 } = {}) {
  vector(rest, 'rest');
  vector(origin, 'origin');
  vector(axis, 'axis');
  const length = Math.hypot(...axis);
  if (!(length > 0) || !Number.isFinite(length)) throw new RangeError('axis must have finite nonzero length');
  if (!Number.isFinite(angle) || typeof profile !== 'function') throw new TypeError('angle must be finite and profile a function');
  const n = axis.map(x => x / length);
  const delta = rest.map((x, i) => x - origin[i]);
  const s = delta.reduce((sum, x, i) => sum + x * n[i], 0);
  const theta = angle * profile(s);
  if (!Number.isFinite(theta)) throw new RangeError('profile and angle must yield a finite rotation');
  if (theta === 0) return [...rest];
  const radial = delta.map((x, i) => x - s * n[i]);
  const cross = [n[1] * radial[2] - n[2] * radial[1], n[2] * radial[0] - n[0] * radial[2], n[0] * radial[1] - n[1] * radial[0]];
  const cos = Math.cos(theta), sin = Math.sin(theta);
  const result = origin.map((x, i) => x + s * n[i] + radial[i] * cos + cross[i] * sin);
  return vector(result, 'deformed result');
}
