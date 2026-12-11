// An illustrative deformation. Light, strand displacement and camera angle
// share one phase so the timing study changes no other part of the scene.
import { motionTrack } from '../../scripts/motion-track.mjs';

const { cos, sin, exp, PI } = Math;
const tau = 2 * PI;

export function phaseAt(t, events, held = false) {
  const keys = events.filter(e => e.kind === 'phase').map(e => [e.at, e.radians]);
  if (held) return keys.findLast(([at]) => t >= at)[1];
  return motionTrack(keys)(t).value;
}

export function render(ctx, seconds, width, height, plan) {
  const phase = phaseAt(seconds, plan.events, plan.shots[0].held);
  const yaw = 0.3 * phase;
  function project(a, b) {
    const radius = 1.4 + 0.28 * cos(b) + 0.28 * cos(3 * a + b * 0.4 + phase);
    const z = sin(a) * radius, x = cos(a) * radius;
    const lift = exp(-4 * (1 - cos(a - phase)));
    const y = 0.46 * sin(2 * a + 0.7 * phase) + 0.24 * sin(b) + 0.33 * lift;
    const depth = z * cos(yaw) - x * sin(yaw), scale = 550 / (4.55 + depth);
    return [320 + (x * cos(yaw) + z * sin(yaw)) * scale, 187 + (y * 0.92 + depth * 0.28) * scale, scale];
  }

  ctx.save();
  ctx.fillStyle = '#05090f';
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width / 2, height / 2);
  const fit = Math.min(width / 640, height / 360);
  ctx.scale(fit, fit);
  ctx.translate(-320, -180);
  ctx.globalCompositeOperation = 'lighter';
  const [x, y, size] = project(phase, 0);
  function glow(radius, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
  function strand(b, start, span, count, color, weight) {
    ctx.beginPath();
    for (let i = 0; i <= count; i++) {
      const [px, py] = project(start + span * i / count, b);
      ctx.lineTo(px, py);
    }
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  glow(135, 'rgba(236,52,4,.23)');
  for (let k = 0; k < 64; k++) {
    const accent = k % 8 === 0;
    strand(tau * k / 64, 0, tau, 180, accent ? 'rgba(143,201,232,.5)' : 'rgba(42,111,168,.25)', accent ? 0.87 : 0.43);
  }
  for (let k = 0; k < 16; k++) strand(tau * k / 16, phase, -0.48, 64, 'rgba(246,96,19,.69)', 1.05);
  glow(20, '#ff6d10');
  glow(9, '#ffd897');
  ctx.fillStyle = '#fffff4';
  ctx.beginPath();
  ctx.arc(x, y, size * 0.032, 0, tau);
  ctx.fill();
  ctx.restore();
}
