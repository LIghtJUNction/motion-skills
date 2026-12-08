/** Evaluate a spatial rotation from an immutable rest coordinate; no frame history. */
function vector(value, name) {
  if (!Array.isArray(value) || value.length !== 3 || ![0, 1, 2].every(axis => Number.isFinite(value[axis]))) {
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

/** Blend authored local displacements from a rest coordinate; no solver or frame history. */
export function localControlDeform(rest, { controls = [], pinned = false } = {}) {
  vector(rest, 'rest');
  if (!Array.isArray(controls)) throw new TypeError('controls must be an array');
  if (typeof pinned !== 'boolean') throw new TypeError('pinned must be boolean');

  const influences = Array.from(controls, (control, index) => {
    if (control === null || typeof control !== 'object') throw new TypeError(`control ${index} must be an object`);
    const { center, radius, displacement } = control;
    vector(center, `control ${index} center`);
    vector(displacement, `control ${index} displacement`);
    if (!Number.isFinite(radius) || radius <= 0) throw new RangeError(`control ${index} radius must be finite and positive`);
    const distance = Math.hypot(...rest.map((x, axis) => x - center[axis]));
    const q = Math.max(0, Math.min(1, 1 - distance / radius));
    return { strength: q * q * (3 - 2 * q), displacement };
  });

  if (pinned) return [...rest];
  const denominator = Math.max(1, influences.reduce((sum, item) => sum + item.strength, 0));
  const result = rest.map((x, axis) => x + influences.reduce(
    (sum, item) => sum + (item.strength / denominator) * item.displacement[axis], 0,
  ));
  return vector(result, 'deformed result');
}
