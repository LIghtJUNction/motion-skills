// Clip to dx*x + dy*y <= limit. By default keep the origin side of a site bisector.
function clip(poly, dx, dy, limit = (dx * dx + dy * dy) / 2) {
  const out = [];
  let a = poly.at(-1);
  let da = a[0] * dx + a[1] * dy - limit;
  for (const b of poly) {
    const db = b[0] * dx + b[1] * dy - limit;
    if (da * db < 0) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
    if (db <= 0) out.push(b);
    a = b;
    da = db;
  }
  return out;
}

const turn = 2 * Math.PI;
const wrap = (i, size) => ((i % size) + size) % size;

// Return a seekable, tiling Voronoi pattern. Coordinates are in cell pitches.
export function createCellField({ columns, rows, seed = 1, drift = 0.14 }) {
  if (![columns, rows].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new RangeError('columns and rows must be positive integers');
  }
  if (!Number.isSafeInteger(seed) || !Number.isFinite(drift) || drift < 0 || drift > 0.2) {
    throw new RangeError('use an integer seed and drift in [0, 0.2]');
  }
  let state = seed >>> 0;
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 2 ** 32;
  const sites = Array.from({ length: columns * rows }, (_, id) => {
    const x = id % columns + 0.5 + 0.58 * (random() - 0.5);
    const y = Math.floor(id / columns) + 0.5 + 0.58 * (random() - 0.5);
    // Whole spatial periods keep the drift smooth across both chart edges.
    const u = turn * Math.max(1, Math.round(columns / 9)) * x / columns;
    const v = turn * Math.max(1, Math.round(rows / 11)) * y / rows;
    return { x, y, u, v };
  });

  return function cellsAt(phase) {
    if (!Number.isFinite(phase)) throw new TypeError('expected a phase in turns');
    const angle = turn * (phase - Math.floor(phase));
    const centers = sites.map(({ x, y, u, v }) => [
      x + drift * (0.6 * Math.cos(u + angle) + 0.4 * Math.sin(v - angle)),
      y + drift * (0.6 * Math.sin(v + angle) + 0.4 * Math.cos(u + v - angle)),
    ]);
    return centers.map((center, id) => {
      const [x, y] = center;
      const col = id % columns;
      const row = Math.floor(id / columns);
      // One site in each unit square bounds the nearest distance by sqrt(2).
      // Only sites within twice that distance can share a Voronoi edge.
      let poly = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]];
      for (let j = row - 3; j <= row + 3; j++) {
        const r = wrap(j, rows);
        for (let i = col - 3; i <= col + 3; i++) {
          if (i === col && j === row) continue;
          const c = wrap(i, columns);
          const neighbor = centers[r * columns + c];
          const dx = neighbor[0] + (i - c) - x;
          const dy = neighbor[1] + (j - r) - y;
          if (dx * dx + dy * dy <= 8) poly = clip(poly, dx, dy);
        }
      }
      return { id, center, polygon: poly.map(([a, b]) => [x + a, y + b]) };
    });
  };
}

function vector(v) {
  if (!v || v.length !== 3 || ![v[0], v[1], v[2]].every(Number.isFinite)) {
    throw new TypeError('expected a finite 3D vector');
  }
  return v;
}

function unit(v) {
  const length = Math.hypot(...vector(v));
  if (!length || !Number.isFinite(length)) throw new RangeError('invalid direction');
  return [v[0] / length, v[1] / length, v[2] / length];
}

// Scale the mark in the material chart. The opaque support stays full size.
export function lightCell({ center, polygon }, {
  normal, toLight, visibility = 1, exposure = 1, fill = 0.94,
}) {
  if (![visibility, fill].every(v => Number.isFinite(v) && v >= 0 && v <= 1)
      || !Number.isFinite(exposure) || exposure < 0) {
    throw new RangeError('use visibility and fill in [0, 1], exposure >= 0');
  }
  const n = unit(normal);
  const l = unit(toLight);
  const cosine = n[0] * l[0] + n[1] * l[1] + n[2] * l[2];
  const area = fill * visibility * Math.min(1, exposure * Math.max(0, cosine));
  if (!area) return [];
  const k = Math.sqrt(area);
  const [x, y] = center;
  return polygon.map(([a, b]) => [x + k * (a - x), y + k * (b - y)]);
}

const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

function chain(points) {
  const result = [];
  for (const p of points) {
    while (result.length > 1 && cross(result.at(-2), result.at(-1), p) <= 0) result.pop();
    result.push(p);
  }
  result.pop();
  return result;
}

function twiceArea(poly) {
  let sum = 0;
  for (let i = 2; i < poly.length; i++) sum += cross(poly[0], poly[i - 1], poly[i]);
  return Math.abs(sum);
}

// Project one convex caster along -toLight onto z=0. Compile once per light state.
export function planeShadow(vertices, toLight) {
  const [lx, ly, lz] = unit(toLight);
  if (lz <= 0 || !Array.isArray(vertices) || vertices.length < 3) {
    throw new RangeError('expected an overhead direction and at least three vertices');
  }
  const points = vertices.map(p => {
    const [x, y, z] = vector(p);
    if (z < 0) throw new RangeError('caster crosses the receiver');
    return [x - z * lx / lz, y - z * ly / lz];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const hull = chain(points).concat(chain(points.reverse()));
  if (hull.length < 3) return () => 1;
  const planes = hull.map(([x, y], i) => {
    const [a, b] = hull[(i + 1) % hull.length];
    const dx = b - y, dy = x - a;
    return [dx, dy, x * dx + y * dy];
  });
  return function visibility({ polygon }) {
    let covered = polygon;
    for (const [dx, dy, limit] of planes) {
      covered = clip(covered, dx, dy, limit);
      if (covered.length < 3) return 1;
    }
    return Math.max(0, 1 - twiceArea(covered) / twiceArea(polygon));
  };
}
