/** Reveal one continuous centerline by distance in local artwork units. */
export function traceStroke(points, progress) {
  if (!Array.isArray(points) || points.length < 2) throw new TypeError('Supply one polyline');
  if (!Number.isFinite(progress) || progress < 0 || progress > 1) {
    throw new RangeError('progress must be in [0, 1]');
  }
  const path = [], lengths = [];
  let length = 0;
  for (const p of points) {
    if (!Array.isArray(p) || p.length !== 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
      throw new TypeError('Each point must be a finite [x, y] pair');
    }
    if (path.length) {
      const [x, y] = path.at(-1);
      const step = Math.hypot(p[0] - x, p[1] - y);
      if (!step) continue;
      length += step;
    }
    path.push([...p]);
    lengths.push(length);
  }
  if (!Number.isFinite(length) || !length) throw new RangeError('Stroke needs positive finite length');

  // Compare progress directly to each normalized corner. Multiplying first
  // can send a tip at an exact vertex onto the next segment.
  // Use the incoming tangent at a corner and the outgoing tangent at the start.
  let i = 1;
  while (lengths[i] / length < progress) i++;
  const [x, y] = path[i - 1], [u, v] = path[i];
  const t = (progress * length - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
  const tip = progress === lengths[i] / length ? path[i] : [x + (u - x) * t, y + (v - y) * t];
  const prefix = path.slice(0, i);
  if (progress > 0) prefix.push(tip);
  return { prefix, tip, angle: Math.atan2(v - y, u - x) };
}
