const TAU = 2 * Math.PI;
const finite = (value, name) => {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
};
const nonnegative = (value, name) => {
  finite(value, name);
  if (value < 0) throw new RangeError(`${name} must be nonnegative`);
  return value;
};
const smoothstep = value => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

/** Evaluate every panel from one immutable periodic input, without integration. */
export function sampleParameterGrid(seconds, { period, phase = 0, panels } = {}) {
  nonnegative(seconds, 'seconds');
  finite(period, 'period');
  if (period <= 0) throw new RangeError('period must be positive');
  finite(phase, 'phase');
  if (!Array.isArray(panels) || !panels.length) throw new TypeError('panels must be a nonempty array');
  const ids = new Set();
  for (const panel of panels) {
    if (!panel || typeof panel.id !== 'string' || !panel.id.trim()) throw new TypeError('panel.id must be a nonempty string');
    if (ids.has(panel.id)) throw new RangeError(`Duplicate panel id: ${panel.id}`);
    if (typeof panel.evaluate !== 'function') throw new TypeError(`Panel ${panel.id} needs evaluate(input)`);
    ids.add(panel.id);
  }
  // Reduce before multiplying so large finite clock/phase values stay finite.
  let theta = ((seconds % period) / period * TAU + phase % TAU) % TAU;
  if (theta < 0) theta += TAU;
  if (theta >= TAU) theta = 0;
  if (Object.is(theta, -0)) theta = 0;
  const input = Object.freeze({ seconds, period, theta, sin: Math.sin(theta), cos: Math.cos(theta) });
  const values = panels.map(({ id, evaluate }) => Object.freeze({ id, value: evaluate(input) }));
  return Object.freeze({ input, panels: Object.freeze(values) });
}

/** Decorate attention without changing a panel's clock or evaluated state. */
export function focusOpacity(seconds, { start, end, fadeSeconds = 0.3, dimTo = 0.25 } = {}) {
  nonnegative(seconds, 'seconds');
  nonnegative(start, 'start');
  nonnegative(end, 'end');
  if (end <= start) throw new RangeError('end must be greater than start');
  finite(fadeSeconds, 'fadeSeconds');
  if (fadeSeconds <= 0) throw new RangeError('fadeSeconds must be positive');
  finite(dimTo, 'dimTo');
  if (dimTo < 0 || dimTo > 1) throw new RangeError('dimTo must be within [0, 1]');
  // The interval [start, end] is the fully focused reading hold. Fade outside it.
  const weight = Math.min(smoothstep((seconds - start + fadeSeconds) / fadeSeconds),
    smoothstep((end + fadeSeconds - seconds) / fadeSeconds));
  return dimTo + (1 - dimTo) * weight;
}
