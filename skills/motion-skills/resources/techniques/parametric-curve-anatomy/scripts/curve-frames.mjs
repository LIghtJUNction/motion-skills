/** Deterministic sampled-curve geometry. No dependencies or renderer globals. */
const EPS = 1e-12;
const TAU = 2 * Math.PI;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => Math.hypot(...a);
const unit = a => {
  const length = norm(a);
  if (!Number.isFinite(length) || length === 0) throw new RangeError('Curve direction is degenerate or outside numeric range.');
  return mul(a, 1 / length);
};

function point(value, index) {
  const p = Array.isArray(value) || ArrayBuffer.isView(value)
    ? Array.from(value)
    : value && [value.x, value.y, value.z];
  if (!p || p.length !== 3 || !p.every(Number.isFinite)) {
    throw new TypeError(`Point ${index} must contain three finite numbers.`);
  }
  return p;
}

function readPoints(points) {
  if (!Array.isArray(points) || points.length < 2) throw new TypeError('Supply at least two 3D points.');
  return points.map(point);
}

function seedNormal(tangent) {
  const axis = [0, 0, 0];
  let least = 0;
  for (let k = 1; k < 3; k++) if (Math.abs(tangent[k]) < Math.abs(tangent[least])) least = k;
  axis[least] = 1;
  return unit(sub(axis, mul(tangent, dot(axis, tangent))));
}

function rotate(v, axis, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c)));
}

function transport(normal, previous, tangent) {
  const axis = cross(previous, tangent);
  const sine = norm(axis);
  const cosine = Math.max(-1, Math.min(1, dot(previous, tangent)));
  // Parallel tangents need no rotation. At an exact reversal the normal is the
  // deterministic half-turn axis; a cusp has no unique smooth frame.
  const moved = sine > EPS ? rotate(normal, mul(axis, 1 / sine), Math.atan2(sine, cosine)) : normal;
  const projected = sub(moved, mul(tangent, dot(moved, tangent)));
  return norm(projected) > EPS ? unit(projected) : seedNormal(tangent);
}

/**
 * Parallel-transport frames at the supplied samples; points are never mutated.
 * Return {points,tangents,normals,binormals,lengths,totalLength,closed}.
 * Points may be [x,y,z], typed triples, or {x,y,z}. Adjacent duplicates are
 * rejected; a repeated endpoint is accepted for a closed path.
 */
export function transportFrames(points, closed = false) {
  if (typeof closed !== 'boolean') throw new TypeError('closed must be boolean.');
  const input = readPoints(points);
  const repeatedEnd = closed && norm(sub(input[0], input.at(-1))) === 0;
  const p = repeatedEnd ? input.slice(0, -1) : input;
  if (p.length < (closed ? 3 : 2)) throw new RangeError('A closed path needs at least three distinct samples.');
  const n = p.length, edges = [], edgeLengths = [];
  for (let i = 0; i < n - (closed ? 0 : 1); i++) {
    const edge = sub(p[(i + 1) % n], p[i]);
    const length = norm(edge);
    if (!Number.isFinite(length) || length === 0) throw new RangeError(`Degenerate segment at sample ${i}.`);
    edges.push(mul(edge, 1 / length));
    edgeLengths.push(length);
  }
  const lengths = [0];
  for (let i = 1; i < n; i++) lengths.push(lengths[i - 1] + edgeLengths[i - 1]);
  const totalLength = edgeLengths.reduce((a, b) => a + b, 0);
  if (!Number.isFinite(totalLength)) throw new RangeError('Curve length is outside numeric range.');
  const tangents = p.map((_, i) => {
    if (!closed && i === 0) return edges[0].slice();
    if (!closed && i === n - 1) return edges.at(-1).slice();
    const previous = edges[(i - 1 + edges.length) % edges.length];
    const next = edges[i % edges.length];
    const average = add(previous, next);
    return norm(average) > EPS ? unit(average) : next.slice();
  });
  const normals = [seedNormal(tangents[0])];
  for (let i = 1; i < n; i++) normals.push(transport(normals[i - 1], tangents[i - 1], tangents[i]));
  if (closed) {
    const endNormal = transport(normals.at(-1), tangents.at(-1), tangents[0]);
    const correction = Math.atan2(dot(tangents[0], cross(endNormal, normals[0])), dot(endNormal, normals[0]));
    for (let i = 1; i < n; i++) normals[i] = unit(rotate(normals[i], tangents[i], correction * lengths[i] / totalLength));
  }
  const binormals = normals.map((normal, i) => unit(cross(tangents[i], normal)));
  if (repeatedEnd) {
    p.push(p[0].slice());
    tangents.push(tangents[0].slice());
    normals.push(normals[0].slice());
    binormals.push(binormals[0].slice());
    lengths.push(totalLength);
  }
  return {points: p, tangents, normals, binormals, lengths, totalLength, closed};
}

/**
 * Build an indexed two-edge ribbon. Width is in path units; twist is total
 * radians over arc length. A repeated endpoint selects closed-frame transport.
 * Closed seams align for integer full turns; other twists intentionally leave
 * unmatched edges. Return Float32Array positions/normals and Uint32Array indices.
 */
export function ribbonBuffers(points, width = 0.3, twist = 0) {
  if (!Number.isFinite(width) || width <= 0) throw new RangeError('width must be finite and positive.');
  if (!Number.isFinite(twist)) throw new TypeError('twist must be finite.');
  const p = readPoints(points);
  const closed = p.length > 3 && norm(sub(p[0], p.at(-1))) === 0;
  const frames = transportFrames(p, closed);
  const count = p.length, positions = new Float32Array(count * 6);
  const normals = new Float32Array(count * 6), indices = new Uint32Array((count - 1) * 6);
  for (let i = 0; i < count; i++) {
    const angle = twist * frames.lengths[i] / frames.totalLength;
    const side = rotate(frames.normals[i], frames.tangents[i], angle);
    positions.set(sub(p[i], mul(side, width / 2)), i * 6);
    positions.set(add(p[i], mul(side, width / 2)), i * 6 + 3);
    if (i < count - 1) {
      const a = i * 2;
      indices.set([a, a + 2, a + 1, a + 1, a + 2, a + 3], i * 6);
    }
  }
  if (!positions.every(Number.isFinite)) throw new RangeError('Geometry exceeds Float32 coordinate range.');
  // Use the actual triangle normals so a twisted strip shades consistently.
  const sums = new Float64Array(normals.length);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
    const ab = sub(positions.subarray(b, b + 3), positions.subarray(a, a + 3));
    const ac = sub(positions.subarray(c, c + 3), positions.subarray(a, a + 3));
    const face = cross(ab, ac);
    for (const start of [a, b, c]) for (let k = 0; k < 3; k++) sums[start + k] += face[k];
  }
  if (closed && Math.abs(twist / TAU - Math.round(twist / TAU)) < 1e-10) {
    for (let side = 0; side < 2; side++) for (let k = 0; k < 3; k++) {
      const a = side * 3 + k, b = (count - 1) * 6 + side * 3 + k;
      sums[a] = sums[b] = sums[a] + sums[b];
    }
  }
  for (let i = 0; i < count * 2; i++) {
    const s = Array.from(sums.subarray(i * 3, i * 3 + 3));
    const fallback = frames.binormals[Math.floor(i / 2)];
    normals.set(norm(s) > 0 ? unit(s) : fallback, i * 3);
  }
  return {positions, normals, indices};
}

/** Sample a cubic Bézier at segments + 1 deterministic parameter values. */
export function sampleCubicBezier(a, b, c, d, segments = 64) {
  if (!Number.isInteger(segments) || segments < 1 || segments > 1000000) throw new RangeError('segments must be an integer from 1 to 1000000.');
  const controls = [a, b, c, d].map(point);
  return Array.from({length: segments + 1}, (_, i) => {
    const t = i / segments, u = 1 - t;
    const weights = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
    return [0, 1, 2].map(k => controls.reduce((sum, p, j) => sum + p[k] * weights[j], 0));
  });
}
