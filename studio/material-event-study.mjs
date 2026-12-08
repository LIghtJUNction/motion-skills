/** Two authored material illustrations; no recorded footage or physical-performance claim. */
import { compileMaterialEvent, sampleMaterialEvent } from '../skills/material-event-cinema/scripts/event-timeline.mjs';

export const STUDY_DURATION = 16;
export const DURATION = STUDY_DURATION;
export const SOUND_EVENTS = [
  { id: 'ribbon-load', at: 1.8, kind: 'tension' },
  { id: 'ribbon-release', at: 3.6, kind: 'release' },
  { id: 'ribbon-dispersal', at: 4.35, kind: 'texture' },
  { id: 'ribbon-aftermath', at: 5.1, kind: 'aftermath' },
  { id: 'shell-entry', at: 8, kind: 'transition' },
  { id: 'shell-load', at: 9.3, kind: 'tension' },
  { id: 'shell-release', at: 10.8, kind: 'release' },
  { id: 'shell-aftermath', at: 11.9, kind: 'aftermath' },
  { id: 'material-tail', at: 15.2, kind: 'tail' },
];
const TAU = Math.PI * 2, RIBBON_COUNT = 48, SHELL_COUNT = 48;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { const v = clamp(x); return v * v * (3 - 2 * v); };
const ribbonCurve = (u, t) => {
  const load = ease((t - 0.5) / 3.1);
  return [0.15 + 0.69 * u + 0.045 * Math.sin(TAU * u) * load,
    0.74 - 0.43 * u - 0.23 * Math.sin(Math.PI * u) * load + 0.06 * Math.sin(TAU * u) * (1 - load)];
};
const shellAngle = u => TAU * ((u * 2) % 1) + (u < 0.5 ? 0 : 0.11);
const shellRadius = (u, t) => (u < 0.5 ? 0.16 : 0.10) * (0.72 + 0.5 * ease((t - 0.4) / 2.4));
const shellCurve = (u, t) => {
  const a = shellAngle(u), r = shellRadius(u, t);
  return [0.58 + r * Math.cos(a), 0.48 + 1.12 * r * Math.sin(a)];
};
function sourceFor(curve) {
  return (u, t) => {
    const h = 1e-4, before = curve(u, t - h), after = curve(u, t + h);
    return { position: curve(u, t), velocity: after.map((v, i) => (v - before[i]) / (2 * h)) };
  };
}
const ribbonSource = sourceFor(ribbonCurve), shellSource = sourceFor(shellCurve);

export const RIBBON_EVENT = compileMaterialEvent({
  id: 'ribbon', phases: [{ id: 'gather', duration: 1.8 }, { id: 'stretch', duration: 1.8 },
    { id: 'release', duration: 1.5 }, { id: 'aftermath', duration: 2.9 }],
  fragments: Array.from({ length: RIBBON_COUNT }, (_, i) => ({
    id: `strip-${i}`, u: (i + 0.5) / RIBBON_COUNT,
    detach: { phase: 'release', progress: (RIBBON_COUNT - 1 - i) / (RIBBON_COUNT - 1) },
    lifetime: 4.5, fade: 1.3, drag: 0.55,
    impulse: [0.035 + 0.045 * Math.sin(i * 0.77), -0.10 - 0.06 * Math.cos(i * 0.51)],
    acceleration: [-0.015, 0.075],
  })),
});
export const SHELL_EVENT = compileMaterialEvent({
  id: 'shell', phases: [{ id: 'gather', duration: 1.3 }, { id: 'inflate', duration: 1.5 },
    { id: 'release', duration: 1.1 }, { id: 'aftermath', duration: 4.1 }],
  fragments: Array.from({ length: SHELL_COUNT }, (_, i) => {
    const u = (i + 0.5) / SHELL_COUNT, a = shellAngle(u);
    return { id: `cell-${i}`, u, detach: { phase: 'release', progress: i / (SHELL_COUNT - 1) },
      lifetime: 4.8, fade: 1.6, drag: 0.9,
      impulse: [0.11 * Math.cos(a) - 0.025 * Math.sin(a), 0.09 * Math.sin(a)],
      acceleration: [-0.015, 0.018],
    };
  }),
});

function ribbonCorners(u, t) {
  const a = ribbonCurve(Math.max(0, u - 0.5 / RIBBON_COUNT), t);
  const b = ribbonCurve(Math.min(1, u + 0.5 / RIBBON_COUNT), t);
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
  const thickness = 0.044 * (0.65 + 0.35 * Math.sin(Math.PI * u));
  const n = [-dy / length * thickness, dx / length * thickness];
  return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]],
    [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
}
function shellCorners(u, t) {
  const a = shellAngle(u), r = shellRadius(u, t), half = Math.PI / 24 * 0.96;
  const point = (angle, radius) => [0.58 + radius * Math.cos(angle), 0.48 + 1.12 * radius * Math.sin(angle)];
  return [point(a - half, r * 0.69), point(a + half, r * 0.69),
    point(a + half, r * 1.23), point(a - half, r * 1.23)];
}
function polygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}
function drawPiece(ctx, item, index, seconds, curve, corners, dark) {
  if (item.opacity === 0) return;
  const t = item.state === 'attached' ? seconds : item.birth;
  const origin = curve(item.u, t), points = corners(item.u, t);
  ctx.save();
  ctx.globalAlpha *= item.opacity;
  ctx.translate(...item.position);
  ctx.rotate(item.age * (dark ? 0.22 * Math.sin(index * 1.13) : 0.32 * Math.cos(index * 0.7)));
  ctx.translate(-origin[0], -origin[1]);
  const shade = ctx.createLinearGradient(points[0][0], points[0][1], points[2][0], points[2][1]);
  if (dark) {
    shade.addColorStop(0, '#e8fff6');
    shade.addColorStop(0.2, '#77c9bc');
    shade.addColorStop(0.65, '#22594f');
    shade.addColorStop(1, '#9cddd0');
  } else {
    shade.addColorStop(0, index % 2 ? '#e4b19d' : '#bf735c');
    shade.addColorStop(0.4, '#d99177');
    shade.addColorStop(1, '#8d473b');
  }
  polygon(ctx, points);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = dark ? '#ddfff540' : '#fff5e749';
  ctx.lineWidth = 0.0008;
  ctx.stroke();
  ctx.restore();
}

export function render(ctx, seconds, width, height) {
  const time = Math.max(0, Math.min(STUDY_DURATION, seconds));
  const dark = time < 8, t = dark ? time : time - 8;
  const event = dark ? RIBBON_EVENT : SHELL_EVENT;
  const state = sampleMaterialEvent(event, t, dark ? ribbonSource : shellSource);
  ctx.save();
  ctx.scale(width, height);
  ctx.fillStyle = dark ? '#091714' : '#f5f1e7';
  ctx.fillRect(0, 0, 1, 1);
  const light = ctx.createRadialGradient(dark ? 0.53 : 0.69, dark ? 0.43 : 0.39, 0,
    dark ? 0.53 : 0.69, dark ? 0.43 : 0.39, 0.62);
  light.addColorStop(0, dark ? '#31584b66' : '#fffdf6cc');
  light.addColorStop(1, dark ? '#09171400' : '#f5f1e700');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 1, 1);
  ctx.globalAlpha = ease(t / 0.45) * (1 - ease((t - 7.4) / 0.6));
  for (let i = 0; i < state.fragments.length; i++) {
    drawPiece(ctx, state.fragments[i], i, t, dark ? ribbonCurve : shellCurve, dark ? ribbonCorners : shellCorners, dark);
  }
  ctx.restore();
}
