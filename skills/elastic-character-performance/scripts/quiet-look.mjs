// Single-axis acting offsets in degrees. Depths are positive distances along
// the camera's optical axis, measured again at each sample (in metres).
function ramp(name, interval) {
  if (!Array.isArray(interval) || interval.length !== 2 ||
      !Number.isFinite(interval[0]) || !Number.isFinite(interval[1]) || interval[0] >= interval[1]) {
    throw new RangeError(`${name} requires [start, end] in seconds with start < end`);
  }
  const [start, end] = interval;
  return time => {
    const u = Math.max(0, Math.min(1, (time - start) / (end - start)));
    return u * u * u * (10 + u * (-15 + 6 * u));
  };
}

function depth(value) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError('Depth must be positive and finite');
  return value;
}

/**
 * Time a look toward a new direction. Angles are changes from the entry
 * pose. Use the same signed axis for world gaze, head and eye joint.
 * Omit focus to stay on the eyes, reframe to keep the camera still.
 */
export function quietLook({ gaze, head, gazeDeg, headDeg, focus, reframe }) {
  const look = ramp('gaze', gaze);
  const turn = ramp('head', head);
  const rack = focus === undefined ? null : ramp('focus', focus);
  const move = reframe === undefined ? null : ramp('reframe', reframe);
  if (![gazeDeg, headDeg].every(Number.isFinite)) throw new TypeError('Angles must be finite');
  if (head[0] <= gaze[0] || head[1] < gaze[1]) {
    throw new RangeError('Head must follow the gaze');
  }

  return (seconds, eyeDepthM, sceneDepthM) => {
    if (!Number.isFinite(seconds)) throw new TypeError('Time must be finite');
    const headAngle = headDeg * turn(seconds);
    const gazeAngle = gazeDeg * look(seconds);
    const eye = depth(eyeDepthM);
    const mix = rack ? rack(seconds) : 1;
    // Interpolate optical power so a distant starting plane does not
    // concentrate almost the entire pull at the near end.
    const focusM = mix === 1 ? eye : 1 / ((1 - mix) / depth(sceneDepthM) + mix / eye);
    return {
      headDeg: headAngle,
      eyeLocalDeg: gazeAngle - headAngle,
      focusM,
      reframe: move ? move(seconds) : 0,
    };
  };
}
