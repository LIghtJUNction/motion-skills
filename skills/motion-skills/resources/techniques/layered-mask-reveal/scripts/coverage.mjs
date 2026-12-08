function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
}
function tuple(values, length, name) {
  if (!Array.isArray(values) || values.length !== length) throw new TypeError(`${name} must have ${length} entries`);
  return values.map((value, index) => finite(value, `${name}[${index}]`));
}
function coverage(value) {
  finite(value, 'coverage');
  if (value < 0 || value > 1) throw new RangeError('coverage must be in [0,1]');
  return value;
}

export function revealAlpha(contentAlpha, aperture, gate) {
  return coverage(contentAlpha) * coverage(aperture) * coverage(gate);
}

export function halfPlaneCoverage(point, { normal = [1, 0], offset = 0, feather = 0 } = {}) {
  const [x, y] = tuple(point, 2, 'point');
  const [nx, ny] = tuple(normal, 2, 'normal');
  const length = Math.hypot(nx, ny);
  if (!Number.isFinite(length) || length === 0) throw new RangeError('normal must have a finite nonzero length');
  finite(offset, 'offset');
  finite(feather, 'feather');
  if (feather < 0) throw new RangeError('feather must be nonnegative');
  const distance = x * (nx / length) + y * (ny / length) - offset;
  if (feather === 0) return distance <= 0 ? 1 : 0;
  const u = Math.max(0, Math.min(1, 0.5 - distance / feather));
  return u * u * (3 - 2 * u);
}

export function projectPoint(point, transform) {
  const [x, y] = tuple(point, 2, 'point');
  const [a, b, c, d, e, f] = tuple(transform, 6, 'transform');
  return [a * x + c * y + e, b * x + d * y + f];
}

export function unprojectPoint(point, transform) {
  const [sx, sy] = tuple(point, 2, 'point');
  const [a, b, c, d, e, f] = tuple(transform, 6, 'transform');
  // Normalize the linear part so invertibility is independent of camera zoom.
  const scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
  if (scale === 0) throw new RangeError('transform must be invertible');
  const [na, nb, nc, nd] = [a, b, c, d].map(value => value / scale);
  const determinant = na * nd - nb * nc;
  if (Math.abs(determinant) <= Number.EPSILON * 16) throw new RangeError('transform is numerically degenerate');
  const x = (sx - e) / scale, y = (sy - f) / scale;
  return [(nd * x - nc * y) / determinant, (-nb * x + na * y) / determinant];
}
