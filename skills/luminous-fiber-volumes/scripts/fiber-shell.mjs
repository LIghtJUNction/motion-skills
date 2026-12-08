/** Deterministic surface fibers. Coordinates use one caller-defined world unit. */
const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function finite(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
  return value;
}

function integer(value, name, min, max) {
  finite(value, name);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer from ${min} to ${max}`);
  }
  return value;
}

// Integer mixing gives every strand its own stable parameters; no shared RNG state.
function unitHash(seed, index, lane) {
  let h = (seed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(lane + 1, 0x85ebca77)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Build closed, warped great-circle fibers on a sphere or ellipsoid.
 * `elongation` is either a positive Y scale or positive [X, Y, Z] scales.
 * Return non-indexed line segments, neutral linear RGB weights, stable IDs and U.
 * Use positions/colors with a line-segment renderer; tint is the caller's choice.
 */
export function buildFiberShell({
  seed = 41,
  strands = 192,
  samples = 96,
  radius = 1,
  elongation = 1.35,
} = {}) {
  if (!Number.isSafeInteger(seed)) throw new TypeError('seed must be a safe integer');
  seed >>>= 0;
  integer(strands, 'strands', 1, 4096);
  integer(samples, 'samples', 32, 2048);
  finite(radius, 'radius');
  if (radius <= 0) throw new RangeError('radius must be greater than zero');
  const scales = Array.isArray(elongation) ? [...elongation] : [1, elongation, 1];
  if (scales.length !== 3) throw new TypeError('elongation must be a number or three scales');
  for (let i = 0; i < 3; i++) {
    finite(scales[i], `elongation[${i}]`);
    if (scales[i] <= 0) throw new RangeError('elongation scales must be greater than zero');
  }
  const axes = scales.map(scale => radius * scale);
  // Keep the Float32 result representable and useful to a renderer.
  if (axes.some(axis => !Number.isFinite(axis) || axis < 1e-20 || axis > 1e20)) {
    throw new RangeError('ellipsoid axes must be between 1e-20 and 1e20 world units');
  }
  const segmentCount = strands * samples;
  if (segmentCount > 500000) throw new RangeError('strands × samples must not exceed 500000');
  const vertexCount = segmentCount * 2;
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const strandIds = new Uint32Array(vertexCount);
  const sampleU = new Float32Array(vertexCount);
  const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const rotation = TAU * unitHash(seed, 0, 7);
  let vertex = 0;

  for (let strand = 0; strand < strands; strand++) {
    // Fibonacci-distributed plane normals avoid polar clumps and random clouds.
    const ny = 1 - 2 * (strand + 0.5) / strands;
    const ring = Math.sqrt(Math.max(0, 1 - ny * ny));
    const azimuth = strand * GOLDEN_ANGLE + rotation;
    const n = [ring * Math.cos(azimuth), ny, ring * Math.sin(azimuth)];
    const ref = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const a = [ref[1] * n[2] - ref[2] * n[1], ref[2] * n[0] - ref[0] * n[2], ref[0] * n[1] - ref[1] * n[0]];
    const aLength = Math.hypot(...a);
    for (let j = 0; j < 3; j++) a[j] /= aLength;
    const b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]];
    const phase = TAU * unitHash(seed, strand, 0);
    const phase2 = TAU * unitHash(seed, strand, 1);
    const phase3 = TAU * unitHash(seed, strand, 2);
    const weight = 0.48 + 0.46 * unitHash(seed, strand, 3);
    const warp = 0.08 + 0.08 * unitHash(seed, strand, 4);

    function pointAt(u) {
      const angle = TAU * u + phase;
      // Three periodic scales change strand direction while retaining a closed path.
      const lift = warp * Math.sin(3 * angle + phase2)
        + 0.035 * Math.sin(7 * angle + phase3)
        + 0.012 * Math.sin(13 * angle + phase2 - phase3);
      const invLength = 1 / Math.sqrt(1 + lift * lift);
      const x = Math.cos(angle) * invLength;
      const y = Math.sin(angle) * invLength;
      const z = lift * invLength;
      return [
        axes[0] * (a[0] * x + b[0] * y + n[0] * z),
        axes[1] * (a[1] * x + b[1] * y + n[1] * z),
        axes[2] * (a[2] * x + b[2] * y + n[2] * z),
      ];
    }

    const first = pointAt(0);
    let previous = first;
    for (let sample = 0; sample < samples; sample++) {
      // Reuse the first point for the final endpoint, giving exact Float32 closure.
      const next = sample === samples - 1 ? first : pointAt((sample + 1) / samples);
      for (let end = 0; end < 2; end++) {
        const point = end === 0 ? previous : next;
        const u = (sample + end) / samples;
        const shade = weight * (0.96 + 0.04 * Math.cos(TAU * 3 * u + phase2));
        for (let axis = 0; axis < 3; axis++) {
          const index = vertex * 3 + axis;
          positions[index] = point[axis];
          colors[index] = shade;
          bounds.min[axis] = Math.min(bounds.min[axis], positions[index]);
          bounds.max[axis] = Math.max(bounds.max[axis], positions[index]);
        }
        strandIds[vertex] = strand;
        sampleU[vertex] = u;
        vertex++;
      }
      previous = next;
    }
  }

  return { positions, colors, strandIds, sampleU, seed, strands, samples, axes, segmentCount, vertexCount, bounds };
}

/** A compact, non-repeating 0→1→0 light envelope; time arguments are seconds. */
export function phaseOffsetPulse(time, delay = 0, duration = 1) {
  finite(time, 'time');
  finite(delay, 'delay');
  finite(duration, 'duration');
  if (duration <= 0) throw new RangeError('duration must be greater than zero');
  const u = (time - delay) / duration;
  if (u <= 0 || u >= 1) return 0;
  const amplitude = Math.sin(Math.PI * u);
  return amplitude * amplitude;
}
