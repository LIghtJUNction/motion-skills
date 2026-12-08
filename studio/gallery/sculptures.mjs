// Original, deterministic gallery studies. Design space: 1200 × 720.
// Every time-dependent expression has a six-second period. No frame history,
// random sampling, external assets, or product-performance claims are used.
const TAU = Math.PI * 2;
const SANS = '"Gallery Sans", sans-serif';
const MONO = '"Gallery Mono", monospace';
const phase = t => (((t % 6) + 6) % 6) / 6 * TAU;

function start(ctx, color) {
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1200, 720);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.textBaseline = 'alphabetic';
}

function label(ctx, value, x, y, size, color, align = 'left', weight = 500, mono = false) {
  ctx.font = `${weight} ${size}px ${mono ? MONO : SANS}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx, x, y, radius, fill, stroke, width = 1) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

const normalize = ([x, y, z]) => {
  const d = Math.hypot(x, y, z);
  return [x / d, y / d, z / d];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// A sampled tube around a three-lobed knot. Stable (u, v) identities expose
// the surface through motion instead of replacing one point set with another.
const knot = Array.from({ length: 120 * 24 }, (_, i) => {
  const u = Math.floor(i / 24) / 120 * TAU;
  const v = (i % 24) / 24 * TAU;
  const r = 0.93 + 0.28 * Math.cos(3 * u);
  const dr = -0.84 * Math.sin(3 * u);
  const center = [r * Math.cos(2 * u), r * Math.sin(2 * u), 0.42 * Math.sin(3 * u)];
  const tangent = normalize([dr * Math.cos(2 * u) - 2 * r * Math.sin(2 * u), dr * Math.sin(2 * u) + 2 * r * Math.cos(2 * u), 1.26 * Math.cos(3 * u)]);
  const normal = normalize(cross(tangent, [0, 0, 1]));
  const binormal = cross(tangent, normal);
  const tube = 0.15;
  return {
    id: i, u, v,
    p: center.map((n, axis) => n + tube * (Math.cos(v) * normal[axis] + Math.sin(v) * binormal[axis])),
  };
});

function rotate([x, y, z], yaw, pitch, roll) {
  let a = x * Math.cos(yaw) + z * Math.sin(yaw);
  let c = -x * Math.sin(yaw) + z * Math.cos(yaw);
  let b = y * Math.cos(pitch) - c * Math.sin(pitch);
  c = y * Math.sin(pitch) + c * Math.cos(pitch);
  return [a * Math.cos(roll) - b * Math.sin(roll), a * Math.sin(roll) + b * Math.cos(roll), c];
}

export function pointCloud(ctx, t) {
  start(ctx, '#080d16');
  const p = phase(t);
  label(ctx, 'Form, from points.', 600, 130, 84, '#f4f4f0', 'center', 700);

  const samples = knot.map(sample => {
    const xyz = rotate(sample.p, p, 0.86 + 0.10 * Math.sin(p), -0.18 + 0.12 * Math.cos(p));
    const perspective = 4.6 / (4.6 + xyz[2]);
    return { ...sample, xyz, x: 600 + xyz[0] * 278 * perspective, y: 352 + xyz[1] * 150 * perspective, perspective };
  }).sort((a, b) => b.xyz[2] - a.xyz[2]);

  // Rear samples remain restrained; foreground points carry the sculpture.
  for (const sample of samples) {
    const light = Math.max(0, Math.min(1, (1.5 - sample.xyz[2]) / 3));
    const warm = (Math.sin(sample.u * 3) + 1) * 0.5;
    const r = Math.round(116 + 126 * light + 8 * warm);
    const g = Math.round(144 + 105 * light - 10 * warm);
    const b = Math.round(182 + 66 * light);
    const radius = (0.78 + 0.56 * light) * sample.perspective;
    circle(ctx, sample.x, sample.y, radius, `rgba(${r},${g},${b},${0.32 + 0.66 * light})`);
  }

  label(ctx, '让每个点，成为形体的一部分。', 600, 617, 44, '#c1cad6', 'center', 400);
  label(ctx, 'Explore point-cloud motion ↗', 600, 664, 29, '#a9bffe', 'center', 500);
  ctx.restore();
}

function plane(ctx, x, y, fill, border, layer, p) {
  ctx.save();
  ctx.transform(0.94, 0.23, -0.46, 0.52, x, y);
  ctx.beginPath();
  ctx.roundRect(-310, -175, 620, 350, 20);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (layer === 0) {
    for (let i = -250; i <= 250; i += 50) line(ctx, [[i, -145], [i, 145]], '#a0adbc', 1);
    for (let j = -125; j <= 125; j += 50) line(ctx, [[-280, j], [280, j]], '#a0adbc', 1);
    circle(ctx, 0, 0, 100, null, '#8799ae', 2);
  } else if (layer === 1) {
    // The same holes and rails recur in the upper layer to expose registration.
    for (const x0 of [-205, 0, 205]) {
      circle(ctx, x0, 0, 68, '#d9eaff', '#7fa6d3', 2);
      circle(ctx, x0, 0, 38, null, '#7fa6d3', 2);
    }
    line(ctx, [[-262, -115], [262, -115]], '#6a99d0', 3);
    line(ctx, [[-262, 115], [262, 115]], '#6a99d0', 3);
  } else if (layer === 2) {
    ctx.strokeStyle = '#b8c2d2';
    ctx.lineWidth = 2;
    for (const x0 of [-205, 0, 205]) {
      ctx.beginPath();
      ctx.roundRect(x0 - 75, -100, 150, 200, 75);
      ctx.stroke();
      circle(ctx, x0, 0, 39, null, '#41649b', 3);
    }
  } else {
    // An authored geometric face, deliberately free of invented application UI.
    for (const x0 of [-205, 0, 205]) {
      circle(ctx, x0, 0, 66, '#e9efff');
      circle(ctx, x0, 0, 37, '#3155d8');
      ctx.beginPath();
      ctx.arc(x0, 0, 49, p * 0.22 + x0 / 205, p * 0.22 + x0 / 205 + Math.PI * 0.92);
      // The phase here is a sine, so every endpoint matches on loop closure.
      ctx.strokeStyle = '#afc8ff';
      ctx.lineWidth = 8;
      ctx.stroke();
    }
    line(ctx, [[-263, -118], [263, -118]], '#83a5ff', 2);
    line(ctx, [[-263, 118], [263, 118]], '#83a5ff', 2);
  }
  ctx.restore();
}

export function spatial(ctx, t) {
  start(ctx, '#f3f5f8');
  const p = phase(t);
  const separation = 8 + 44 * (1 - Math.cos(p)) / 2;
  const x = 644 + 8 * Math.sin(p);
  const y = 377;

  label(ctx, 'SPATIAL / STUDY', 64, 86, 28, '#616c7c', 'left', 500, true);

  // Shared world axes and stable layer order keep the explosion meaningful.
  const corners = [[-310, -175], [310, -175], [310, 175], [-310, 175]];
  for (const [cx, cy] of corners) {
    const sx = x + 0.94 * cx - 0.46 * cy;
    const sy = y + 0.23 * cx + 0.52 * cy;
    ctx.save();
    ctx.setLineDash([3, 7]);
    line(ctx, [[sx, sy], [sx, sy - 3 * separation]], '#9eafc6', 1.5);
    ctx.restore();
  }
  const fills = ['#d7dfe9', '#b9d8fa', '#ffffff', '#3155d8'];
  const borders = ['#9caec2', '#8aadd8', '#b2bfd1', '#294cc6'];
  for (let i = 0; i < 4; i++) plane(ctx, x, y - i * separation, fills[i], borders[i], i, Math.sin(p));

  label(ctx, 'Depth, revealed.', 64, 596, 88, '#172132', 'left', 700);
  label(ctx, '看清层次，理解关系。', 64, 662, 44, '#56647b', 'left', 400);
  label(ctx, 'Explore spatial motion ↗', 1148, 663, 28, '#3155d8', 'right', 500);
  ctx.restore();
}

// An illustrative analytic ribbon field, parameterized by lane and path
// position. The same map is used for its contours and travelling tracers.
function ribbon(s, lane) {
  const x = -110 + 1420 * s;
  const squeeze = 0.58 + 0.42 * Math.pow(Math.sin(Math.PI * s), 2);
  const y = 280 + lane * 5.65 * squeeze
    + 104 * Math.sin(s * TAU)
    + 35 * Math.sin(s * TAU * 2 + lane * 0.026);
  return [x, y];
}

export function flow(ctx, t) {
  start(ctx, '#08162a');
  const p = phase(t);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 92, 1200, 432);
  ctx.clip();

  for (let lane = -25; lane <= 25; lane++) {
    const v = (lane + 25) / 50;
    const r = Math.round(65 + 87 * v);
    const g = Math.round(208 - 70 * v);
    const b = Math.round(220 + 28 * v);
    const points = Array.from({ length: 221 }, (_, i) => ribbon(i / 220, lane));
    line(ctx, points, `rgba(${r},${g},${b},${0.22 + 0.38 * Math.sin(Math.PI * v)})`, lane % 5 === 0 ? 2 : 1.2);

    if (lane % 2 === 0) {
      for (let group = 0; group < 3; group++) {
        const head = ((p / TAU + group / 3 + (lane + 25) * 0.013) % 1 + 1) % 1;
        ctx.beginPath();
        let previous = -1;
        for (let j = 0; j <= 20; j++) {
          const s = (head + j * 0.003) % 1;
          const [x, y] = ribbon(s, lane);
          if (j === 0 || s < previous) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          previous = s;
        }
        ctx.strokeStyle = `rgba(${Math.min(255, r + 75)},${Math.min(255, g + 35)},255,0.74)`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  label(ctx, 'ILLUSTRATIVE / FLOW FIELD', 64, 77, 28, '#a1b9d3', 'left', 500, true);
  label(ctx, 'Explore field flow ↗', 1148, 77, 29, '#a9e6ed', 'right', 500);
  // The reading band is opaque and motion-free; letterforms never compete
  // with fast tracers or changing gradients.
  ctx.fillStyle = '#08162a';
  ctx.fillRect(0, 524, 1200, 196);
  label(ctx, 'Follow the invisible.', 64, 606, 82, '#edf7fa', 'left', 700);
  label(ctx, '让方向与变化，变得可见。', 64, 664, 44, '#b8cddd', 'left', 400);
  ctx.restore();
}

const atlasNodes = [
  { id: 'brief', x: 135, y: 400, text: 'BRIEF' },
  { id: 'direct', x: 365, y: 400, text: 'DIRECT' },
  { id: 'form', x: 665, y: 282, text: 'FORM' },
  { id: 'space', x: 665, y: 400, text: 'SPACE' },
  { id: 'flow', x: 665, y: 518, text: 'FLOW' },
  { id: 'compose', x: 1010, y: 400, text: 'COMPOSE' },
];

function connection(ctx, a, b, color, width = 2) {
  const dx = b.x - a.x;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.bezierCurveTo(a.x + dx * 0.5, a.y, b.x - dx * 0.5, b.y, b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function connectionPoint(a, b, u) {
  const v = 1 - u;
  const cx = (a.x + b.x) / 2;
  return [v ** 3 * a.x + 3 * v ** 2 * u * cx + 3 * v * u ** 2 * cx + u ** 3 * b.x,
    v ** 3 * a.y + 3 * v ** 2 * u * a.y + 3 * v * u ** 2 * b.y + u ** 3 * b.y];
}

function atlasIcon(ctx, node, active) {
  const { x, y, id } = node;
  circle(ctx, x, y, 43, '#f7f3e8', active ? '#d77947' : '#bcb7a9', active ? 2.6 : 1.4);
  if (id === 'brief') {
    for (const [dy, length] of [[-14, 34], [0, 25], [14, 30]]) line(ctx, [[x - 17, y + dy], [x - 17 + length, y + dy]], '#323e43', 3);
  } else if (id === 'direct') {
    for (let i = 0; i < 3; i++) {
      const dy = (i - 1) * 19;
      line(ctx, [[x - 20, y], [x + 5, y + dy], [x + 22, y + dy]], '#c27145', 2.5);
      circle(ctx, x + 22, y + dy, 3.5, '#c27145');
    }
    circle(ctx, x - 20, y, 5, '#c27145');
  } else if (id === 'form') {
    for (let i = 0; i < 65; i++) {
      const a = i * 2.399963229728653;
      const r = Math.sqrt(i / 65) * 26;
      circle(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75, 1.6, '#546b99');
    }
  } else if (id === 'space') {
    for (let i = 2; i >= 0; i--) {
      const dy = i * 8 - 8;
      ctx.beginPath();
      ctx.moveTo(x - 24, y + dy);
      ctx.lineTo(x, y - 13 + dy);
      ctx.lineTo(x + 24, y + dy);
      ctx.lineTo(x, y + 13 + dy);
      ctx.closePath();
      ctx.fillStyle = i === 0 ? '#cbd5ec' : '#f7f3e8'; ctx.fill();
      ctx.strokeStyle = '#546b99'; ctx.lineWidth = 1.8; ctx.stroke();
    }
  } else if (id === 'flow') {
    for (let row = -2; row <= 2; row++) {
      const points = Array.from({ length: 24 }, (_, j) => [x - 26 + j * 52 / 23, y + row * 7 + 6 * Math.sin(j / 23 * TAU)]);
      line(ctx, points, '#507d70', 1.8);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#546b99', '#c27145', '#507d70'][i];
      ctx.fillRect(x - 26 + i * 19, y - 21 + i * 5, 14, 39 - i * 5);
    }
  }
  label(ctx, node.text, x, y + 75, 30, '#46514f', 'center', 500, true);
}

export function atlas(ctx, t) {
  start(ctx, '#f3efe3');
  const p = phase(t);
  label(ctx, 'Everything in context.', 64, 128, 82, '#283733', 'left', 700);
  label(ctx, '让每个细节，始终属于全局。', 64, 198, 44, '#667267', 'left', 400);

  ctx.save();
  ctx.beginPath(); ctx.rect(52, 225, 1096, 400); ctx.clip();
  const zoom = 1 + 0.035 * (1 - Math.cos(p));
  ctx.translate(600 + 15 * Math.sin(p), 410 + 5 * Math.sin(p));
  ctx.scale(zoom, zoom);
  ctx.translate(-600, -410);

  // Only the camera moves. Map coordinates and dependency identities are fixed.
  for (let x = 60; x < 1160; x += 36) for (let y = 220; y < 630; y += 36) circle(ctx, x, y, 0.85, '#d9d5c7');
  const [brief, direct, form, space, stream, compose] = atlasNodes;
  const branches = [form, space, stream];
  const edges = [[brief, direct], ...branches.map(n => [direct, n]), ...branches.map(n => [n, compose])];
  for (const [a, b] of edges) connection(ctx, a, b, '#b5beb1', 2);

  branches.forEach((node, index) => {
    const weight = Math.pow((1 + Math.cos(p - index * TAU / 3)) / 2, 3);
    connection(ctx, direct, node, `rgba(193,112,67,${0.13 + weight * 0.7})`, 2.5);
    connection(ctx, node, compose, `rgba(193,112,67,${0.13 + weight * 0.7})`, 2.5);
    circle(ctx, node.x, node.y, 52 + weight * 4, null, `rgba(193,112,67,${0.13 + weight * 0.45})`, 1.5);
  });

  edges.forEach(([a, b], index) => {
    const u = ((p / TAU + index * 0.17) % 1 + 1) % 1;
    const [x, y] = connectionPoint(a, b, u);
    circle(ctx, x, y, 4.2, '#b78259');
  });
  for (const node of atlasNodes) atlasIcon(ctx, node, node.id === 'direct');
  ctx.restore();

  label(ctx, 'STABLE MAP · GUIDED CAMERA', 64, 664, 28, '#7a8072', 'left', 500, true);
  label(ctx, 'Explore the semantic atlas ↗', 1148, 664, 28, '#9b603b', 'right', 500);
  ctx.restore();
}
