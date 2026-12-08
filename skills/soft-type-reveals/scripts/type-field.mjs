// Deterministic coordinates and time samples for shaped text material.
// The caller owns font shaping, the original texture, compositing and the camera.
const finite = (value, name) => {
  if (!Number.isFinite(value)) throw new TypeError(name + ' must be finite');
  return value;
};
const smooth = value => value * value * (3 - 2 * value);

export function disturbanceEnvelope(seconds, { start, attackEnd, releaseStart, end }) {
  for (const [name, value] of Object.entries({ seconds, start, attackEnd, releaseStart, end })) finite(value, name);
  if (!(start < attackEnd && attackEnd <= releaseStart && releaseStart < end)) {
    throw new RangeError('Require start < attackEnd <= releaseStart < end');
  }
  if (seconds <= start || seconds >= end) return 0;
  if (seconds < attackEnd) return smooth((seconds - start) / (attackEnd - start));
  if (seconds <= releaseStart) return 1;
  return 1 - smooth((seconds - releaseStart) / (end - releaseStart));
}

// Return no layers before since; otherwise oldest first and one solid present.
// "count" counts historical layers.
// poseAt must be a pure function of seconds and return a fresh or immutable pose.
export function outlineEchoes(seconds, poseAt, {
  count = 12, delay = 0.025, decay = 0.85, since = -Infinity
} = {}) {
  finite(seconds, 'seconds');
  if (typeof poseAt !== 'function') throw new TypeError('poseAt must be a function');
  if (!Number.isInteger(count) || count < 0 || count > 128) throw new RangeError('count must be an integer from 0 to 128');
  if (!(Number.isFinite(delay) && delay > 0)) throw new RangeError('delay must be positive seconds');
  if (!(Number.isFinite(decay) && decay >= 0 && decay <= 1)) throw new RangeError('decay must be in [0, 1]');
  if (!(Number.isFinite(since) || since === -Infinity)) throw new RangeError('since must be finite or -Infinity');
  const layers = [];
  for (let age = count; age >= 0; age--) {
    const time = seconds - age * delay;
    if (time < since) continue;
    layers.push({ time, age, outline: age > 0, opacity: decay ** age, pose: poseAt(time) });
  }
  return layers;
}

// Inject into a fragment shader. No uniforms, renderer imports or frame history.
// All p/center/radius/size/feather/pitch/amplitude values use ONE isotropic
// coordinate system, normally source-texture pixels. Angles use radians.
// These are inverse sampling maps: sample the ORIGINAL source at their result.
// Apply the event envelope to angle/strength/amplitude before calling.
export const TYPE_FIELD_GLSL = `
float mtDiskWeight(vec2 p, vec2 center, float radius) {
  float r = length(p - center) / max(radius, 0.000001);
  return 1.0 - smoothstep(0.0, 1.0, r);
}

float mtBoxWeight(vec2 p, vec2 origin, vec2 size, float feather) {
  vec2 d = min(p - origin, origin + size - p);
  return smoothstep(0.0, max(feather, 0.000001), min(d.x, d.y));
}

vec2 mtTwist(vec2 p, vec2 center, float radius, float angle) {
  float a = angle * mtDiskWeight(p, center, radius);
  float c = cos(a), s = sin(a);
  vec2 q = p - center;
  return center + vec2(c * q.x - s * q.y, s * q.x + c * q.y);
}

vec2 mtLens(vec2 p, vec2 center, float radius, float strength) {
  return p - (p - center) * strength * mtDiskWeight(p, center, radius);
}

vec2 mtRibs(vec2 p, vec2 origin, vec2 size, float feather,
            float pitch, float amplitude, float phase) {
  float cycle = 6.283185307179586 * (p.x - origin.x) / max(pitch, 0.000001);
  float shift = amplitude * sin(cycle + phase) * mtBoxWeight(p, origin, size, feather);
  return p + vec2(shift, 0.0);
}

vec2 mtBands(vec2 p, float originY, float pitch, float amplitude,
             float seconds, float angularSpeed, float seed) {
  float band = floor((p.y - originY) / max(pitch, 0.000001));
  float phase = band * 2.39996323 + seed;
  float signal = sin(seconds * angularSpeed + phase)
               * (0.65 + 0.35 * sin(band * 1.71 + seed));
  return p + vec2(amplitude * signal, 0.0);
}
`;
