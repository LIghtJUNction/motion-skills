// Time is in seconds on a shared edit clock. Each full frame already contains
// its own subject. Only the other shot's cutout is drawn over that frame.
export function drawForegroundSwap(ctx, frames, time, { enter, cut, release = cut, end = release }) {
  if (![time, enter, cut, release, end].every(Number.isFinite) ||
      enter > cut || cut > release || release > end) {
    throw new RangeError('Use finite seconds in the order enter <= cut <= release <= end.');
  }
  const { width, height } = ctx.canvas;
  const before = time < cut;
  const base = before ? frames.current : frames.next;
  const active = time >= enter && time < end;
  const overlay = active ? (before ? frames.incoming : frames.outgoing) : null;
  const fits = source => source && source !== ctx.canvas &&
    source.width === width && source.height === height;
  if (!fits(base) || (active && (!fits(overlay) || overlay === base))) {
    throw new TypeError('Use separate, output-sized canvases for the active plate and cutout.');
  }
  // A zero-length release ends on the cut or after a hold, without a fade.
  const u = active && time > release ? (time - release) / (end - release) : 0;
  ctx.save();
  try {
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.shadowColor = 'transparent';
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(base, 0, 0);
    if (active) {
      ctx.globalAlpha = 1 - u * u * (3 - 2 * u);
      ctx.drawImage(overlay, 0, 0);
    }
  } finally {
    ctx.restore();
  }
}
