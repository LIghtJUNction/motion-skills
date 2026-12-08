/** Four quiet graphic studies. 1200 × 720, six seconds, no font dependency. */
const TAU = Math.PI * 2;
const mod = t => ((t % 6) + 6) % 6;
const clamp = v => Math.min(1, Math.max(0, v));
const ease = v => { const p = clamp(v); return p * p * (3 - 2 * p); };
const mix = (a, b, p) => a + (b - a) * p;

function rect(ctx, x, y, w, h, color, radius = 0) {
  ctx.beginPath();
  if (radius) ctx.roundRect(x, y, w, h, radius);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = color; ctx.fill();
}

function polygon(ctx, points, color) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill();
}

function stroke(ctx, points, color, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}

function clipRect(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
}

// One custom, single-storey glyph. Its counter and stem are drawn as geometry.
function glyph(ctx, color) {
  ctx.beginPath();
  ctx.moveTo(716, 157); ctx.lineTo(821, 157); ctx.lineTo(821, 589);
  ctx.lineTo(716, 589); ctx.lineTo(716, 548);
  ctx.bezierCurveTo(670, 588, 617, 608, 551, 608);
  ctx.bezierCurveTo(412, 608, 311, 512, 311, 380);
  ctx.bezierCurveTo(311, 247, 413, 151, 551, 151);
  ctx.bezierCurveTo(619, 151, 675, 173, 716, 211);
  ctx.closePath();
  ctx.moveTo(707, 380);
  ctx.bezierCurveTo(707, 307, 648, 251, 571, 251);
  ctx.bezierCurveTo(491, 251, 427, 305, 427, 380);
  ctx.bezierCurveTo(427, 456, 491, 509, 571, 509);
  ctx.bezierCurveTo(648, 509, 707, 455, 707, 380);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill('evenodd');
}

// Broad, staggered slices expose a warm underprint and return to one sharp glyph.
// The small horizontal offsets belong to the slices, not to a moving camera.
export function typography(ctx, seconds) {
  const t = mod(seconds), paper = '#ede6da', ink = '#203433', clay = '#c96d4f';
  ctx.save(); rect(ctx, 0, 0, 1200, 720, paper);
  const reveal = ease((t - 0.75) / 1.1) * (1 - ease((t - 3.65) / 1.15));
  const ranges = [[140, 245], [245, 350], [350, 455], [455, 560], [560, 620]];
  if (reveal > 0) {
    ctx.save(); ctx.globalAlpha = reveal;
    ctx.translate(20, 0); glyph(ctx, clay); ctx.restore();
  }
  ranges.forEach(([top, bottom], i) => {
    const open = ease((t - 0.75 - i * 0.095) / 0.85)
      * (1 - ease((t - 3.35 - i * 0.10) / 1.05));
    const shift = [-75, 41, -104, 65, -35][i] * open;
    const shutter = 1 - 0.52 * open;
    ctx.save(); clipRect(ctx, 210, top, 760, bottom - top);
    clipRect(ctx, i % 2 ? 210 + 760 * (1 - shutter) : 210, top,
      760 * shutter, bottom - top);
    ctx.translate(shift, 0); glyph(ctx, ink); ctx.restore();
  });
  ctx.restore();
}

function paperFold(ctx, phase) {
  const drift = 15 * Math.sin(phase);
  rect(ctx, -80, 0, 680, 540, '#d9dfc9');
  polygon(ctx, [[67, 415], [263, 102], [455, 409], [270, 448]], '#b4bea6');
  polygon(ctx, [[60, 387], [250 + drift, 90], [262, 435]], '#e77c51');
  polygon(ctx, [[250 + drift, 90], [453, 391], [262, 435]], '#b8432c');
  polygon(ctx, [[250 + drift, 90], [271 + drift * .4, 121], [262, 435]], '#f4aa78');
}

function printedFold(ctx, phase) {
  rect(ctx, -80, 0, 680, 540, '#e9b28a');
  const crease = 269 + 15 * Math.sin(phase);
  for (let i = -5; i < 17; i++) {
    const y = i * 37;
    polygon(ctx, [[-40, y + 165], [crease, y], [crease, y + 12], [-40, y + 177]], '#a64931');
    polygon(ctx, [[crease, y], [560, y + 185], [560, y + 197], [crease, y + 12]], '#f8e1c2');
  }
  stroke(ctx, [[crease, -20], [crease, 560]], '#703f32', 6);
}

function cutFold(ctx, phase) {
  rect(ctx, -80, 0, 680, 540, '#293c36');
  const bend = 12 * Math.sin(phase);
  polygon(ctx, [[-68, 413], [279 + bend, 61], [584, 372], [568, 548], [286, 243], [-48, 581]], '#dddcc4');
  polygon(ctx, [[279 + bend, 61], [584, 372], [568, 548], [286, 243]], '#dc734a');
  polygon(ctx, [[286, 243], [568, 548], [530, 548], [281, 291], [-48, 620], [-48, 581]], '#8a3d2d');
}

// Related views receive different space in the edit. Their shared crease and
// palette connect a whole paper object, a printed detail, and a cropped section.
export function montage(ctx, seconds) {
  const t = mod(seconds), phase = TAU * t / 6;
  const a = ease((t - 1.25) / .75);
  const b = ease((t - 3.05) / .75);
  const c = ease((t - 4.85) / .75);
  const layouts = [[526, 208, 302], [276, 496, 264], [220, 276, 540]];
  const weights = [1 - a + c, a - b, b - c];
  const widths = layouts[0].map((_, i) => layouts.reduce((n, v, j) => n + v[i] * weights[j], 0));
  ctx.save(); rect(ctx, 0, 0, 1200, 720, '#f1ebdf');
  let x = 70;
  [paperFold, printedFold, cutFold].forEach((draw, i) => {
    const w = widths[i];
    ctx.save(); clipRect(ctx, x, 96, w, 528);
    // A constant image scale reveals context without distorting it.
    ctx.translate(x + w / 2 - 260, 90);
    draw(ctx, phase); ctx.restore(); x += w + 12;
  });
  ctx.restore();
}

function foldedBand(ctx, color) {
  ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
  stroke(ctx, [[150, 480], [422, 208], [694, 480], [966, 208], [1050, 292]], color, 103);
}

// The ribbon stays fixed while a travelling field complements its polarity.
// Field area stays constant; the loop has no whole-frame brightness flash.
export function masks(ctx, seconds) {
  const t = mod(seconds), light = '#f0efe6', dark = '#19342e';
  const travel = (1 - Math.cos(TAU * t / 6)) / 2;
  const boundary = mix(126, 646, travel), width = 428;
  ctx.save(); rect(ctx, 0, 0, 1200, 720, light);
  rect(ctx, boundary, 0, width, 720, dark);
  foldedBand(ctx, dark);
  ctx.save(); clipRect(ctx, boundary, 0, width, 720);
  foldedBand(ctx, light); ctx.restore();
  ctx.restore();
}

function arrowCursor(ctx, x, y, pressed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(pressed ? .92 : 1, pressed ? .92 : 1);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 43); ctx.lineTo(11, 32);
  ctx.lineTo(20, 50); ctx.lineTo(29, 45); ctx.lineTo(20, 28); ctx.lineTo(36, 26);
  ctx.closePath(); ctx.fillStyle = '#15362e'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

function interactionState(t) {
  const value = ease((t - 1.45) / 1.2) * (1 - ease((t - 3.3) / 1.2));
  const handle = [mix(410, 790, value), 573], rest = [928, 614];
  let pointer = rest;
  if (t >= .55 && t < 1.2) {
    const p = ease((t - .55) / .65);
    pointer = [mix(rest[0], 410, p), mix(rest[1], 573, p)];
  } else if (t >= 1.2 && t < 4.8) pointer = handle;
  else if (t >= 4.8 && t < 5.5) {
    const p = ease((t - 4.8) / .7);
    pointer = [mix(410, rest[0], p), mix(573, rest[1], p)];
  }
  return {value, handle, pointer, pressed: t >= 1.3 && t < 4.65};
}

// A visible drag expands an accordion; a reverse drag closes it.
// The handle and the object consume the same value on every frame.
export function interaction(ctx, seconds) {
  const t = mod(seconds), {value, handle, pointer, pressed} = interactionState(t);
  ctx.save(); rect(ctx, 0, 0, 1200, 720, '#edf0e7');
  const span = mix(314, 744, value), panel = span / 7;
  const left = 600 - span / 2, top = 158, bottom = 441;
  const depth = mix(62, 29, value);
  ctx.save(); ctx.globalAlpha = .10;
  polygon(ctx, [[left - 16, 480], [left + span + 50, 480],
    [left + span + 100, 502], [left + 19, 502]], '#25473a');
  ctx.restore();
  for (let i = 0; i < 7; i++) {
    const x = left + panel * i;
    const z0 = i % 2 ? depth : 0, z1 = i % 2 ? 0 : depth;
    const color = i % 2 ? '#b5ccb5' : '#326950';
    polygon(ctx, [[x, top + z0], [x + panel, top + z1],
      [x + panel, bottom + z1], [x, bottom + z0]], color);
    stroke(ctx, [[x, top + z0], [x + panel, top + z1]], i % 2 ? '#d9e4cb' : '#8eb195', 3);
  }
  rect(ctx, 410, 569, 380, 8, '#cfdbcd', 4);
  if (value > 0) rect(ctx, 410, 569, 380 * value, 8, '#326950', 4);
  circle(ctx, handle[0], handle[1] + 3, 23, '#cbd5c6');
  circle(ctx, handle[0], handle[1], 23, pressed ? '#e2ebd8' : '#fafbf4');
  ctx.beginPath(); ctx.arc(handle[0], handle[1], 23, 0, TAU);
  ctx.strokeStyle = '#326950'; ctx.lineWidth = pressed ? 4 : 2.5; ctx.stroke();
  arrowCursor(ctx, pointer[0], pointer[1], pressed);
  ctx.restore();
}

