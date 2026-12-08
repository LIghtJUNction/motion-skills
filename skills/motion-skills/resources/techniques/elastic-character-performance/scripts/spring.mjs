const TAU = 2 * Math.PI;

function sinc(value) {
  if (Math.abs(value) < 1e-4) {
    const square = value * value;
    return 1 - square / 6 + square * square / 120;
  }
  return Math.sin(value) / value;
}

/**
 * Sample x'' + 2*zeta*omega*x' + omega^2*(x-target) = 0.
 * Time is elapsed seconds; frequency is natural frequency in cycles/second.
 * Initial velocity uses the same position units per second as the output.
 * Every call evaluates the same initial state without accumulating frames.
 */
export function sampleSpring({
  time,
  frequency,
  dampingRatio,
  initial,
  target,
  velocity = 0,
} = {}) {
  for (const [name, value] of Object.entries({
    time, frequency, dampingRatio, initial, target, velocity,
  })) {
    if (!Number.isFinite(value)) {
      throw new TypeError(`${name} must be a finite number`);
    }
  }
  if (frequency <= 0) throw new RangeError('frequency must be positive');
  if (dampingRatio < 0) throw new RangeError('dampingRatio must be nonnegative');

  const omega = TAU * frequency;
  const elapsed = Math.max(0, time);
  const phaseTime = omega * elapsed;
  const displacement = initial - target;
  if (![omega, phaseTime, displacement].every(Number.isFinite)) {
    throw new RangeError('spring parameters exceed the numeric range');
  }
  if (elapsed === 0) return { position: initial, velocity };

  // Matrix coefficients act on displacement and initial velocity. Keeping
  // the sine/sinh term dimensionless avoids subtracting nearly equal roots.
  let positionFactor;
  let velocityFactor;
  let response;
  if (dampingRatio <= 1) {
    const oscillation = Math.sqrt((1 - dampingRatio) * (1 + dampingRatio));
    const angle = oscillation * phaseTime;
    const envelope = Math.exp(-dampingRatio * phaseTime);
    const cosine = envelope * Math.cos(angle);
    response = phaseTime * envelope * sinc(angle);
    positionFactor = cosine + dampingRatio * response;
    velocityFactor = cosine - dampingRatio * response;
  } else {
    // Separate square roots avoid squaring a large damping ratio. The
    // reciprocal slow root avoids zeta - sqrt(zeta^2 - 1) cancellation.
    const root = Math.sqrt(dampingRatio - 1) * Math.sqrt(dampingRatio + 1);
    const slow = (1 / dampingRatio) / (1 + root / dampingRatio);
    const envelope = Math.exp(-phaseTime * slow);
    const rootSeparation = 2 * (root * phaseTime);
    const decayDifference = -Math.expm1(-rootSeparation);
    response = rootSeparation < 1e-4
      ? envelope * phaseTime * (rootSeparation === 0 ? 1 : decayDifference / rootSeparation)
      : envelope * decayDifference * (0.5 / root);
    positionFactor = envelope + slow * response;
    velocityFactor = envelope * Math.exp(-rootSeparation) - slow * response;
  }

  const result = {
    position: target + displacement * positionFactor + velocity * (response / omega),
    velocity: velocity * velocityFactor - displacement * (omega * response),
  };
  if (!Object.values(result).every(Number.isFinite)) {
    throw new RangeError('spring state exceeds the numeric range');
  }
  return result;
}
