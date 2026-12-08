const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => { const p = clamp(x); return clamp(p * p * p * (10 + p * (-15 + 6 * p))); };
const finite = (value, label) => { if (!Number.isFinite(value)) throw new TypeError(`${label} must be finite.`); return value; };

function checkRect(rect, label) {
  if (!rect || typeof rect !== 'object') throw new TypeError(`${label} must be a rectangle.`);
  for (const key of ['x', 'y', 'width', 'height']) finite(rect[key], `${label}.${key}`);
  if (rect.width <= 0 || rect.height <= 0) throw new RangeError(`${label} must have positive width and height.`);
  return rect;
}

export function fitRect(source, region) {
  checkRect(source, 'source'); checkRect(region, 'destination');
  const scale = Math.min(region.width / source.width, region.height / source.height);
  const width = source.width * scale, height = source.height * scale;
  return { x: region.x + (region.width - width) / 2, y: region.y + (region.height - height) / 2, width, height };
}

export function mapAnchor(rect, anchor) {
  checkRect(rect, 'rect');
  if (!anchor || !Number.isFinite(anchor.u) || !Number.isFinite(anchor.v) || anchor.u < 0 || anchor.u > 1 || anchor.v < 0 || anchor.v > 1) {
    throw new RangeError('Anchor u and v must be finite values from zero to one.');
  }
  return { x: rect.x + rect.width * anchor.u, y: rect.y + rect.height * anchor.v };
}

export function handoffState(seconds, options) {
  finite(seconds, 'seconds');
  if (!options || typeof options.id !== 'string' || !options.id.trim()) throw new TypeError('A stable nonempty id is required.');
  const { id, source, destination, start, lift, hold, returnDuration, contextFloor = 0.18, reducedMotion = false } = options;
  checkRect(source, 'source');
  const target = fitRect(source, destination);
  finite(start, 'start'); finite(lift, 'lift'); finite(hold, 'hold'); finite(returnDuration, 'returnDuration'); finite(contextFloor, 'contextFloor');
  if (lift <= 0 || hold < 0 || returnDuration <= 0) throw new RangeError('Lift and return duration must be positive; hold must be nonnegative.');
  if (contextFloor < 0 || contextFloor > 1) throw new RangeError('contextFloor must be between zero and one.');
  if (typeof reducedMotion !== 'boolean') throw new TypeError('reducedMotion must be a boolean.');
  const settled = start + lift, returning = settled + hold, end = returning + returnDuration;
  let phase = 'context', progress = 0;
  if (seconds >= start && seconds < settled) { phase = 'lift'; progress = ease((seconds - start) / lift); }
  else if (seconds >= settled && seconds < returning) { phase = 'detail'; progress = 1; }
  else if (seconds >= returning && seconds < end) { phase = 'return'; progress = 1 - ease((seconds - returning) / returnDuration); }
  if (reducedMotion) progress = phase === 'detail' ? 1 : 0;
  const rect = Object.fromEntries(['x', 'y', 'width', 'height'].map(key => [key, source[key] + (target[key] - source[key]) * progress]));
  const annotationOpacity = phase === 'detail' ? ease((seconds - settled) / 0.24) : 0;
  return { id, phase, progress, rect, target, contextOpacity: 1 - (1 - contextFloor) * progress, originOpacity: 0.32 * progress, annotationOpacity };
}
