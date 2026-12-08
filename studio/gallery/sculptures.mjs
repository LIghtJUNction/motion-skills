// Deterministic, wordless geometric studies in a 1200 × 720 design space.
// Stable world identities and a shared six-second phase close every loop.
const TAU = Math.PI * 2;
const phase = t => (((t % 6) + 6) % 6) / 6 * TAU;
const ivory = '#eee9df', ink = '#1b201e', copper = '#b16a48', sage = '#91a18f', blue = '#4b657d';
const clamp = x => Math.min(1, Math.max(0, x));

function start(c, color) {
  c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
  c.fillStyle = color; c.fillRect(0, 0, 1200, 720);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([]);
}
function line(c, points, color, width = 1) {
  c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function circle(c, x, y, radius, fill, stroke, width = 1) {
  c.beginPath(); c.arc(x, y, radius, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function rect(c, x, y, w, h, fill, stroke, width = 1) {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.strokeRect(x, y, w, h); }
}
function polygon(c, points, color) {
  c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
  c.closePath(); c.fillStyle = color; c.fill();
}
const normalize = v => { const length = Math.hypot(...v); return v.map(x => x / length); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// A broad, bent annular tube sampled once. Point IDs never change with time.
const CLOUD_MAJOR = 128, CLOUD_MINOR = 16;
const cloud = Array.from({ length: CLOUD_MAJOR * CLOUD_MINOR }, (_, id) => {
  const u = Math.floor(id / CLOUD_MINOR) / CLOUD_MAJOR * TAU, v = id % CLOUD_MINOR / CLOUD_MINOR * TAU;
  const r = 1.11 + .15 * Math.cos(3 * u), dr = -.45 * Math.sin(3 * u);
  const center = [r * Math.cos(u), .84 * r * Math.sin(u), .24 * Math.sin(2 * u)];
  const tangent = normalize([dr * Math.cos(u) - r * Math.sin(u), .84 * (dr * Math.sin(u) + r * Math.cos(u)), .48 * Math.cos(2 * u)]);
  const normal = normalize(cross(tangent, [0, 0, 1])), binormal = cross(tangent, normal);
  const tube = .245 + .025 * Math.cos(2 * u);
  return { id, u, v, point: center.map((x, i) => x + tube * (Math.cos(v) * normal[i] + Math.sin(v) * binormal[i])) };
});
function orient([x, y, z], yaw, pitch) {
  const xx = x * Math.cos(yaw) + z * Math.sin(yaw), zz = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return [xx, y * Math.cos(pitch) - zz * Math.sin(pitch), y * Math.sin(pitch) + zz * Math.cos(pitch)];
}

export function pointCloud(c, t) {
  start(c, '#18201d');
  const p = phase(t), yaw = -.23 + .16 * Math.sin(p), pitch = .63 + .08 * Math.cos(p);
  const points = cloud.map(sample => {
    const xyz = orient(sample.point, yaw, pitch), perspective = 5.2 / (5.2 + xyz[2]);
    return { ...sample, xyz, perspective, x: 620 + xyz[0] * 340 * perspective, y: 355 + xyz[1] * 250 * perspective };
  }).sort((a, b) => b.xyz[2] - a.xyz[2]);
  for (const q of points) {
    const front = clamp((1.25 - q.xyz[2]) / 2.5), light = clamp(.45 + .4 * Math.sin(q.v - .6) + .15 * Math.cos(q.u - p));
    const warm = Math.cos(q.u - .4) > .05;
    const level = Math.round(3 * (.55 * front + .45 * light));
    const colors = warm ? ['#665641', '#9d7855', '#c59b6c', '#e1c499'] : ['#52665b', '#829a83', '#bac7a7', '#e7e6cf'];
    circle(c, q.x, q.y, (1.18 + .68 * front) * q.perspective, colors[level]);
  }
  c.restore();
}

const corners = [[-350, -205], [350, -205], [350, 205], [-350, 205]];
function plate(c, x, y, color, layer) {
  c.save(); c.transform(.93, .23, -.46, .48, x, y);
  polygon(c, [[-350, 205], [350, 205], [350, 217], [-350, 217]], '#646b5d');
  polygon(c, [[350, -205], [362, -205], [362, 217], [350, 205]], '#788371');
  c.beginPath(); c.rect(-350, -205, 700, 410);
  c.moveTo(154, 0); c.ellipse(0, 0, 154, 116, 0, 0, TAU);
  c.fillStyle = color; c.fill('evenodd');
  c.strokeStyle = layer === 3 ? '#996247' : '#77806f'; c.lineWidth = 2; c.strokeRect(-350, -205, 700, 410);
  c.beginPath(); c.ellipse(0, 0, 154, 116, 0, 0, TAU); c.strokeStyle = layer === 3 ? '#d4a07b' : '#697a6d'; c.lineWidth = 2; c.stroke();
  for (const [xx, yy] of [[-295, -150], [295, -150], [-295, 150], [295, 150]]) circle(c, xx, yy, 7, layer === 3 ? ivory : '#65796b');
  if (layer === 0) {
    for (let x0 = -280; x0 <= 280; x0 += 35) {
      line(c, [[x0, -175], [x0, -140]], '#728574', 2);
      line(c, [[x0, 140], [x0, 175]], '#728574', 2);
    }
  } else if (layer === 1) {
    for (const x0 of [-265, 265]) for (let yy = -100; yy <= 100; yy += 40) line(c, [[x0 - 24, yy], [x0 + 24, yy]], '#71816c', 3);
  } else if (layer === 2) {
    for (const yy of [-165, 165]) line(c, [[-280, yy], [280, yy]], '#7a8d91', 3);
  }
  c.restore();
}

export function spatial(c, t) {
  start(c, ivory);
  const p = phase(t), separation = 15 + 61 * (1 - Math.cos(p)) / 2;
  const x = 655, y = 485;
  for (const [cx, cy] of [corners[0], corners[2]]) {
    const xx = x + .93 * cx - .46 * cy, yy = y + .23 * cx + .48 * cy;
    c.save(); c.setLineDash([3, 9]); line(c, [[xx, yy + 5], [xx, yy - 3 * separation - 8]], '#adaf9f', 1.5); c.restore();
  }
  for (let layer = 0; layer < 4; layer++) plate(c, x, y - layer * separation, ['#b6c1a9', '#d4dac6', '#d8e0da', copper][layer], layer);
  c.restore();
}

// All contours and tracers use this same stationary, authored streamline map.
function stream(s, lane) {
  const x = -150 + 1500 * s;
  const dx = (x - 720) / 212, bend = Math.exp(-dx * dx);
  const side = lane < 0 ? -1 : 1;
  const y = 360 + lane * 245 + side * 134 * bend * Math.pow(1 - Math.abs(lane), 2.4)
    + 20 * Math.sin(s * TAU) * Math.abs(lane);
  return [x, y];
}

export function flow(c, t) {
  start(c, '#18302b');
  const p = phase(t), count = 36;
  for (let row = 0; row < count; row++) {
    const lane = (row + .5) / count * 2 - 1;
    const points = Array.from({ length: 151 }, (_, i) => stream(i / 150, lane));
    line(c, points, row % 6 === 0 ? '#b0bea0' : '#6a8977', row % 6 === 0 ? 1.9 : .9);
    if (row % 3 !== 1) continue;
    for (let group = 0; group < 2; group++) {
      const head = ((p / TAU + group / 2 + row * .019) % 1 + 1) % 1;
      c.beginPath(); let previous = -1;
      for (let j = 0; j <= 11; j++) {
        const s = (head + j * .0023) % 1, point = stream(s, lane);
        if (j === 0 || s < previous) c.moveTo(...point); else c.lineTo(...point);
        previous = s;
      }
      c.strokeStyle = group === 0 ? '#dec899' : '#b97d52'; c.lineWidth = 3.4; c.stroke();
    }
  }
  c.beginPath(); c.ellipse(720, 360, 59, 77, 0, 0, TAU); c.fillStyle = '#274137'; c.fill();
  c.strokeStyle = '#8fa38b'; c.lineWidth = 2; c.stroke();
  c.restore();
}

// A small architectural territory: every footprint and route stays in world coordinates.
const walk = [[145, 175], [455, 175], [455, 520], [880, 520], [880, 175], [1080, 175], [1080, 610], [145, 610], [145, 175]];
const walkLengths = walk.slice(1).map((point, i) => Math.hypot(point[0] - walk[i][0], point[1] - walk[i][1]));
const walkLength = walkLengths.reduce((a, b) => a + b, 0);
function walkPoint(u) {
  let distance = u * walkLength;
  for (let i = 0; i < walkLengths.length; i++) {
    if (distance <= walkLengths[i]) {
      const ratio = distance / walkLengths[i];
      return [walk[i][0] + (walk[i + 1][0] - walk[i][0]) * ratio, walk[i][1] + (walk[i + 1][1] - walk[i][1]) * ratio];
    }
    distance -= walkLengths[i];
  }
  return walk[0];
}
function footprint(c, x, y, w, h, color, border = '#7e8979') {
  rect(c, x + 5, y + 6, w, h, '#d0d3c4');
  rect(c, x, y, w, h, color, border, 1.7);
}
function territory(c) {
  rect(c, 85, 88, 1040, 575, null, '#c3c7b8', 1);
  line(c, walk, '#bdc4b3', 2.8);
  footprint(c, 220, 250, 165, 275, '#d6dacb');
  for (let i = 0; i < 4; i++) rect(c, 242, 272 + i * 58, 121, 39, i === 2 ? sage : '#e8e9dd', '#9daa97', 1.5);
  footprint(c, 520, 232, 300, 238, '#dedfd2');
  rect(c, 544, 256, 252, 190, ivory, '#84937f', 2);
  circle(c, 670, 351, 68, blue);
  circle(c, 670, 351, 48, '#728c9b');
  line(c, [[544, 351], [602, 351]], '#8a9b86', 2);
  line(c, [[738, 351], [796, 351]], '#8a9b86', 2);
  footprint(c, 519, 110, 301, 72, '#ccd3c0');
  for (let x = 542; x < 804; x += 34) line(c, [[x, 122], [x, 170]], '#7b8f79', 3);
  footprint(c, 936, 270, 95, 255, '#ddc7b1', '#a27c5b');
  for (let i = 0; i < 3; i++) circle(c, 983, 320 + i * 77, 26, i === 1 ? copper : '#eadccb', '#b49575', 1.5);
  for (let i = 0; i < 4; i++) {
    const w = 258 - i * 38;
    rect(c, 514 + i * 31, 551 + i * 17, w, 15, i % 2 === 0 ? '#758b76' : '#b4c0a7');
  }
  for (const [x, y, r] of [[1008, 115, 18], [1058, 119, 12], [337, 114, 20], [290, 120, 14], [105, 418, 16]]) circle(c, x, y, r, '#bdc8ad');
}

export function atlas(c, t) {
  start(c, '#eeeadd');
  const p = phase(t), zoom = 1 + .09 * (1 - Math.cos(p)) / 2;
  const focusX = 606 + 35 * Math.sin(p), focusY = 365 + 12 * (1 - Math.cos(p));
  c.translate(600, 360); c.scale(zoom, zoom); c.translate(-focusX, -focusY);
  territory(c);
  const location = walkPoint(p / TAU);
  circle(c, ...location, 10, copper);
  circle(c, ...location, 18, null, '#c99a72', 1.5);
  c.restore();
}
