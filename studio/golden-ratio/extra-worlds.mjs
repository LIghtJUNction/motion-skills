/** Four original flat constructions; coordinates are authored at 1920 × 1080. */
const W = 1920, H = 1080, PHI = (1 + Math.sqrt(5)) / 2;
const cream = '#eee9df', ink = '#171917', rust = '#bb4e30', sage = '#8f9d8c', cobalt = '#2446a8';
const mix = (a, b, t) => a + (b - a) * t;

function fill(c, color) { c.fillStyle = color; c.fillRect(0, 0, W, H); }
function polygon(c, points, color) {
  c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
  c.closePath(); c.fillStyle = color; c.fill();
}
function stroke(c, points, color, width = 2) {
  c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
  c.lineWidth = width; c.strokeStyle = color; c.lineJoin = 'miter'; c.stroke();
}

function bars(c, time, variant) {
  const reverse = variant % 2 !== 0, ground = reverse ? ink : cream;
  const top = reverse ? sage : rust, face = reverse ? cream : ink;
  fill(c, ground);
  c.save();
  if (reverse) { c.translate(W, H); c.rotate(Math.PI); }
  const phase = Math.sin(time * .47), x0 = 260, y0 = 215;
  for (let i = 4; i >= 0; i--) {
    const length = 1280 / Math.pow(PHI, i * .25), depth = 56 + i * 3;
    const x = x0 + i * 88, y = y0 + i * 139 + phase * 4;
    const rise = 30 + i * 3, split = length / PHI;
    const project = u => [x + u, y - u * .09];
    const a = project(0), b = project(length), m = project(split);
    polygon(c, [a, b, [b[0] + depth, b[1] + depth * .7], [a[0] + depth, a[1] + depth * .7]], face);
    polygon(c, [a, b, [b[0], b[1] - rise], [a[0], a[1] - rise]], face);
    polygon(c, [[a[0], a[1] - rise], [m[0], m[1] - rise], [m[0] + depth, m[1] + depth * .7 - rise], [a[0] + depth, a[1] + depth * .7 - rise]], top);
    polygon(c, [[m[0], m[1] - rise], [b[0], b[1] - rise], [b[0] + depth, b[1] + depth * .7 - rise], [m[0] + depth, m[1] + depth * .7 - rise]], ground);
    stroke(c, [[m[0], m[1] - rise], [m[0] + depth, m[1] + depth * .7 - rise], [m[0] + depth, m[1] + depth * .7]], face, 3);
  }
  c.restore();
}

function pixels(c, time, variant) {
  const dark = variant % 2 === 0, ground = dark ? ink : cream, body = dark ? cream : ink;
  fill(c, ground);
  const cell = 29, cx = dark ? 1120 : 870, cy = 535;
  const rx = 375, ry = 284, stem = 86, height = 900;
  const splitY = (cy - height / 2) + height / PHI;
  const drift = Math.sin(time * .55) * 2;
  for (let row = -16; row <= 16; row++) {
    for (let col = -15; col <= 15; col++) {
      const x = col * cell, y = row * cell;
      const ellipse = (x / rx) ** 2 + (y / ry) ** 2;
      const ring = ellipse <= 1.04 && ellipse >= .47;
      const stemCell = Math.abs(x) < stem && Math.abs(y) < height / 2;
      if (!ring && !stemCell) continue;
      c.fillStyle = cy + y > splitY ? (dark ? sage : rust) : body;
      const gap = (row + col + 60) % 7 === 0 ? 5 : 3;
      c.fillRect(cx + x - cell / 2 + drift, cy + y - cell / 2, cell - gap, cell - gap);
    }
  }
  // Two blocks expose the same division independently of the glyph's shape.
  const rulerX = dark ? 210 : 1550, whole = 330, a = whole / PHI;
  c.fillStyle = body; c.fillRect(rulerX, 373, 53, a);
  c.fillStyle = dark ? sage : rust; c.fillRect(rulerX, 373 + a + 9, 53, whole - a);
}

function lens(c, time, variant) {
  const vertical = variant % 2 !== 0, ground = vertical ? ink : cream;
  const lattice = vertical ? sage : ink, accent = vertical ? cream : cobalt;
  fill(c, ground);
  const cx = vertical ? 970 : 1100, cy = 540;
  const height = vertical ? 684 : 438, width = vertical ? height / PHI : height * PHI;
  const phase = time * .22;
  c.save(); c.beginPath(); c.rect(140, 110, 1640, 860); c.clip();
  for (let j = -50; j <= 100; j++) {
    c.beginPath();
    for (let k = 0; k <= 90; k++) {
      const x = 100 + k * 19;
      const dx = (x - cx) / 650;
      const curve = 62 * Math.exp(-dx * dx * 1.4) * Math.sin(j * .075 + phase);
      const y = j * 17 + x * (vertical ? -.25 : .21) + curve;
      c[k ? 'lineTo' : 'moveTo'](x, y);
    }
    c.strokeStyle = lattice; c.lineWidth = j % 6 === 0 ? 1.7 : .9; c.stroke();
  }
  for (let j = -25; j <= 95; j++) {
    const x = j * 23 + Math.sin(phase) * 3;
    stroke(c, [[x, 100], [x + (vertical ? 430 : -390), 980]], lattice, .7);
  }
  c.restore();
  c.fillStyle = ground; c.fillRect(cx - width / 2, cy - height / 2, width, height);
  c.strokeStyle = accent; c.lineWidth = 5; c.strokeRect(cx - width / 2, cy - height / 2, width, height);
  const inset = 26;
  c.strokeStyle = lattice; c.lineWidth = 1;
  c.strokeRect(cx - width / 2 + inset, cy - height / 2 + inset, width - 2 * inset, height - 2 * inset);
  // The window contains the same growth relation at an isolated inspection scale.
  c.save(); c.beginPath(); c.rect(cx-width/2+inset,cy-height/2+inset,width-2*inset,height-2*inset); c.clip();
  c.beginPath();
  const radius=Math.min(width,height)*.41;
  for(let i=0;i<=180;i++){
    const a=-Math.PI*4+Math.PI*4*i/180;
    const r=radius*Math.exp(2*Math.log(PHI)*a/Math.PI);
    const x=cx+Math.cos(a-.65)*r, y=cy+Math.sin(a-.65)*r;
    c[i?'lineTo':'moveTo'](x,y);
  }
  c.strokeStyle=accent;c.lineWidth=7;c.lineCap='round';c.stroke();c.restore();
  const mark = vertical ? [cx, cy - height / 2 + height / PHI] : [cx - width / 2 + width / PHI, cy];
  if (vertical) stroke(c, [[cx-width/2, mark[1]], [cx-width/2+20, mark[1]]], accent, 3);
  else stroke(c, [[mark[0], cy+height/2-20], [mark[0], cy+height/2]], accent, 3);
}

function quarterRing(c, x, y, size, rotation, color, background) {
  c.save(); c.translate(x + size / 2, y + size / 2); c.rotate(rotation); c.translate(-size / 2, -size / 2);
  c.beginPath(); c.moveTo(0, size); c.arc(0, size, size, -Math.PI / 2, 0); c.closePath();
  c.fillStyle = color; c.fill();
  c.beginPath(); c.moveTo(0, size); c.arc(0, size, size / PHI, -Math.PI / 2, 0); c.closePath();
  c.fillStyle = background; c.fill();
  c.restore();
}

function arcs(c, time, variant) {
  const reverse = variant % 2 !== 0, ground = reverse ? sage : cream;
  const accent = reverse ? cream : rust;
  fill(c, ground);
  c.save();
  if (reverse) { c.translate(W, 0); c.scale(-1, 1); }
  const sizes = [720, 720 / PHI, 720 / (PHI * PHI)];
  let x = 165; const baseline = 920 + Math.sin(time * .44) * 3;
  for (let i = 0; i < sizes.length; i++) {
    const s = sizes[i], y = baseline - s;
    quarterRing(c, x, y, s, i % 2 ? Math.PI : 0, i === 1 ? ink : accent, ground);
    const ledge = s - s / PHI;
    c.fillStyle = i === 1 ? accent : ink;
    c.fillRect(x, baseline + 12, s, Math.max(12, ledge * .13));
    x += s + 20;
  }
  c.restore();
}

/** Return false for an unhandled mode so the caller can retain its other worlds. */
export function drawExtra(ctx, mode, time, variant = 0) {
  const draw = { bars, pixels, lens, arcs }[mode];
  if (!draw) return false;
  ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
  draw(ctx, time, variant); ctx.restore();
  return true;
}
