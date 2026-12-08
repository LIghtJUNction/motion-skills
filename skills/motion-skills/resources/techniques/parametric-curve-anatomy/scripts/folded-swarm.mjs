/** Pure, seekable fold state and thin fan geometry. Seconds, radians, caller units. */
const finite = (value, name) => {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
  return value;
};
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

/** Return a continuous periodic open amount and the current semantic phase. */
export function phaseState(time, {
  delay = 0, openAt = 0.2, openFor = 0.8, holdFor = 1.2,
  closeFor = 0.8, cycle = 4,
} = {}) {
  for (const [key, value] of Object.entries({ time, delay, openAt, openFor, holdFor, closeFor, cycle })) finite(value, key);
  if (openAt < 0 || openFor <= 0 || holdFor < 0 || closeFor <= 0 || cycle <= 0) {
    throw new RangeError('Require nonnegative openAt/holdFor and positive openFor/closeFor/cycle.');
  }
  const openEnd = openAt + openFor;
  const closeStart = openEnd + holdFor;
  const closeEnd = closeStart + closeFor;
  if (closeEnd > cycle + 1e-12) throw new RangeError('The fold sequence must fit within cycle.');
  const elapsed = time - delay;
  if (elapsed < 0) return { open: 0, phase: 'waiting', localTime: elapsed };
  const localTime = elapsed % cycle;
  if (localTime < openAt) return { open: 0, phase: 'closed', localTime };
  if (localTime < openEnd) return { open: smooth((localTime - openAt) / openFor), phase: 'opening', localTime };
  if (localTime < closeStart) return { open: 1, phase: 'open', localTime };
  if (localTime < closeEnd) return { open: 1 - smooth((localTime - closeStart) / closeFor), phase: 'closing', localTime };
  return { open: 0, phase: 'closed', localTime };
}

/**
 * Return a curved sector with one fixed hub and stable rib identities.
 * points: ordered rim positions. ribs: hub-to-rim polylines (9 samples each).
 * vertices/triangles: indexed surface. Coordinates are [x, y, z], +y down.
 * At open=0 all ribs coincide along +y. This state has zero-area faces.
 */
export function canopyGeometry(open, {
  radius = 1, ribs: ribCount = 12, sweep = Math.PI * 1.05, depth = 0.3,
} = {}) {
  for (const [key, value] of Object.entries({ open, radius, ribCount, sweep, depth })) finite(value, key);
  if (radius <= 0 || !Number.isInteger(ribCount) || ribCount < 2 || ribCount > 512 || sweep <= 0 || sweep > Math.PI * 2 || depth < 0) {
    throw new RangeError('Require radius > 0, integer ribs in [2,512], sweep in (0,2π], and depth >= 0.');
  }
  const amount = clamp(open);
  const steps = 8;
  const hub = [0, 0, 0];
  const points = [];
  const ribs = [];
  const vertices = [hub];
  for (let i = 0; i < ribCount; i++) {
    const angle = (i / (ribCount - 1) - 0.5) * sweep * amount;
    const rib = [hub];
    for (let j = 1; j <= steps; j++) {
      const u = j / steps;
      const point = [
        radius * u * Math.sin(angle),
        radius * u * Math.cos(angle),
        radius * depth * amount * Math.sin(Math.PI * u),
      ];
      rib.push(point);
      vertices.push(point);
    }
    ribs.push(rib);
    points.push(rib[steps]);
  }
  const index = (rib, step) => 1 + rib * steps + step - 1;
  const triangles = [];
  for (let i = 0; i < ribCount - 1; i++) {
    triangles.push([0, index(i + 1, 1), index(i, 1)]);
    for (let j = 1; j < steps; j++) {
      const a = index(i, j), b = index(i + 1, j);
      const c = index(i, j + 1), d = index(i + 1, j + 1);
      triangles.push([a, b, c], [b, d, c]);
    }
  }
  return { hub, points, ribs, vertices, triangles };
}
