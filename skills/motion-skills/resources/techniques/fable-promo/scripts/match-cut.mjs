/** Content-neutral timing and registration; caller owns every shot and subject. */
const finite = (value, name) => {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
  return value;
};
const point = (value, name) => {
  if (!Array.isArray(value) || value.length !== 2) throw new TypeError(`${name} must be [x, y].`);
  value.forEach((item, index) => finite(item, `${name}[${index}]`));
  return value;
};

export function shotAt(time, shots) {
  finite(time, 'time');
  if (!Array.isArray(shots) || !shots.length) throw new TypeError('shots must be a nonempty authored sequence.');
  const ids = new Set();
  for (let i = 0; i < shots.length; i++) {
    const shot = shots[i];
    if (!shot || typeof shot.id !== 'string' || !shot.id.trim() || ids.has(shot.id)) {
      throw new TypeError('Each shot must have a unique nonempty id.');
    }
    ids.add(shot.id);
    finite(shot.start, 'shot.start'); finite(shot.end, 'shot.end');
    if (shot.end <= shot.start) throw new RangeError('Each shot must have positive duration.');
    if (i && (shot.start <= shots[i - 1].start || Math.abs(shot.start - shots[i - 1].end) > 1e-9)) {
      throw new RangeError('Authored shots must be contiguous and ordered.');
    }
  }
  // An accepted rounding difference must not leave two competing cut times.
  // The incoming start owns each shared boundary, including progress below.
  const endAt = index => index + 1 < shots.length ? shots[index + 1].start : shots[index].end;
  const index = shots.findIndex((shot, index) => time >= shot.start && time < endAt(index));
  if (index < 0) return null;
  const shot = shots[index], localTime = time - shot.start;
  return { shot, index, localTime, progress: localTime / (endAt(index) - shot.start) };
}

export function transformPoint(value, matrix) {
  const [x, y] = point(value, 'point');
  if (!Array.isArray(matrix) || matrix.length !== 6) throw new TypeError('matrix must have six values.');
  matrix.forEach((item, index) => finite(item, `matrix[${index}]`));
  return [matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5]];
}

export function registerLandmarks(source, target) {
  if (!Array.isArray(source) || !Array.isArray(target) || source.length < 2 || source.length !== target.length) {
    throw new TypeError('Provide equal arrays of at least two corresponding landmarks.');
  }
  source.forEach((value, index) => point(value, `source[${index}]`));
  target.forEach((value, index) => point(value, `target[${index}]`));
  const center = points => points.reduce((sum, [x, y]) => [sum[0] + x / points.length, sum[1] + y / points.length], [0, 0]);
  const from = center(source), to = center(target);
  let norm = 0, dot = 0, cross = 0;
  for (let i = 0; i < source.length; i++) {
    const x = source[i][0] - from[0], y = source[i][1] - from[1];
    const u = target[i][0] - to[0], v = target[i][1] - to[1];
    norm += x * x + y * y; dot += x * u + y * v; cross += x * v - y * u;
  }
  if (norm <= Number.EPSILON) throw new RangeError('Source landmarks must not coincide.');
  const a = dot / norm, b = cross / norm, scale = Math.hypot(a, b);
  if (!Number.isFinite(scale) || scale <= Number.EPSILON) throw new RangeError('Landmarks do not define a nondegenerate similarity transform.');
  const matrix = [a, b, -b, a, to[0] - a * from[0] + b * from[1], to[1] - b * from[0] - a * from[1]];
  let error = 0;
  for (let i = 0; i < source.length; i++) {
    const mapped = transformPoint(source[i], matrix);
    error += (mapped[0] - target[i][0]) ** 2 + (mapped[1] - target[i][1]) ** 2;
  }
  return { matrix, scale, rotation: Math.atan2(b, a), rms: Math.sqrt(error / source.length) };
}
