// Canvas 2D. Every input describes the same output frame in plate pixels.
// The caller supplies a sampled gesture so a real recording can drive the shot.
function unit(x, label) {
  if (!Number.isFinite(x) || x < 0 || x > 1) throw new RangeError(label + ' must be in [0,1]');
  return x;
}

function pair(p, label) {
  if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)) {
    throw new TypeError(label + ' needs two finite coordinates');
  }
  return p;
}

// Calibrate against the actual empty and full stops, including inverted axes.
// A fingertip can drift across the track without changing its value.
export function readControl(point, empty, full) {
  const [x, y] = pair(point, 'point');
  const [x0, y0] = pair(empty, 'empty');
  const [x1, y1] = pair(full, 'full');
  const dx = x1 - x0, dy = y1 - y0;
  const length2 = dx * dx + dy * dy;
  if (!length2 || !Number.isFinite(length2)) throw new RangeError('Use distinct control stops');
  return Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / length2));
}

// Opaque, registered endpoints. Cutouts carry alpha. The foreground is drawn
// once over the insert, so its soft edge never acquires a second dark fringe.
export function drawControlledScene(ctx, {
  value, base, alternate, insert, from = [0, 0], to = from, foreground = [],
  control, controlAfter = foreground.length, hand,
  reducedMotion = false, travel = value, opacity = value
}) {
  const u = unit(value, 'value');
  const [tx, ty] = Array.isArray(travel) ? pair(travel, 'travel') : [travel, travel];
  unit(tx, 'horizontal travel');
  unit(ty, 'vertical travel');
  if (!Number.isInteger(controlAfter) || controlAfter < 0 || controlAfter > foreground.length) {
    throw new RangeError('controlAfter must index a gap in the foreground stack');
  }
  unit(opacity, 'opacity');
  const [x0, y0] = pair(from, 'from'), [x1, y1] = pair(to, 'to');
  if (!base?.width || !base?.height || !alternate) throw new TypeError('Provide both scene plates');
  const { width, height } = base;
  for (const layer of [alternate, ...foreground, hand]) {
    if (layer && (layer.width !== width || layer.height !== height)) {
      throw new RangeError('Register plates and mattes at the same size');
    }
  }
  const x = x0 + tx * (x1 - x0), y = y0 + ty * (y1 - y0);
  ctx.save();
  try {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(base, 0, 0);
    if (u > 0) {
      ctx.globalAlpha = u;
      ctx.drawImage(alternate, 0, 0);
      ctx.globalAlpha = 1;
    }
    if (insert && !reducedMotion && opacity > 0) {
      ctx.globalAlpha = opacity;
      ctx.drawImage(insert, x, y);
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i <= foreground.length; i++) {
      if (control && i === controlAfter) {
        ctx.save();
        try { control(ctx, u); } finally { ctx.restore(); }
      }
      if (i < foreground.length) ctx.drawImage(foreground[i], 0, 0);
    }
    if (hand) ctx.drawImage(hand, 0, 0);
  } finally {
    ctx.restore();
  }
}
