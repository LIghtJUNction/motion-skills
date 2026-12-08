const finite = (value, name) => {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
};
const nonnegative = (value, name) => {
  finite(value, name);
  if (value < 0) throw new RangeError(`${name} must be nonnegative`);
  return value;
};
const smoothstep = value => value * value * (3 - 2 * value);

/** Map one presentation clock to the common evidence clock. */
export function sharedEvidenceTime(presentationTime, {
  clipStart = 0, evidenceStart = 0, rate = 1,
} = {}) {
  nonnegative(presentationTime, 'presentationTime');
  nonnegative(clipStart, 'clipStart');
  nonnegative(evidenceStart, 'evidenceStart');
  finite(rate, 'rate');
  if (rate <= 0) throw new RangeError('rate must be positive');
  if (presentationTime < clipStart) return null;
  return finite(evidenceStart + (presentationTime - clipStart) * rate, 'mapped time');
}

/** Preserve discrete observations; expose their timestamp and age. */
export function sampleStep(samples, evidenceTime) {
  nonnegative(evidenceTime, 'evidenceTime');
  if (!Array.isArray(samples)) throw new TypeError('samples must be an array');
  let previous = -Infinity;
  for (const sample of samples) {
    if (!sample || typeof sample !== 'object') throw new TypeError('sample must be an object');
    nonnegative(sample.time, 'sample.time');
    finite(sample.value, 'sample.value');
    if (sample.time <= previous) throw new RangeError('sample times must strictly increase');
    previous = sample.time;
  }
  let low = 0;
  let high = samples.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (samples[mid].time <= evidenceTime) low = mid + 1;
    else high = mid;
  }
  if (low === 0) return null;
  const sample = samples[low - 1];
  return { value: sample.value, observedAt: sample.time, age: evidenceTime - sample.time };
}

/** Animate a completion label without altering the recorded outcome. */
export function completionVisual(presentationTime, completedAt, {
  fadeSeconds = 0.25, dimTo = 0.22,
} = {}) {
  nonnegative(presentationTime, 'presentationTime');
  nonnegative(completedAt, 'completedAt');
  finite(fadeSeconds, 'fadeSeconds');
  finite(dimTo, 'dimTo');
  if (fadeSeconds <= 0) throw new RangeError('fadeSeconds must be positive');
  if (dimTo < 0 || dimTo > 1) throw new RangeError('dimTo must be within [0, 1]');
  const done = presentationTime >= completedAt;
  const phase = Math.min(1, Math.max(0, (presentationTime - completedAt) / fadeSeconds));
  const resultOpacity = smoothstep(phase);
  return { done, resultOpacity, evidenceOpacity: 1 - resultOpacity * (1 - dimTo) };
}
