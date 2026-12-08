import { createGestureField, controlAt, fieldValue, screenToDomain } from '../skills/abstract-field-sculpture/scripts/gesture-response.mjs';

export const STUDY_DURATION = 12;
export const SOUND_EVENTS = [
  { id: 'light-input-a', at: 0.6, kind: 'gesture-start' },
  { id: 'light-input-b', at: 1.2, kind: 'gesture-start' },
  { id: 'light-release-a', at: 3.8, kind: 'gesture-release' },
  { id: 'light-release-b', at: 4.5, kind: 'gesture-release' },
  { id: 'light-result', at: 5.2, kind: 'result-hold' },
  { id: 'contact-scene', at: 6, kind: 'scene-change' },
  { id: 'contact-start', at: 6.6, kind: 'gesture-start' },
  { id: 'depth-peak', at: 7.8, kind: 'control-peak' },
  { id: 'depth-reverse', at: 8.7, kind: 'control-reversal' },
  { id: 'depth-final', at: 9.6, kind: 'control-peak' },
  { id: 'contact-release', at: 10.2, kind: 'gesture-release' },
  { id: 'contact-result', at: 10.8, kind: 'result-hold' }
];
export const READING_RESTS = [{ start: 5.2, end: 6 }, { start: 10.8, end: 12 }];

const lightMatrix = [960, 0, 0, 320, 120, 190];
const recordedPath = (id, rows) => ({ id, points: rows.map(([time, x, y, pressure = 1]) => {
  const [u, v] = screenToDomain([x, y], lightMatrix);
  return { time, x: u, y: v, pressure };
}) });
const authoredPath = (start, end, position) => Array.from({ length: 49 }, (_, index) => {
  const phase = index / 48;
  return [start + (end - start) * phase, ...position(phase), 0.55 + 0.45 * Math.sin(Math.PI * phase)];
});
const sampleLight = createGestureField({ decaySeconds: 1.05, lifetimeSeconds: 3.2, gestures: [
  recordedPath('a', authoredPath(0.6, 3.8, p => [130 + 910 * p, 365 - 90 * Math.sin(p * Math.PI * 3) - 30 * p])),
  recordedPath('b', authoredPath(1.2, 4.5, p => [1030 - 880 * p, 450 - 190 * p + 55 * Math.sin(p * Math.PI)]))
] });
const sampleContact = createGestureField({ decaySeconds: 4, lifetimeSeconds: 7, gestures: [{ id: 'contact', points: [
  { time: 0.6, x: 0.22, y: 0.66, pressure: 0.7 },
  { time: 1.5, x: 0.36, y: 0.5, pressure: 1 },
  { time: 2.6, x: 0.49, y: 0.51, pressure: 1 },
  { time: 3.6, x: 0.68, y: 0.37, pressure: 0.8 },
  { time: 4.2, x: 0.77, y: 0.43, pressure: 0.4 }
] }] });
const depthKeys = [{ time: 0, value: 0.2 }, { time: 0.6, value: 0.2 }, { time: 1.8, value: 0.9 },
  { time: 2.7, value: 0.35 }, { time: 3.6, value: 0.82 }, { time: 6, value: 0.82 }];

function label(ctx, value, x, y, size, color, weight = 500, align = 'left') {
  ctx.font = `${weight} ${size}px "DejaVu Sans", sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}
function circle(ctx, x, y, radius, fill) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}
function pointer(ctx, x, y, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.lineTo(7, 19);
  ctx.lineTo(13, 30); ctx.lineTo(19, 27); ctx.lineTo(12, 16); ctx.lineTo(24, 15);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#0c2429'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
function project([a, b, c, d, e, f], x, y) { return [a * x + c * y + e, b * x + d * y + f]; }

export function renderLightStudy(ctx, seconds) {
  const state = sampleLight(seconds);
  const background = ctx.createLinearGradient(0, 0, 1200, 675);
  background.addColorStop(0, '#0b2529'); background.addColorStop(1, '#07171d');
  ctx.fillStyle = background; ctx.fillRect(0, 0, 1200, 675);
  label(ctx, 'A shared field.', 58, 99, 48, '#e6f2e8', 500);
  label(ctx, 'ILLUSTRATIVE', 1142, 73, 12, '#739593', 400, 'right');

  // Domain guides stay fixed while two inputs deposit their own histories.
  ctx.lineWidth = 1;
  for (let row = 0; row < 7; row++) {
    ctx.strokeStyle = '#18343a'; ctx.beginPath();
    ctx.moveTo(112, 184 + row * 58); ctx.lineTo(1088, 184 + row * 58); ctx.stroke();
  }
  const colors = { a: [143, 226, 204], b: [241, 183, 123] };
  for (const id of ['a', 'b']) {
    const points = state.deposits.filter(point => point.id === id);
    const [r, g, b] = colors[id];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1], to = points[index];
      const alpha = Math.min(1, to.weight * 60);
      const [x0, y0] = project(lightMatrix, from.x, from.y);
      const [x1, y1] = project(lightMatrix, to.x, to.y);
      for (const [width, strength] of [[56, 0.025], [32, 0.07], [16, 0.14], [4, 0.8]]) {
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * strength})`;
        ctx.lineWidth = width * (0.3 + 0.7 * alpha); ctx.stroke();
      }
    }
  }
  for (const input of state.pointers) {
    if (!input.active) continue;
    const [x, y] = project(lightMatrix, input.x, input.y);
    const color = input.id === 'a' ? '#d8fff1' : '#ffe2ba';
    circle(ctx, x, y, 7, color); pointer(ctx, x + 2, y - 5, color);
  }
  label(ctx, 'Two inputs. Independent histories.', 58, 612, 22, '#b4cfca', 400);
  label(ctx, '01', 1142, 612, 18, '#739593', 400, 'right');
}

export function renderContactStudy(ctx, seconds) {
  const state = sampleContact(seconds), depth = controlAt(depthKeys, seconds);
  ctx.fillStyle = '#f4f0e7'; ctx.fillRect(0, 0, 1200, 675);
  label(ctx, 'Leave an impression.', 58, 99, 48, '#303e36', 500);
  label(ctx, 'ILLUSTRATIVE', 1142, 73, 12, '#8c8a78', 400, 'right');

  // A visible continuous control owns the deformation amplitude.
  label(ctx, 'DEPTH', 58, 245, 14, '#6e7c6d', 600);
  label(ctx, depth.toFixed(2), 58, 305, 42, '#385a4a', 400);
  ctx.beginPath(); ctx.moveTo(64, 355); ctx.lineTo(262, 355);
  ctx.strokeStyle = '#d5d4c4'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(64, 355); ctx.lineTo(64 + 198 * depth, 355);
  ctx.strokeStyle = '#5c8168'; ctx.stroke();
  circle(ctx, 64 + 198 * depth, 355, 9, '#5c8168');
  label(ctx, 'Continuous control', 58, 404, 16, '#7c8575', 400);

  const origin = [370, 165], surfaceW = 750, surfaceH = 365;
  ctx.fillStyle = '#e7dfcf'; ctx.beginPath(); ctx.roundRect(origin[0], origin[1], surfaceW, surfaceH, 5); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.rect(origin[0], origin[1], surfaceW, surfaceH); ctx.clip();
  const heightAt = (u, v) => fieldValue([u, v], state.deposits, { radius: 0.105 }) * depth * 90;
  // Each horizontal row keeps its domain identity while the contact patch lifts it.
  for (let row = 0; row <= 23; row++) {
    const v = row / 23;
    ctx.beginPath();
    for (let col = 0; col <= 76; col++) {
      const u = col / 76, lift = heightAt(u, v);
      const x = origin[0] + u * surfaceW, y = origin[1] + v * surfaceH - lift;
      if (col === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = row % 2 ? '#b4a58d' : '#faf6e9'; ctx.lineWidth = row % 2 ? 1.6 : 2.8; ctx.stroke();
  }
  for (let col = 0; col <= 12; col++) {
    const u = col / 12; ctx.beginPath();
    for (let row = 0; row <= 28; row++) {
      const v = row / 28, x = origin[0] + u * surfaceW, y = origin[1] + v * surfaceH - heightAt(u, v);
      if (row === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#c9bea8'; ctx.lineWidth = 1; ctx.stroke();
  }
  const input = state.pointers[0];
  if (input.active) {
    const x = origin[0] + input.x * surfaceW;
    const y = origin[1] + input.y * surfaceH - heightAt(input.x, input.y);
    ctx.beginPath(); ctx.ellipse(x, y, 13 + depth * 8, 6 + depth * 4, -0.15, 0, Math.PI * 2);
    ctx.strokeStyle = '#886c49'; ctx.lineWidth = 1.5; ctx.stroke();
    circle(ctx, x, y, 4, '#886c49');
  }
  ctx.restore();
  label(ctx, 'The gesture ends. Its response remains.', 58, 612, 22, '#65735f', 400);
  label(ctx, '02', 1142, 612, 18, '#8c8a78', 400, 'right');
}

export function render(ctx, seconds, width, height) {
  const time = Math.max(0, Math.min(STUDY_DURATION, seconds));
  ctx.save(); ctx.scale(width / 1200, height / 675);
  if (time < 6) renderLightStudy(ctx, time);
  else renderContactStudy(ctx, time - 6);
  ctx.restore();
}
