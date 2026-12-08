// Rigid transforms, authored contact targets and two-bone position IK.
// All lengths share the caller's scene unit. Time is in seconds.
const EPS = 1e-10;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, s) => a.map(v => v * s);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const norm = a => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function finite(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
  return value;
}

function vector(value, length, name) {
  if (!Array.isArray(value) || value.length !== length) throw new TypeError(`${name} must have ${length} components.`);
  return value.map((v, i) => finite(v, `${name}[${i}]`));
}

function unit(value, name) {
  const v = vector(value, 3, name), n = norm(v);
  if (!(n > EPS)) throw new RangeError(`${name} must be nonzero.`);
  return scale(v, 1 / n);
}

function multiply(a, b) {
  const av = a.slice(0, 3), bv = b.slice(0, 3);
  return [...add(add(scale(bv, a[3]), scale(av, b[3])), cross(av, bv)), a[3] * b[3] - dot(av, bv)];
}

function rotate(q, v) {
  const t = scale(cross(q.slice(0, 3), v), 2);
  return add(add(v, scale(t, q[3])), cross(q.slice(0, 3), t));
}

/** Construct a rigid pose; quaternion order is [x,y,z,w]. No scale or shear. */
export function rigid(position = [0, 0, 0], rotation = [0, 0, 0, 1]) {
  const p = vector(position, 3, 'position'), q = vector(rotation, 4, 'rotation');
  const n = norm(q);
  if (!(n > EPS) || !Number.isFinite(n)) throw new RangeError('rotation must be a nonzero finite quaternion.');
  return { position: p, rotation: scale(q, 1 / n) };
}

function pose(value) {
  if (!value || typeof value !== 'object') throw new TypeError('A rigid pose is required.');
  if (!Array.isArray(value.position) || !Array.isArray(value.rotation)) throw new TypeError('A rigid pose requires position and rotation arrays.');
  return rigid(value.position, value.rotation);
}

/** Apply parent after local. */
export function compose(parent, local) {
  const a = pose(parent), b = pose(local);
  return rigid(add(a.position, rotate(a.rotation, b.position)), multiply(a.rotation, b.rotation));
}

export function inverse(value) {
  const p = pose(value), q = [...scale(p.rotation.slice(0, 3), -1), p.rotation[3]];
  return rigid(rotate(q, scale(p.position, -1)), q);
}

export function transformPoint(value, point) {
  const p = pose(value);
  return add(p.position, rotate(p.rotation, vector(point, 3, 'point')));
}

/** Evaluate a locked contact in the moving support's local frame. */
export function supportTarget(supportAt, localPoint, seconds) {
  if (typeof supportAt !== 'function') throw new TypeError('supportAt must be a function of seconds.');
  finite(seconds, 'seconds');
  return transformPoint(supportAt(seconds), localPoint);
}

/** Capture once at the attachment event, using both world poses at that time. */
export function captureAttachment(worldPose, parentPose) {
  return compose(inverse(parentPose), worldPose);
}

/** At release, retain this returned world pose before evaluating a new owner. */
export function attachedPose(parentPose, binding) {
  return compose(parentPose, binding);
}

function projectedDirection(candidate, axis) {
  return sub(candidate, scale(axis, dot(candidate, axis)));
}

/**
 * Position-only two-bone IK. `pole` is a world point; hints are world directions.
 * Keep an authored pole away from the aim axis for continuous animation.
 */
export function twoBoneIK({ root, target, pole, upper, lower, bendHint = [0, 1, 0], aimHint = [1, 0, 0] }) {
  root = vector(root, 3, 'root');
  target = vector(target, 3, 'target');
  pole = vector(pole, 3, 'pole');
  bendHint = unit(bendHint, 'bendHint');
  aimHint = unit(aimHint, 'aimHint');
  if (!(finite(upper, 'upper') > 0) || !(finite(lower, 'lower') > 0)) throw new RangeError('Bone lengths must be positive.');
  const delta = sub(target, root), distance = norm(delta);
  const axis = distance > EPS ? scale(delta, 1 / distance) : aimHint;
  const minimum = Math.abs(upper - lower), maximum = upper + lower;
  const reachedDistance = Math.min(maximum, Math.max(minimum, distance));
  let bend = projectedDirection(sub(pole, root), axis), usedFallback = false;
  if (norm(bend) <= EPS) {
    bend = projectedDirection(bendHint, axis);
    usedFallback = true;
  }
  if (norm(bend) <= EPS) {
    const leastAligned = axis.map(Math.abs).indexOf(Math.min(...axis.map(Math.abs)));
    bend = projectedDirection([0, 1, 2].map(i => i === leastAligned ? 1 : 0), axis);
  }
  bend = scale(bend, 1 / norm(bend));
  // Equal-length limbs can fold back to the root without dividing by zero.
  const along = reachedDistance <= EPS ? 0 : (upper ** 2 - lower ** 2 + reachedDistance ** 2) / (2 * reachedDistance);
  const height = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
  const joint = add(root, add(scale(axis, along), scale(bend, height)));
  const end = add(root, scale(axis, reachedDistance));
  const error = norm(sub(target, end));
  return {
    joint, end, reachable: distance >= minimum && distance <= maximum,
    targetDistance: distance, reachedDistance, error,
    bendDirection: bend, bendNormal: cross(axis, bend), usedFallback,
  };
}

/**
 * Measure a single contact interval. Each sample supplies actualWorld,
 * targetLocal, support (world pose), and a strictly increasing time in seconds.
 * Thresholds are optional and expressed in the same scene length unit.
 */
export function measureContact(samples, options = {}) {
  if (!Array.isArray(samples) || samples.length === 0) throw new TypeError('At least one contact sample is required.');
  const normal = unit(options.normalLocal ?? [0, 1, 0], 'normalLocal');
  const thresholds = ['maxPositionError', 'maxGap', 'maxPenetration', 'maxSlip'];
  for (const key of thresholds) {
    if (options[key] !== undefined && finite(options[key], key) < 0) throw new RangeError(`${key} must be nonnegative.`);
  }
  let previous = null, totalSlip = 0;
  const frames = samples.map((sample, index) => {
    const time = finite(sample.time, `samples[${index}].time`);
    if (previous && time <= previous.time) throw new RangeError('Contact sample times must strictly increase.');
    const actualLocal = transformPoint(inverse(sample.support), sample.actualWorld);
    const targetLocal = vector(sample.targetLocal, 3, 'targetLocal');
    const errorLocal = sub(actualLocal, targetLocal), signedGap = dot(errorLocal, normal);
    const tangent = sub(errorLocal, scale(normal, signedGap));
    const stepSlip = previous ? norm(sub(tangent, previous.tangent)) : 0;
    const slipSpeed = previous ? stepSlip / (time - previous.time) : 0;
    totalSlip += stepSlip;
    const frame = {
      time, actualLocal, targetLocal, errorLocal, positionError: norm(errorLocal),
      signedGap, gap: Math.max(0, signedGap), penetration: Math.max(0, -signedGap),
      tangentError: norm(tangent), stepSlip, slipSpeed,
    };
    previous = { time, tangent };
    return frame;
  });
  const peak = key => Math.max(...frames.map(frame => frame[key]));
  const summary = {
    maxPositionError: peak('positionError'), maxGap: peak('gap'), maxPenetration: peak('penetration'),
    maxTangentError: peak('tangentError'), totalSlip, maxSlipSpeed: peak('slipSpeed'),
  };
  const checks = {};
  for (const key of thresholds) {
    if (options[key] === undefined) continue;
    const actual = key === 'maxSlip' ? summary.totalSlip : summary[key];
    checks[key] = { actual, limit: options[key], pass: actual <= options[key] };
  }
  return {
    frames, summary, checks,
    withinTolerances: Object.keys(checks).length ? Object.values(checks).every(check => check.pass) : null,
  };
}
