/** Pure camera geometry. World coordinates share one unit; time is in seconds. */
function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
}
function positive(value, name) {
  finite(value, name);
  if (value <= 0) throw new RangeError(`${name} must be positive`);
  return value;
}
function rectangle(value, name) {
  if (!value || typeof value !== 'object') throw new TypeError(`${name} must be a rectangle`);
  return {
    x: finite(value.x ?? 0, `${name}.x`),
    y: finite(value.y ?? 0, `${name}.y`),
    width: positive(value.width, `${name}.width`),
    height: positive(value.height, `${name}.height`),
  };
}
function checkedCamera(value, name) {
  if (!value || typeof value !== 'object') throw new TypeError(`${name} must be a camera`);
  return {
    x: finite(value.x, `${name}.x`),
    y: finite(value.y, `${name}.y`),
    scale: positive(value.scale, `${name}.scale`),
    focusId: value.focusId ?? null,
  };
}
const clamp = value => Math.max(0, Math.min(1, value));
const smoother = value => value * value * value * (value * (value * 6 - 15) + 10);

export function fitBounds(bounds, viewport, { padding = 0.12, maxScale = Infinity, focusId = null } = {}) {
  const b = rectangle(bounds, 'bounds');
  const v = rectangle(viewport, 'viewport');
  finite(padding, 'padding');
  if (padding < 0 || padding >= 0.5) throw new RangeError('padding must be in [0, 0.5)');
  if (!(maxScale > 0) || (maxScale !== Infinity && !Number.isFinite(maxScale))) {
    throw new RangeError('maxScale must be positive or Infinity');
  }
  const scale = Math.min(v.width * (1 - 2 * padding) / b.width,
    v.height * (1 - 2 * padding) / b.height, maxScale);
  return checkedCamera({ x: b.x + b.width / 2, y: b.y + b.height / 2, scale, focusId }, 'fittedCamera');
}

export function cameraAt(time, { start, duration, from, to, reducedMotion = false }) {
  finite(time, 'time');
  finite(start, 'start');
  finite(duration, 'duration');
  if (duration < 0) throw new RangeError('duration must not be negative');
  const a = checkedCamera(from, 'from');
  const b = checkedCamera(to, 'to');
  const progress = time < start ? 0 : (reducedMotion || duration === 0 ? 1 : clamp((time - start) / duration));
  const eased = smoother(progress);
  const exact = progress === 0 ? a : progress === 1 ? b : null;
  const camera = checkedCamera({
    x: exact ? exact.x : a.x * (1 - eased) + b.x * eased,
    y: exact ? exact.y : a.y * (1 - eased) + b.y * eased,
    scale: exact ? exact.scale : Math.exp(Math.log(a.scale) * (1 - eased) + Math.log(b.scale) * eased),
    focusId: progress === 1 ? b.focusId : a.focusId,
  }, 'interpolatedCamera');
  return {
    ...camera,
    targetFocusId: b.focusId,
    progress,
    settled: progress === 0 || progress === 1,
  };
}

export function projectPoint(point, camera, viewport) {
  if (!point || typeof point !== 'object') throw new TypeError('point must have x and y');
  const x = finite(point.x, 'point.x');
  const y = finite(point.y, 'point.y');
  const c = checkedCamera(camera, 'camera');
  const v = rectangle(viewport, 'viewport');
  return {
    x: finite(v.x + v.width / 2 + (x - c.x) * c.scale, 'screenPoint.x'),
    y: finite(v.y + v.height / 2 + (y - c.y) * c.scale, 'screenPoint.y'),
  };
}
