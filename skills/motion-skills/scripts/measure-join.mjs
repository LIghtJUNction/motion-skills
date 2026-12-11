// Compare a screen-space landmark at the same instant on both sides of an edit.
// Times are seconds. Positions, radii and their derivatives use frame heights.
function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
  return value;
}

function seconds(value, name) {
  if (finite(value, name) < 0) throw new RangeError(`${name} must be nonnegative.`);
  return value;
}

function atBoundary(pose, name, boundary, fps) {
  const dt = boundary - seconds(pose?.time, `${name}.time`);
  const frames = dt * fps;
  if (Math.abs(frames) > 1 + 1e-7 || (name === 'outgoing' ? frames < -1e-7 : frames > 1e-7)) {
    throw new RangeError(`${name} must be within one frame on its own side of the join.`);
  }
  const v = pose.velocity;
  if (v === undefined && Math.abs(frames) > 1e-7) {
    throw new TypeError(`${name}.velocity is required away from the boundary.`);
  }
  const result = {};
  for (const key of ['x', 'y', 'r']) {
    const speed = v === undefined ? 0 : finite(v?.[key], `${name}.velocity.${key}`);
    result[key] = finite(pose[key], `${name}.${key}`) + dt * speed;
  }
  if (pose.r <= 0 || result.r <= 0) throw new RangeError(`${name} must retain a positive radius.`);
  return result;
}

export function measureJoin({ height, fps, cut, outgoing, incoming, period, pulse, sound, exposure }) {
  if (!Number.isSafeInteger(height) || height <= 0) throw new RangeError('height must be a positive pixel count.');
  if (finite(fps, 'fps') <= 0 || !Number.isFinite(1 / fps)) throw new RangeError('Use a positive fps with a finite frame interval.');
  seconds(cut, 'cut');
  const loop = period !== undefined;
  if (loop && (finite(period, 'period') <= 0 || period !== cut)) {
    throw new RangeError('For a loop, cut must equal its positive period.');
  }
  const start = loop ? 0 : cut;
  const a = atBoundary(outgoing, 'outgoing', cut, fps);
  const b = atBoundary(incoming, 'incoming', start, fps);
  const dxPx = height * (b.x - a.x), dyPx = height * (b.y - a.y);
  const v = outgoing.velocity, w = incoming.velocity;

  // Place events on one clock relative to the cut. A pickup just before a
  // loop ends has a small negative offset when the new cycle begins.
  function offset(time, name) {
    if (time === undefined) return null;
    seconds(time, name);
    if (!loop) return time - cut;
    if (time > period) throw new RangeError(`${name} falls outside the loop.`);
    return time > period / 2 ? time - period : time;
  }
  const beat = offset(pulse, 'pulse'), attack = offset(sound, 'sound');
  let light = null, samplesBeforeCut = null;
  if (exposure !== undefined) {
    if (!Array.isArray(exposure) || !exposure.length) throw new TypeError('Provide an array of exposure times.');
    let first = Infinity, last = -Infinity;
    light = 0;
    samplesBeforeCut = 0;
    for (const time of exposure) {
      // A centered shutter may sample before the cut. At a loop boundary
      // accept either negative preroll or samples wrapped into the last frame.
      finite(time, 'exposure sample');
      const delta = loop && time > period / 2 ? time - period : time - start;
      if ((loop && time > period) || delta * fps < -1 - 1e-7 || delta * fps > 2 + 1e-7) {
        throw new RangeError('Use exposure samples from the first incoming frame.');
      }
      if (delta * fps < -1e-7) samplesBeforeCut++;
      first = Math.min(first, delta);
      last = Math.max(last, delta);
      light += delta / exposure.length;
    }
    if ((last - first) * fps > 1 + 1e-7) throw new RangeError('Use a single frame of exposure samples.');
  }
  const ms = (x, y) => x === null || y === null ? null : 1000 * (x - y);
  const result = {
    dxPx, dyPx, centerPx: Math.hypot(dxPx, dyPx), radiusPx: height * (b.r - a.r),
    velocityPxPerFrame: v && w ? height * Math.hypot(w.x - v.x, w.y - v.y) / fps : null,
    radiusVelocityPxPerFrame: v && w ? height * (w.r - v.r) / fps : null,
    samplesBeforeCut, cutMinusPulseMs: ms(0, beat), exposureMinusCutMs: ms(light, 0),
    exposureMinusPulseMs: ms(light, beat), soundMinusPulseMs: ms(attack, beat),
    soundMinusCutMs: ms(attack, 0), soundMinusExposureMs: ms(attack, light),
  };
  for (const [key, value] of Object.entries(result)) if (value !== null) finite(value, key);
  return result;
}
