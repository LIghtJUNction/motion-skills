// Both sources are independent, opaque frames composed for the output aspect ratio.
// Times share the caller's clock. Never sample the destination as a source.
export function drawLandscapeWindows(ctx, current, next, time, { windows, land }) {
  if (!Number.isFinite(time) || !Number.isFinite(land) ||
      !Array.isArray(windows) || !windows.length) throw new TypeError('Expected time, land and windows')
  for (const { at, x, y, w, h } of windows) {
    if (![at, x, y, w, h].every(Number.isFinite) || at >= land ||
        x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1 || y + h > 1) {
      throw new RangeError('Each window must fit the frame and start before land')
    }
  }
  const { width, height } = ctx.canvas
  ctx.save()
  try {
    ctx.resetTransform()
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(time >= land ? next : current, 0, 0, width, height)
    if (time >= land) return
    const mask = new Path2D()
    let active = false
    for (const { at, x, y, w, h } of windows) {
      if (time < at) continue
      const left = Math.round(x * width), top = Math.round(y * height)
      mask.rect(left, top, Math.round((x + w) * width) - left, Math.round((y + h) * height) - top)
      active = true
    }
    if (active) {
      ctx.clip(mask)
      ctx.drawImage(next, 0, 0, width, height)
    }
  } finally {
    ctx.restore()
  }
}
