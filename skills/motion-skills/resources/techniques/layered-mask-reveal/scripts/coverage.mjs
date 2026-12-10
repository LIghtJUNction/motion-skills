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
  return edgeCoverage(distance, feather);
}

function edgeCoverage(distance, feather) {
  if (feather === 0) return distance <= 0 ? 1 : 0;
  const u = Math.max(0, Math.min(1, 0.5 - distance / feather));
  return u * u * (3 - 2 * u);
}

// Build once per frame. One phase cycle repeats the visible mask.
export function rotatingSweep({ pivot, phase, startAngle = 0, halfAngle, feather = 0, opposed = false }) {
  const [px, py] = tuple(pivot, 2, 'pivot');
  finite(phase, 'phase');
  finite(startAngle, 'startAngle');
  finite(halfAngle, 'halfAngle');
  finite(feather, 'feather');
  if (typeof opposed !== 'boolean') throw new TypeError('opposed must be boolean');
  if (halfAngle <= 0 || halfAngle >= Math.PI / 2) throw new RangeError('halfAngle must be in (0, π/2)');
  if (feather < 0 || feather / 2 > Math.min(halfAngle, Math.PI / 2 - halfAngle)) {
    throw new RangeError('feather must fit between the axis and its perpendicular');
  }
  const angle = startAngle + (phase - Math.floor(phase)) * (opposed ? Math.PI : 2 * Math.PI);
  const c = Math.cos(angle), s = Math.sin(angle);
  return (x, y) => {
    const dx = finite(x, 'x') - px, dy = finite(y, 'y') - py;
    if (dx === 0 && dy === 0) return 0;
    const along = dx * c + dy * s;
    const across = Math.abs(dy * c - dx * s);
    const angleToAxis = Math.atan2(across, opposed ? Math.abs(along) : along);
    return edgeCoverage(angleToAxis - halfAngle, feather);
  };
}

// A frame is clear only when the full reading region is free of the effect.
export function longestClearHold(peaks, { loop = false } = {}) {
  if (!Array.isArray(peaks) || !peaks.length) throw new TypeError('peaks must be a nonempty array');
  if (typeof loop !== 'boolean') throw new TypeError('loop must be boolean');
  let startFrame = 0, frames = 0, run = 0, prefix = 0;
  for (let i = 0; i < peaks.length; i++) {
    run = coverage(peaks[i]) === 0 ? run + 1 : 0;
    if (run === i + 1) prefix = run;
    if (run > frames) {
      startFrame = i + 1 - run;
      frames = run;
    }
  }
  if (loop && run < peaks.length && run + prefix > frames) {
    startFrame = peaks.length - run;
    frames = run + prefix;
  }
  return frames ? { startFrame, frames } : null;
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
