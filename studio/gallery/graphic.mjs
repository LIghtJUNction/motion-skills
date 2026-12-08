/**
 * Four authored studies for the Motion Skills exhibition.
 * Coordinates are 1200 × 720. Each scene is a deterministic six-second loop.
 * The scenes explain motion mechanisms; the interface is explicitly illustrative.
 */

const TAU = Math.PI * 2;
const mod = (t, n = 6) => ((t % n) + n) % n;
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { const p = clamp(v); return p * p * (3 - 2 * p); };
const mix = (a, b, p) => a + (b - a) * p;

function text(ctx, label, x, y, size, color, weight = 500, align = 'left') {
  ctx.font = `${weight} ${size}px "Gallery Sans", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(label, x, y);
}

function rect(ctx, x, y, w, h, color, radius = 0) {
  ctx.beginPath();
  if (radius) ctx.roundRect(x, y, w, h, radius);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill();
}

function line(ctx, x1, y1, x2, y2, color, width = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}

function footer(ctx, subtitle, cta, color) {
  text(ctx, subtitle, 58, 614, 36, color, 500);
  text(ctx, cta, 58, 674, 29, color, 500);
  line(ctx, 1096, 663, 1140, 663, color, 2.5);
  line(ctx, 1128, 651, 1140, 663, color, 2.5);
  line(ctx, 1128, 675, 1140, 663, color, 2.5);
}

function arrowCursor(ctx, x, y, pressed = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(pressed ? 0.9 : 1, pressed ? 0.9 : 1);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 43); ctx.lineTo(11, 32);
  ctx.lineTo(20, 50); ctx.lineTo(29, 45); ctx.lineTo(20, 28); ctx.lineTo(36, 26);
  ctx.closePath(); ctx.fillStyle = '#172746'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

// A local semantic slot changes while the rest of the sentence stays anchored.
export function typography(ctx, seconds) {
  const t = mod(seconds);
  const ink = '#251b43';
  ctx.save();
  rect(ctx, 0, 0, 1200, 720, '#d9c9ff');
  text(ctx, 'Type, alive.', 58, 136, 88, ink, 700);
  text(ctx, 'MAKE', 58, 330, 190, ink, 800);
  text(ctx, 'IT', 58, 504, 190, ink, 800);

  // One short change in each half of the loop, with long, sharp reading holds.
  let previous = 'MOVE.', next = 'MEAN.', progress = 0;
  if (t >= 1.9 && t < 2.3) progress = ease((t - 1.9) / 0.4);
  else if (t >= 2.3 && t < 4.65) { previous = 'MEAN.'; next = 'MOVE.'; }
  else if (t >= 4.65 && t < 5.05) {
    previous = 'MEAN.'; next = 'MOVE.'; progress = ease((t - 4.65) / 0.4);
  }

  rect(ctx, 330, 345, 810, 182, '#ff795e', 5);
  ctx.save(); ctx.beginPath(); ctx.rect(330, 345, 810, 182); ctx.clip();
  const word = (value, y, alpha) => {
    ctx.globalAlpha = alpha;
    text(ctx, value, 354, y, 157, ink, 800);
  };
  word(previous, 495 - progress * 184, 1);
  if (progress) word(next, 679 - progress * 184, 1);
  ctx.restore();

  // The scale records the changing slot, without moving any readable letter.
  const shift = (1 - Math.cos(TAU * t / 6)) / 2;
  for (let i = 0; i < 12; i++) {
    const x = 870 + i * 22;
    const h = 18 + 36 * Math.sin((i / 11) * Math.PI) * shift;
    rect(ctx, x, 305 - h, 8, h, ink, 4);
  }
  footer(ctx, '保持句意连贯，让文字拥有节奏。', 'Explore typographic motion', ink);
  ctx.restore();
}

// Editorially related views share a coral disc and a stable focal position.
// The surrounding composition changes in three holds instead of recoloring a template.
export function montage(ctx, seconds) {
  const t = mod(seconds);
  const cream = '#f8efd8', ink = '#38231c', orange = '#f26736';
  ctx.save(); rect(ctx, 0, 0, 1200, 720, cream);
  text(ctx, 'Cut on the feeling.', 58, 140, 83, ink, 700);

  ctx.save(); ctx.beginPath(); ctx.rect(58, 193, 1084, 356); ctx.clip();
  rect(ctx, 58, 193, 1084, 356, '#d4d6b2');
  // A slowly traveling editorial boundary joins the first and last views.
  const phase = TAU * t / 6;
  const u = (1 - Math.cos(phase)) / 2;
  const a = ease(clamp((t - 1.45) / 0.42));
  const b = ease(clamp((t - 3.45) / 0.42));
  const c = ease(clamp((t - 5.15) / 0.55));
  const chapter = a - b;
  const third = b - c;

  // The left view shows the same circular motif as an architectural cutout.
  const leftW = 285 + 100 * chapter - 95 * third;
  rect(ctx, 58, 193, leftW, 356, '#d8432e');
  ctx.save(); ctx.beginPath(); ctx.rect(58, 193, leftW, 356); ctx.clip();
  for (let i = 0; i < 9; i++) {
    const x = 65 + i * 42 + 10 * Math.sin(phase);
    rect(ctx, x, 230 + (i % 2) * 35, 21, 360, '#ed8766');
  }
  circle(ctx, 210, 370, 98 + 12 * third, cream);
  circle(ctx, 210, 370, 58 + 12 * third, '#d8432e');
  ctx.restore();

  // Center: an unbroken focal disc, with layers orbiting around its anchor.
  const cx = 650, cy = 370;
  ctx.save(); ctx.translate(cx, cy);
  ctx.rotate(0.16 * Math.sin(phase) + 0.55 * chapter - 0.45 * third);
  rect(ctx, -238 - 35 * third, -220, 476 + 70 * third, 440, '#e7b7e8');
  for (let i = -4; i <= 4; i++) {
    rect(ctx, -330, i * 58 - 14, 660, 24, '#ba79bd');
  }
  ctx.restore();
  circle(ctx, cx, cy, 147, orange);
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 147, 0, TAU); ctx.clip();
  const seam = cx - 64 + 125 * u;
  rect(ctx, seam, cy - 180, 220, 360, '#ffab6a');
  ctx.beginPath(); ctx.ellipse(cx + 57 * Math.sin(phase), cy, 42 + 37 * chapter, 188, -0.3, 0, TAU);
  ctx.strokeStyle = '#f8efd8'; ctx.lineWidth = 20; ctx.stroke();
  ctx.restore();

  // Right: a tightly cropped detail carries the same circles into a new scale.
  const rx = 962 + 28 * chapter;
  rect(ctx, rx, 193, 220, 356, '#38231c');
  ctx.save(); ctx.beginPath(); ctx.rect(rx, 193, 220, 356); ctx.clip();
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(1100 + 18 * Math.sin(phase), 370, 31 + i * 29, -1.65, 1.65);
    ctx.strokeStyle = i % 2 ? '#f8efd8' : '#f26736'; ctx.lineWidth = 13; ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  footer(ctx, '色彩连接镜头，构图延续情绪。', 'Explore palette-led montage', ink);
  ctx.restore();
}

function lattice(ctx, angle) {
  ctx.save(); ctx.translate(600, 373); ctx.rotate(angle);
  // A woven mark rather than a generic blob: each band retains its identity.
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.roundRect(-264, i * 91 - 25, 528, 50, 25); ctx.fill();
  }
  ctx.rotate(Math.PI / 2);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.roundRect(-190, i * 139 - 25, 380, 50, 25); ctx.fill();
  }
  ctx.restore();
}

// Complementary subject and field masks keep the same woven contour visible.
export function masks(ctx, seconds) {
  const t = mod(seconds), phase = TAU * t / 6;
  const dark = '#151515', light = '#f4f1e8';
  ctx.save(); rect(ctx, 0, 0, 1200, 720, dark);
  text(ctx, 'Reveal the unseen.', 58, 139, 84, light, 700);

  const boundary = 600 + 300 * Math.sin(phase);
  const y = 204, h = 341;
  ctx.save(); ctx.beginPath(); ctx.rect(58, y, 1084, h); ctx.clip();
  rect(ctx, boundary, y, 1200 - boundary, h, light);
  const angle = -Math.PI / 6 + 0.09 * (1 - Math.cos(phase));
  ctx.fillStyle = light; lattice(ctx, angle);
  ctx.save(); ctx.beginPath(); ctx.rect(boundary, y, 1200 - boundary, h); ctx.clip();
  ctx.fillStyle = dark; lattice(ctx, angle); ctx.restore();

  // Aperture rings sit in their own fixed coordinate system behind the label plane.
  ctx.save(); ctx.beginPath(); ctx.rect(58, y, Math.max(0, boundary - 58), h); ctx.clip();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(600, 373, 155 + i * 51, 0, TAU);
    ctx.strokeStyle = '#7c7a76'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  footer(ctx, '遮罩打开层次，轮廓保持清晰。', 'Explore masks & inversion', light);
  ctx.restore();
}

function checkmark(ctx, x, y, size, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.beginPath();
  ctx.moveTo(x - size * 0.4, y); ctx.lineTo(x - size * 0.07, y + size * 0.32);
  ctx.lineTo(x + size * 0.45, y - size * 0.35);
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

function pointerPosition(t) {
  const rest = [410, 461], target = [310, 355];
  let p = 0;
  if (t >= 0.75 && t < 1.35) p = ease((t - 0.75) / 0.6);
  else if (t >= 1.35 && t < 1.85) p = 1;
  else if (t >= 1.85 && t < 2.3) p = 1 - ease((t - 1.85) / 0.45);
  else if (t >= 3.8 && t < 4.35) p = ease((t - 3.8) / 0.55);
  else if (t >= 4.35 && t < 4.85) p = 1;
  else if (t >= 4.85 && t < 5.3) p = 1 - ease((t - 4.85) / 0.45);
  return [mix(rest[0], target[0], p), mix(rest[1], target[1], p)];
}

// A single illustrative control toggles a state; the surrounding marks respond
// to that event, settle, and are reset by a second visible activation.
export function interaction(ctx, seconds) {
  const t = mod(seconds), ink = '#193352', blue = '#1f56dc';
  const on = t >= 1.6 && t < 4.6;
  const state = ease((t - 1.6) / 0.18) * (1 - ease((t - 4.6) / 0.18));
  ctx.save(); rect(ctx, 0, 0, 1200, 720, '#eaf0ef');
  text(ctx, 'A click. An echo.', 58, 139, 87, ink, 700);
  rect(ctx, 58, 201, 1084, 350, '#ffffff', 22);
  text(ctx, 'ILLUSTRATIVE UI · 概念演示', 89, 254, 28, '#546a7f', 500);
  line(ctx, 89, 279, 1110, 279, '#dce4eb', 1.5);

  // Stable semantic hit bounds and a persistent, non-color confirmation.
  rect(ctx, 115, 322, 260, 94, '#eaf0f7', 47);
  if (state > 0) {
    ctx.save(); ctx.globalAlpha = state; rect(ctx, 115, 322, 260, 94, blue, 47); ctx.restore();
  }
  text(ctx, on ? 'Active' : 'Activate', 146, 384, 39, on ? '#ffffff' : ink, 600);
  if (on) checkmark(ctx, 330, 368, 28, '#ffffff');
  text(ctx, 'Click → feedback', 115, 477, 30, '#546a7f', 500);

  const eventAge = t - 1.6;
  // Sparse symbols are deliberately placed along the response path.
  const marks = [[575, 395, 0], [738, 343, 1], [894, 411, 2], [1040, 341, 3]];
  const origin = [375, 368];
  let last = origin;
  for (const [x, y] of marks) {
    line(ctx, last[0], last[1], x, y, '#d7e0e9', 2);
    last = [x, y];
  }
  marks.forEach(([x, y, kind], i) => {
    const delay = 0.1 + i * 0.105;
    const age = eventAge - delay;
    const wave = age > 0 && age < 0.7 ? Math.sin(Math.PI * age / 0.7) ** 2 : 0;
    const received = ease(age / 0.18) * (1 - ease((t - 4.6) / 0.18));
    const scale = 1 + 0.13 * wave;
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.strokeStyle = received > 0.95 ? blue : '#8497ab'; ctx.lineWidth = 4;
    ctx.fillStyle = received > 0.95 ? '#e7edff' : '#f3f6f9';
    if (kind === 0) {
      ctx.beginPath(); ctx.roundRect(-37, -37, 74, 74, 18); ctx.fill(); ctx.stroke();
      if (on) checkmark(ctx, 0, 0, 37, blue, received);
      else line(ctx, -13, 0, 13, 0, '#8497ab', 4);
    } else if (kind === 1) {
      ctx.beginPath(); ctx.arc(0, 0, 35, 0, TAU); ctx.fill(); ctx.stroke();
      for (let k = -1; k <= 1; k++) line(ctx, k * 11, -15 - wave * k * 5, k * 11, 15 + wave * k * 5, ctx.strokeStyle, 4);
    } else if (kind === 2) {
      ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.roundRect(-29, -29, 58, 58, 9); ctx.fill(); ctx.stroke();
      ctx.rotate(-Math.PI / 4); circle(ctx, 0, 0, 8, received > 0.95 ? blue : '#8497ab');
    } else {
      ctx.beginPath(); ctx.moveTo(-31, 25); ctx.lineTo(0, -32); ctx.lineTo(31, 25); ctx.closePath(); ctx.fill(); ctx.stroke();
      circle(ctx, 0, 7, 6, received > 0.95 ? blue : '#8497ab');
    }
    if (wave > 0) {
      ctx.globalAlpha = wave * 0.35;
      ctx.beginPath(); ctx.arc(0, 0, 54 + age * 24, 0, TAU); ctx.strokeStyle = blue; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  });

  for (const trigger of [1.6, 4.6]) {
    const age = t - trigger;
    if (age >= 0 && age < 0.38) {
      ctx.save(); ctx.globalAlpha = (1 - age / 0.38) * 0.6;
      ctx.beginPath(); ctx.arc(310, 355, 14 + age * 90, 0, TAU);
      ctx.strokeStyle = blue; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
  }
  const [px, py] = pointerPosition(t);
  arrowCursor(ctx, px, py, Math.abs(t - 1.6) < 0.075 || Math.abs(t - 4.6) < 0.075);
  footer(ctx, '让每次操作，都得到清楚的回应。', 'Explore interaction choreography', ink);
  ctx.restore();
}
