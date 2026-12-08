// Four independent wordless studies. Every state is a function of seconds.
// Surface IDs and world landmarks stay fixed; each six-second loop closes.
const TAU = Math.PI * 2;
const cycle = t => (((Number.isFinite(t) ? t : 0) % 6) + 6) % 6;
const phase = t => cycle(t) / 6 * TAU;
const clamp = x => Math.min(1, Math.max(0, x));
const mix = (a, b, p) => a + (b - a) * p;
const smooth = p => { p = clamp(p); return p * p * p * (p * (p * 6 - 15) + 10); };
const normalize = a => { const length = Math.hypot(...a) || 1; return a.map(v => v / length); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function start(c, color) {
  c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
  c.fillStyle = color; c.fillRect(0, 0, 1200, 720);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([]);
}
function path(c, points, close = false) {
  c.beginPath(); points.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p));
  if (close) c.closePath();
}
function line(c, points, color, width) { path(c, points); c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
function polygon(c, points, color) { path(c, points, true); c.fillStyle = color; c.fill(); }
function disc(c, x, y, r, color) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = color; c.fill(); }
function ellipse(c, x, y, rx, ry, color) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = color; c.fill(); }
function orient([x, y, z], yaw, pitch) {
  const xx = x * Math.cos(yaw) + z * Math.sin(yaw), zz = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return [xx, y * Math.cos(pitch) - zz * Math.sin(pitch), y * Math.sin(pitch) + zz * Math.cos(pitch)];
}

// A sampled sail with a persistent vermilion seam. A reconstruction front
// resolves coarse surface samples into the dense form without moving their IDs.
const SAIL_U = 96, SAIL_V = 52;
const sail = Array.from({ length: SAIL_U * SAIL_V }, (_, id) => ({
  id, u: Math.floor(id / SAIL_V) / (SAIL_U - 1) * 2 - 1,
  v: (id % SAIL_V) / (SAIL_V - 1) * 2 - 1,
}));
const sailPale = ['#364050', '#586376', '#7b8592', '#a2a8ac', '#c1c5c3', '#daddd5', '#f0eee0', '#fffbed'];
const sailWarm = ['#772c22', '#9d3829', '#c3462e', '#e44f30', '#f45a35', '#ff6b40', '#ff8052', '#ffa06a'];
export function pointCloud(c, t) {
  start(c, '#0a0c13');
  const p = phase(t), yaw = -.32, pitch = .75;
  const frontier = mix(-1.12, 1.22, (1 + Math.cos(p)) / 2);
  const projected = sail.map(q => {
    const { u, v } = q, a = Math.PI * 1.3 * u, b = Math.PI * .62 * v;
    const xyz = [2.38 * u, 1.27 * v + .25 * Math.sin(Math.PI * u), .8 * Math.sin(a) * Math.cos(b) + .46 * u * v];
    const du = [2.38, .25 * Math.PI * Math.cos(Math.PI * u), .8 * 1.3 * Math.PI * Math.cos(a) * Math.cos(b) + .46 * v];
    const dv = [0, 1.27, -.8 * .62 * Math.PI * Math.sin(a) * Math.sin(b) + .46 * u];
    const normal = orient(normalize(cross(du, dv)), yaw, pitch);
    const position = orient(xyz, yaw, pitch), perspective = 6.4 / (6.4 + position[2]);
    const light = clamp(.24 + .76 * Math.abs(normal[0] * -.3 + normal[1] * -.5 + normal[2] * .81));
    const front = clamp(.63 - position[2] * .19);
    return { ...q, z: position[2], x: 600 + position[0] * 178 * perspective,
      y: 350 + position[1] * 158 * perspective, r: (2 + 1.15 * front) * perspective, light, front };
  }).sort((a, b) => b.z - a.z);
  for (const q of projected) {
    const row = Math.floor(q.id / SAIL_V), column = q.id % SAIL_V;
    const coarse = (row % 4 === 0 && column % 3 === 0) || row === 0 || row === SAIL_U - 1 || column === 0 || column === SAIL_V - 1;
    const resolved = smooth((frontier - q.u) / .18 + .5);
    if (!coarse && resolved === 0) continue;
    c.globalAlpha = coarse ? .7 + .3 * resolved : resolved;
    const level = Math.min(7, Math.floor(clamp(q.light * (.75 + .25 * q.front)) * 8));
    disc(c, q.x, q.y, q.r, (q.u > -.2 && q.u < -.075 ? sailWarm : sailPale)[level]);
  }
  c.restore();
}

// Four contoured ceramic sections share an aperture. Broad top faces, thick
// outer walls and inner walls stay legible while the registered sections part.
const RING_SAMPLES = 112;
function sectionPoint(angle, size = 1) {
  const radius = 258 * size * (1 + .11 * Math.cos(angle * 3));
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}
function projectSection(x, y, z, yaw) {
  const xx = x * Math.cos(yaw) - y * Math.sin(yaw), yy = x * Math.sin(yaw) + y * Math.cos(yaw);
  return [600 + xx, 360 + yy * .28 - z];
}
function section(c, z, size, yaw, index) {
  const thickness = 18, outer = [], inner = [];
  for (let j = 0; j < RING_SAMPLES; j++) {
    const a = j / RING_SAMPLES * TAU, [x, y] = sectionPoint(a, size);
    outer.push(projectSection(x, y, z, yaw));
    inner.push(projectSection(94 * Math.cos(a), 94 * Math.sin(a), z, yaw));
  }
  // Fill each visible wall as one strip; adjacent antialiased quads leave cracks.
  for (const inside of [false, true]) {
    const top = [], bottom = [], begin = (inside ? Math.PI : 0) - yaw;
    for (let j = 0; j <= 72; j++) {
      const a = begin + j / 72 * Math.PI;
      const [x, y] = inside ? [94 * Math.cos(a), 94 * Math.sin(a)] : sectionPoint(a, size);
      top.push(projectSection(x, y, z, yaw)); bottom.push(projectSection(x, y, z - thickness, yaw));
    }
    polygon(c, [...top, ...bottom.reverse()], (inside ? ['#0b1f3a', '#194774', '#3173a8', '#286eb0'] : ['#193257', '#4f739b', '#88a9c2', '#b1c8d5'])[index]);
  }
  path(c, outer, true); c.moveTo(...inner[0]); for (let j = 1; j < inner.length; j++) c.lineTo(...inner[j]); c.closePath();
  c.fillStyle = ['#35577b', '#90aec7', '#d3e3eb', '#fafcf9'][index]; c.fill('evenodd');
  line(c, [...outer.slice(59), ...outer.slice(0, 4)], index === 3 ? '#ffffff' : '#c5dbe9', 2.2);
  const mark = [sectionPoint(3.7, size), sectionPoint(3.7, size * .78)].map(([x, y]) => projectSection(x, y, z + .2, yaw));
  line(c, mark, '#ed603c', 13);
}
export function spatial(c, t) {
  start(c, '#e6edf1');
  const p = phase(t), open = (1 - Math.cos(p)) / 2, separation = 24 + 126 * open, yaw = -.28 + .12 * Math.sin(p);
  for (let i = 5; i >= 0; i--) ellipse(c, 610, 456 + 1.5 * separation, 270 + i * 13, 42 + i * 6, 'rgba(32,60,83,.023)');
  for (let i = 0; i < 4; i++) section(c, (i - 1.5) * separation, 1.1 - i * .06, yaw, i);
  c.restore();
}

// Ten broad paths and one solid obstacle. Tracers use the same path map and
// wrap outside the frame. This is authored motion, not a fluid simulation.
const flowLanes = [-246, -191, -137, -83, -29, 29, 83, 137, 191, 246];
function stream(s, lane) {
  const x = -170 + 1540 * s, d = (x - 690) / 245;
  const bend = 153 * Math.exp(-d * d) * Math.pow(1 - Math.abs(lane) / 330, 1.25);
  return [x, 360 + lane + Math.sign(lane) * bend];
}
export function flow(c, t) {
  start(c, '#f0f4eb');
  const p = cycle(t) / 6;
  for (let i = 0; i < flowLanes.length; i++) {
    const lane = flowLanes[i], points = Array.from({ length: 171 }, (_, j) => stream(j / 170, lane));
    line(c, points, '#829fa4', 6);
    const head = (p + i * .137) % 1;
    for (let part = 0; part < 16; part++) {
      const a = head - .068 + part * .00425, b = a + .0048;
      if (a < 0 || b > 1) continue;
      const q = part / 15;
      line(c, [stream(a, lane), stream(b, lane)], `rgba(0,83,203,${.25 + q * .75})`, 7 + 3 * q);
    }
    disc(c, ...stream(head, lane), 5.1, '#0053cb');
  }
  ellipse(c, 707, 382, 91, 129, 'rgba(29,51,71,.13)');
  ellipse(c, 690, 360, 85, 125, '#193c5b'); ellipse(c, 686, 356, 79, 120, '#7e9eae');
  c.save(); c.beginPath(); c.ellipse(686, 356, 79, 120, 0, 0, TAU); c.clip();
  ellipse(c, 655, 330, 77, 126, '#d7e5e5');
  c.beginPath(); c.ellipse(650, 300, 22, 53, -.3, 0, TAU); c.fillStyle = '#f6fbf3'; c.fill(); c.restore();
  c.beginPath(); c.ellipse(685, 355, 76, 116, 0, Math.PI * 1.06, Math.PI * 1.65);
  c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.stroke();
  c.restore();
}

// An organic relief territory with three persistent architectural landmarks.
// The camera visits them; the terrain and its structures stay in world space.
const coast = [[135, 362], [155, 211], [292, 112], [467, 142], [645, 82], [826, 124], [1000, 221], [1090, 367], [1030, 529], [851, 623], [674, 577], [469, 646], [267, 567], [143, 465]];
function smoothShape(c, points) {
  const first = points[0], last = points.at(-1);
  c.beginPath(); c.moveTo((first[0] + last[0]) / 2, (first[1] + last[1]) / 2);
  for (let i = 0; i < points.length; i++) {
    const next = points[(i + 1) % points.length];
    c.quadraticCurveTo(...points[i], (points[i][0] + next[0]) / 2, (points[i][1] + next[1]) / 2);
  }
  c.closePath();
}
function river(c, width, color) {
  c.beginPath(); c.moveTo(507, 50); c.bezierCurveTo(440, 203, 674, 241, 600, 376); c.bezierCurveTo(532, 493, 713, 568, 712, 690);
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function block(c, x, y, w, d, h, color) {
  const a = [x, y], b = [x + w * .87, y - w * .23], e = [x - d * .45, y - d * .55], f = [b[0] - d * .45, b[1] - d * .55];
  polygon(c, [a, b, [b[0], b[1] - h], [a[0], a[1] - h]], '#7c938b');
  polygon(c, [a, e, [e[0], e[1] - h], [a[0], a[1] - h]], '#a6b6a7');
  polygon(c, [[a[0], a[1] - h], [b[0], b[1] - h], [f[0], f[1] - h], [e[0], e[1] - h]], color);
}
function territory(c) {
  smoothShape(c, coast.map(([x, y]) => [x + 12, y + 22])); c.fillStyle = '#092535'; c.fill();
  smoothShape(c, coast.map(([x, y]) => [x, y + 13])); c.fillStyle = '#5e8f87'; c.fill();
  smoothShape(c, coast); c.fillStyle = '#e3eadb'; c.fill();
  for (let level = 1; level <= 5; level++) {
    const scale = 1 - level * .045;
    smoothShape(c, coast.map(([x, y]) => [600 + (x - 600) * scale, 360 + (y - 360) * scale]));
    c.strokeStyle = level % 2 ? '#bfceba' : '#ccdac5'; c.lineWidth = 3; c.stroke();
  }
  c.save(); smoothShape(c, coast); c.clip();
  river(c, 110, '#b3c7b8'); river(c, 89, '#153f52'); river(c, 48, '#1d5367');
  c.restore();
  // An amphitheatre steps down to a dark chamber.
  ellipse(c, 341, 281, 110, 76, 'rgba(26,63,64,.14)');
  ellipse(c, 330, 262, 111, 76, '#76958a'); ellipse(c, 330, 248, 111, 76, '#f7f4e3');
  ellipse(c, 330, 248, 88, 59, '#93ad9e'); ellipse(c, 330, 245, 78, 50, '#e9ead5');
  ellipse(c, 330, 244, 59, 38, '#6d8d81'); ellipse(c, 330, 240, 46, 29, '#183d43');
  block(c, 321, 256, 24, 24, 48, '#ef6c42');
  // Three unequal monuments form a second landmark.
  for (let i = 0; i < 3; i++) block(c, 750 + i * 57, 349 - i * 9, 42, 77, 34 + i * 27, i === 2 ? '#ef6c42' : '#fbf8e9');
  // A light bridge crosses the same river visible in the overview.
  c.save(); c.translate(618, 504); c.rotate(.28);
  polygon(c, [[-102, 19], [102, 19], [102, 38], [-102, 38]], '#79958b');
  polygon(c, [[-102, -13], [102, -13], [102, 19], [-102, 19]], '#fff9e9');
  line(c, [[-95, -7], [95, -7]], '#ef6c42', 6); c.restore();
  for (let i = 0; i < 4; i++) {
    polygon(c, [[478 - i * 14, 467 - i * 2], [515 - i * 14, 477 - i * 2], [511 - i * 14, 485 - i * 2], [474 - i * 14, 475 - i * 2]], '#95ad9d');
    polygon(c, [[726 + i * 12, 526 + i * 2], [759 + i * 12, 535 + i * 2], [756 + i * 12, 543 + i * 2], [723 + i * 12, 534 + i * 2]], '#95ad9d');
  }
}
const cameraKeys = [[0, 600, 360, .96], [1.5, 338, 260, 1.62], [3, 817, 292, 1.57], [4.5, 620, 505, 1.62], [6, 600, 360, .96]];
function atlasCamera(seconds) {
  const time = cycle(seconds), i = Math.min(3, Math.floor(time / 1.5));
  // Each arrival holds for 0.6 s across the adjacent segment boundaries.
  const a = cameraKeys[i], b = cameraKeys[i + 1], p = smooth((time - a[0] - .3) / .9);
  return [mix(a[1], b[1], p), mix(a[2], b[2], p), mix(a[3], b[3], p)];
}
export function atlas(c, t) {
  start(c, '#103345');
  const [x, y, zoom] = atlasCamera(t);
  c.translate(600, 360); c.scale(zoom, zoom); c.translate(-x, -y); territory(c);
  c.restore();
}
