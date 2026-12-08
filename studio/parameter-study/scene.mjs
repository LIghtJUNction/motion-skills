import { sampleParameterGrid } from '../../skills/synchronized-comparison/scripts/parameter-grid.mjs';

export const DURATION = 18;
export const PERIOD = 6;
const TAU = Math.PI * 2;
const DESIGN = Object.freeze({ width: 1200, height: 1200 });
export const AXIS_COLORS = ['#e99b88', '#a9cbb9', '#d9c17c'];
export const PAPER = '#e7e6df';
const MUTED = '#9b9e96';
export const BACKGROUND = '#111310';
export const CAMERA = Object.freeze({ yaw: 0.72, pitch: 0.43, frameScale: 97, surfaceScale: 97 });
const cameraRight = [Math.cos(CAMERA.yaw), -Math.sin(CAMERA.yaw), 0];
const cameraUp = [-Math.sin(CAMERA.yaw) * Math.sin(CAMERA.pitch), -Math.cos(CAMERA.yaw) * Math.sin(CAMERA.pitch), Math.cos(CAMERA.pitch)];
const cameraDepth = [Math.sin(CAMERA.yaw) * Math.cos(CAMERA.pitch), Math.cos(CAMERA.yaw) * Math.cos(CAMERA.pitch), Math.sin(CAMERA.pitch)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mod = (value, divisor) => ((value % divisor) + divisor) % divisor;
const smooth = value => value * value * (3 - 2 * value);

/** Row-major matrices multiply column vectors. No camera transform enters A. */
export function transformPoint(matrix, point) {
  return matrix.map(row => dot(row, point));
}

export function determinant(matrix) {
  const [a, b, c] = matrix;
  return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
}

/** A shared, fixed orthographic projection; x/y are canvas offsets, z is depth. */
export function projectPoint(point, scale = 1) {
  return [dot(cameraRight, point) * scale, -dot(cameraUp, point) * scale, dot(cameraDepth, point)];
}

const half = 0.8;
const cubeVertices = [];
for (const x of [-half, half]) for (const y of [-half, half]) for (const z of [-half, half]) cubeVertices.push([x, y, z]);
const cubeEdges = [];
for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
  if (cubeVertices[a].filter((value, index) => value !== cubeVertices[b][index]).length === 1) cubeEdges.push([a, b]);
}
const cubeFaces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
const cubeGrid = [];
for (let fixed = 0; fixed < 3; fixed++) {
  const varying = [0, 1, 2].filter(index => index !== fixed);
  for (const side of [-half, half]) for (const offset of [-0.4, 0, 0.4]) for (let orientation = 0; orientation < 2; orientation++) {
    const a = [0, 0, 0], b = [0, 0, 0];
    a[fixed] = b[fixed] = side;
    a[varying[orientation]] = b[varying[orientation]] = offset;
    a[varying[1 - orientation]] = -half;
    b[varying[1 - orientation]] = half;
    cubeGrid.push([a, b]);
  }
}
const sphereRadius = 0.95;
const sphereCurves = [];
const samples = 80;
for (const latitude of [-Math.PI / 3, -Math.PI / 6, 0, Math.PI / 6, Math.PI / 3]) {
  sphereCurves.push(Array.from({ length: samples + 1 }, (_, index) => {
    const angle = index / samples * TAU;
    return [Math.cos(latitude) * Math.cos(angle) * sphereRadius, Math.cos(latitude) * Math.sin(angle) * sphereRadius, Math.sin(latitude) * sphereRadius];
  }));
}
for (let meridian = 0; meridian < 6; meridian++) {
  const longitude = meridian / 6 * Math.PI;
  sphereCurves.push(Array.from({ length: samples + 1 }, (_, index) => {
    const angle = index / samples * TAU;
    return [Math.cos(angle) * Math.cos(longitude) * sphereRadius, Math.cos(angle) * Math.sin(longitude) * sphereRadius, Math.sin(angle) * sphereRadius];
  }));
}
export const sourceGeometry = Object.freeze({ cubeVertices, cubeEdges, cubeFaces, cubeGrid, sphereCurves, sphereRadius });

const PANELS = [
  { id: 'rotation', evaluate: input => ({
    name: 'Rotation', formula: 'Rz(θ)', mapping: 'Rz(θ)',
    matrix: [[input.cos, -input.sin, 0], [input.sin, input.cos, 0], [0, 0, 1]],
  }) },
  { id: 'shear', evaluate: input => ({
    name: 'Shear', formula: 'Hxy(k)', mapping: 'k = 0.85 sin θ',
    matrix: [[1, 0.85 * input.sin, 0], [0, 1, 0], [0, 0, 1]],
  }) },
  { id: 'stretch', evaluate: input => {
    const stretch = Math.exp(0.45 * input.sin);
    return { name: 'Stretch', formula: 'D(s, 1/s, 1)', mapping: 's = exp(0.45 sin θ)', matrix: [[stretch, 0, 0], [0, 1 / stretch, 0], [0, 0, 1]] };
  } },
];
const ATTENTION = [
  [0, [1, 1, 1]], [2, [1, 1, 1]], [2.5, [1, 0.34, 0.34]],
  [6, [1, 0.34, 0.34]], [6.5, [0.34, 1, 0.34]],
  [10, [0.34, 1, 0.34]], [10.5, [0.34, 0.34, 1]],
  [14, [0.34, 0.34, 1]], [14.5, [1, 1, 1]], [DURATION, [1, 1, 1]],
];
function attention(seconds) {
  const time = mod(seconds, DURATION);
  for (let index = 1; index < ATTENTION.length; index++) {
    const [end, to] = ATTENTION[index], [start, from] = ATTENTION[index - 1];
    if (time <= end) {
      const blend = smooth((time - start) / (end - start));
      return from.map((value, column) => value + (to[column] - value) * blend);
    }
  }
  return [1, 1, 1];
}

/** Every view is computed before attention is applied. Hidden clocks do not exist. */
export function sceneState(seconds) {
  const sampled = sampleParameterGrid(seconds, { period: PERIOD, panels: PANELS });
  const opacity = attention(seconds);
  return {
    input: sampled.input,
    columns: sampled.panels.map(({ id, value }, index) => ({
      id, ...value, opacity: opacity[index],
      determinant: determinant(value.matrix),
      vertices: cubeVertices.map(point => transformPoint(value.matrix, point)),
      basis: [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(point => transformPoint(value.matrix, point)),
      marker: transformPoint(value.matrix, [sphereRadius, 0, 0]),
    })),
  };
}

function line(ctx, a, b, color, width = 1, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
}
function label(ctx, text, x, y, size, color = PAPER, align = 'left', weight = 400, alpha = 1, mono = false) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${weight} ${size}px ${mono ? 'DejaVu Sans Mono, monospace' : 'DejaVu Sans, sans-serif'}`;
  ctx.fillText(text, x, y);
}
function arrow(ctx, start, end, color, alpha = 1) {
  line(ctx, start, end, color, 2.3, alpha);
  const angle = Math.atan2(end[1] - start[1], end[0] - start[0]);
  const length = 8;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(end[0], end[1]);
  ctx.lineTo(end[0] - length * Math.cos(angle - 0.38), end[1] - length * Math.sin(angle - 0.38));
  ctx.lineTo(end[0] - length * Math.cos(angle + 0.38), end[1] - length * Math.sin(angle + 0.38));
  ctx.closePath(); ctx.fill();
}
const located = (point, center, scale) => {
  const projected = projectPoint(point, scale);
  return [projected[0] + center[0], projected[1] + center[1], projected[2]];
};
const fixedNumber = value => (Math.abs(value) < 0.005 ? 0 : value).toFixed(2).replace('-', '−');

function drawMatrix(ctx, matrix, x, y, opacity) {
  const dx = 100, dy = 39;
  for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) {
    label(ctx, fixedNumber(matrix[row][column]), x + (column - 1) * dx, y + row * dy,
      30, AXIS_COLORS[column], 'center', 400, opacity * (Math.abs(matrix[row][column]) < 0.005 ? 0.42 : 0.98), true);
  }
  ctx.strokeStyle = PAPER; ctx.globalAlpha = opacity * 0.65; ctx.lineWidth = 1.1;
  for (const sign of [-1, 1]) {
    const edge = x + sign * 160;
    ctx.beginPath(); ctx.moveTo(edge - sign * 7, y - 31);
    ctx.lineTo(edge, y - 31); ctx.lineTo(edge, y + 88); ctx.lineTo(edge - sign * 7, y + 88); ctx.stroke();
  }
}

function drawFrame(ctx, column, center) {
  const scale = CAMERA.frameScale, opacity = column.opacity;
  const points = column.vertices.map(point => located(point, center, scale));
  const original = cubeVertices.map(point => located(point, center, scale));
  ctx.setLineDash([3, 5]);
  for (const [a, b] of cubeEdges) line(ctx, original[a], original[b], '#9fa699', 0.8, opacity * 0.28);
  ctx.setLineDash([]);
  for (let axis = 0; axis < 3; axis++) {
    const a = [0, 0, 0], b = [0, 0, 0]; a[axis] = -1.58; b[axis] = 1.58;
    line(ctx, located(a, center, scale), located(b, center, scale), '#9fa699', 0.65, opacity * 0.23);
    const labelPoint = located(b, center, scale);
    label(ctx, ['x', 'y', 'z'][axis], labelPoint[0] + 3, labelPoint[1] + 5, 16, AXIS_COLORS[axis], 'center', 400, opacity * 0.72);
  }
  const faces = cubeFaces.map(face => ({ face, depth: face.reduce((sum, index) => sum + points[index][2], 0) / 4 })).sort((a, b) => a.depth - b.depth);
  for (const { face, depth } of faces) {
    ctx.globalAlpha = opacity * (depth > 0 ? 0.045 : 0.018); ctx.fillStyle = PAPER;
    ctx.beginPath(); face.forEach((index, corner) => corner ? ctx.lineTo(points[index][0], points[index][1]) : ctx.moveTo(points[index][0], points[index][1])); ctx.closePath(); ctx.fill();
  }
  for (const segment of cubeGrid) {
    const [a, b] = segment.map(point => located(transformPoint(column.matrix, point), center, scale));
    const depth = (a[2] + b[2]) / 2;
    line(ctx, a, b, PAPER, 0.65, opacity * (depth > 0 ? 0.25 : 0.11));
  }
  const edges = cubeEdges.map(edge => ({ edge, depth: (points[edge[0]][2] + points[edge[1]][2]) / 2 })).sort((a, b) => a.depth - b.depth);
  for (const { edge: [a, b], depth } of edges) line(ctx, points[a], points[b], PAPER, depth > 0 ? 1.6 : 0.95, opacity * (depth > 0 ? 0.94 : 0.4));
  column.basis.map((point, axis) => ({ point, axis, depth: dot(cameraDepth, point) })).sort((a, b) => a.depth - b.depth).forEach(({ point, axis }) => {
    arrow(ctx, center, located(point, center, scale), AXIS_COLORS[axis], opacity * 0.97);
  });
  ctx.globalAlpha = opacity; ctx.fillStyle = PAPER;
  ctx.beginPath(); ctx.arc(center[0], center[1], 3.1, 0, TAU); ctx.fill();
}

function drawSurface(ctx, column, center) {
  const scale = CAMERA.surfaceScale, opacity = column.opacity;
  const layers = [[], [], []];
  for (const curve of sphereCurves) {
    const projected = curve.map(point => located(transformPoint(column.matrix, point), center, scale));
    for (let index = 1; index < projected.length; index++) {
      const a = projected[index - 1], b = projected[index];
      const depth = (a[2] + b[2]) / 2;
      layers[depth < -0.18 ? 0 : depth < 0.18 ? 1 : 2].push([a, b]);
    }
  }
  for (let layer = 0; layer < layers.length; layer++) {
    ctx.globalAlpha = opacity * [0.18, 0.4, 0.79][layer]; ctx.strokeStyle = PAPER; ctx.lineWidth = [0.8, 0.95, 1.25][layer];
    ctx.beginPath();
    for (const [a, b] of layers[layer]) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
  }
  const marker = located(column.marker, center, scale);
  line(ctx, center, marker, AXIS_COLORS[0], 1.3, opacity * 0.62);
  ctx.globalAlpha = opacity; ctx.fillStyle = AXIS_COLORS[0];
  ctx.beginPath(); ctx.arc(marker[0], marker[1], 4, 0, TAU); ctx.fill();
  ctx.fillStyle = PAPER; ctx.globalAlpha = opacity * 0.8;
  ctx.beginPath(); ctx.arc(center[0], center[1], 2.2, 0, TAU); ctx.fill();
}

function drawParameter(ctx, input) {
  const center = [908, 80], radius = 31;
  ctx.globalAlpha = 1; ctx.strokeStyle = '#50574e'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(...center, radius, 0, TAU); ctx.stroke();
  ctx.strokeStyle = PAPER; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(...center, radius, -Math.PI / 2, input.theta - Math.PI / 2); ctx.stroke();
  const endpoint = [center[0] + Math.sin(input.theta) * (radius - 7), center[1] - Math.cos(input.theta) * (radius - 7)];
  line(ctx, center, endpoint, PAPER, 1.3);
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(...center, 2.7, 0, TAU); ctx.fill();
  label(ctx, 'θ', 965, 89, 34, PAPER);
  label(ctx, `${Math.floor(input.theta / TAU * 360 + 1e-7).toString().padStart(3, '0')}°`, 1128, 89, 32, PAPER, 'right', 400, 1, true);
  ['x', 'y', 'z'].forEach((axis, index) => label(ctx, axis, 989 + index * 52, 122, 17, AXIS_COLORS[index], 'center'));
}

function renderStudy(ctx, seconds, width, height, overview) {
  const state = sceneState(seconds);
  if (overview) for (const column of state.columns) column.opacity = 1;
  ctx.fillStyle = BACKGROUND; ctx.fillRect(0, 0, width, height);
  const scale = Math.min(width / DESIGN.width, height / DESIGN.height);
  ctx.save(); ctx.translate((width - DESIGN.width * scale) / 2, (height - DESIGN.height * scale) / 2); ctx.scale(scale, scale);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  label(ctx, 'One signal, three forms.', 58, 80, 43, PAPER, 'left', 500);
  label(ctx, 'The same angle. A different operation.', 61, 117, 20, MUTED);
  drawParameter(ctx, state.input);
  line(ctx, [60, 157], [1140, 157], PAPER, 0.7, 0.14);
  const centers = [220, 600, 980];
  state.columns.forEach((column, index) => {
    const x = centers[index];
    label(ctx, column.name, x, 215, 31, PAPER, 'center', 500, column.opacity);
    label(ctx, column.mapping, x, 249, 26, MUTED, 'center', 400, column.opacity);
    drawMatrix(ctx, column.matrix, x, 304, column.opacity);
    drawFrame(ctx, column, [x, 572]);
    drawSurface(ctx, column, [x, 913]);
    label(ctx, `det A  ${fixedNumber(column.determinant)}`, x, 1080, 20, PAPER, 'center', 400, column.opacity * 0.85, true);
  });
  label(ctx, 'FRAME', 60, 421, 22, MUTED, 'left', 400, 0.8);
  label(ctx, 'SURFACE', 60, 765, 22, MUTED, 'left', 400, 0.8);
  line(ctx, [60, 1121], [1140, 1121], PAPER, 0.7, 0.14);
  label(ctx, 'Fixed camera · one shared scale · det A = 1', 600, 1160, 26, MUTED, 'center');
  ctx.restore();
}

/** Eighteen-second editorial loop; attention does not alter the model. */
export function render(ctx, seconds, width, height) {
  renderStudy(ctx, seconds, width, height, false);
}

/** Six-second, fully visible loop for a concise GIF comparison. */
export function renderOverview(ctx, seconds, width, height) {
  renderStudy(ctx, seconds, width, height, true);
}
