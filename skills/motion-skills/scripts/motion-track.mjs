// One scalar channel. Key times are absolute seconds, so scrubbing, subframes
// and non-integer frame rates follow the same path without integration state.
export function motionTrack(keys) {
  if (!Array.isArray(keys) || keys.length < 2) throw new Error('Provide at least two [seconds, value] keys.');
  const times = [], values = [], spans = [], slopes = [], tangents = new Float64Array(keys.length);
  for (const key of keys) {
    if (!Array.isArray(key) || key.length !== 2 || !Number.isFinite(key[0]) || !Number.isFinite(key[1])) {
      throw new Error('Each key must contain finite seconds and value.');
    }
    const [t, value] = key;
    if (times.length) {
      const span = t - times.at(-1), slope = (value - values.at(-1)) / span;
      if (!(span > 0) || !Number.isFinite(span) || !Number.isFinite(slope)) {
        throw new Error('Key times must increase strictly with finite spans and slopes.');
      }
      spans.push(span);
      slopes.push(slope);
    }
    times.push(t);
    values.push(value);
  }

  // Monotone cubic Hermite interpolation. A shared, time-weighted harmonic
  // mean carries speed through a waypoint. Stops and reversals stay at rest.
  for (let i = 1; i < times.length - 1; i++) {
    const a = slopes[i - 1], b = slopes[i];
    if (a && b && Math.sign(a) === Math.sign(b)) {
      const left = 2 * spans[i] + spans[i - 1], right = spans[i] + 2 * spans[i - 1];
      tangents[i] = (left + right) / (left / a + right / b);
    }
  }
  return seconds => {
    if (!Number.isFinite(seconds)) throw new Error('Sample time must be finite.');
    if (seconds <= times[0]) return { value: values[0], velocity: 0 };
    if (seconds >= times.at(-1)) return { value: values.at(-1), velocity: 0 };
    let i = 0, hi = times.length - 1;
    while (hi - i > 1) {
      const mid = Math.floor((i + hi) / 2);
      if (times[mid] <= seconds) i = mid;
      else hi = mid;
    }
    const u = (seconds - times[i]) / spans[i];
    const a = tangents[i], b = tangents[i + 1];
    const c = 3 * slopes[i] - 2 * a - b, d = a + b - 2 * slopes[i];
    return {
      value: values[i] + spans[i] * u * (a + u * (c + u * d)),
      velocity: a + u * (2 * c + 3 * u * d),
    };
  };
}
