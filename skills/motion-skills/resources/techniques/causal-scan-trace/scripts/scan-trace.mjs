function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
}

/** Map the caller's clock to a linear domain sweep, clamped at both ends. */
export function scanState({time, start = 0, duration, from, to}) {
  [time, start, duration, from, to].forEach((v, i) => finite(v, ['time', 'start', 'duration', 'from', 'to'][i]));
  if (duration <= 0) throw new RangeError('duration must be positive');
  const progress = Math.max(0, Math.min(1, (time - start) / duration));
  return {progress, position: from + (to - from) * progress, done: time >= start + duration};
}

/** Project a domain point around one fixed probe. */
export function probeX(domainX, {position, anchor, scale}) {
  [domainX, position, anchor, scale].forEach((v, i) => finite(v, ['domainX', 'position', 'anchor', 'scale'][i]));
  if (scale <= 0) throw new RangeError('scale must be positive');
  return anchor + scale * (domainX - position);
}

/** Reveal observations without extrapolating or mutating the source samples. */
export function traceUntil(samples, position, {mode = 'linear'} = {}) {
  finite(position, 'position');
  if (!Array.isArray(samples)) throw new TypeError('samples must be an array');
  if (mode !== 'linear' && mode !== 'step') throw new RangeError('mode must be linear or step');
  for (let i = 0; i < samples.length; i++) {
    finite(samples[i]?.x, 'sample.x');
    finite(samples[i]?.y, 'sample.y');
    if (i && samples[i].x <= samples[i - 1].x) throw new RangeError('sample x values must strictly increase');
  }
  if (!samples.length || position < samples[0].x) return [];
  const points = [{x: samples[0].x, y: samples[0].y}];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    if (b.x <= position) {
      if (mode === 'step') points.push({x: b.x, y: a.y});
      points.push({x: b.x, y: b.y});
    } else {
      if (position > a.x) {
        const y = mode === 'step' ? a.y : a.y + (b.y - a.y) * ((position - a.x) / (b.x - a.x));
        points.push({x: position, y});
      }
      break;
    }
  }
  return points;
}

/** Approximate a continuous unweighted local total with the trapezoidal rule. */
export function integrateWindow(sample, position, width, steps = 64) {
  if (typeof sample !== 'function') throw new TypeError('sample must be a function');
  finite(position, 'position');
  finite(width, 'width');
  if (width < 0) throw new RangeError('width must be nonnegative');
  if (!Number.isInteger(steps) || steps < 1) throw new RangeError('steps must be a positive integer');
  if (!width) return 0;
  const left = position - width / 2, dx = width / steps;
  let total = 0;
  for (let i = 0; i <= steps; i++) {
    const y = finite(sample(left + i * dx), 'sample result');
    total += y * (i === 0 || i === steps ? 0.5 : 1);
  }
  return total * dx;
}
