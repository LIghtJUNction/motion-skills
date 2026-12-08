/** Screen-space halftone and backdrop-only attention handoff. No imports. */
export const clamp01 = value => Math.max(0, Math.min(1, value));
export const mix = (a, b, p) => a + (b - a) * p;

export function smoothRange(time, start, end) {
  if (![time, start, end].every(Number.isFinite) || end <= start) {
    throw new RangeError('Use finite seconds and an end later than start.');
  }
  const p = clamp01((time - start) / (end - start));
  return p * p * (3 - 2 * p);
}

/** Focus 0 preserves the backdrop; 1 yields attention to the foreground. */
export function focusEnvelope(time, { enter = [2, 3], leave = [6, 7], reducedMotion = false } = {}) {
  if (!Array.isArray(enter) || !Array.isArray(leave) || enter.length !== 2 || leave.length !== 2 ||
      ![...enter, ...leave].every(Number.isFinite) || enter[1] <= enter[0] ||
      leave[1] <= leave[0] || leave[0] < enter[1] || !Number.isFinite(time)) {
    throw new RangeError('Provide ordered, nonoverlapping enter/leave intervals in seconds.');
  }
  return reducedMotion ? 1 : smoothRange(time, ...enter) * (1 - smoothRange(time, ...leave));
}

export function screenLattice(width, height, pitch = 7, origin = [0, 0]) {
  if (![width, height, pitch, ...origin].every(Number.isFinite) || width <= 0 || height <= 0 ||
      pitch < 4 || pitch > 64 || origin.length !== 2) {
    throw new RangeError('Use positive pixel dimensions, pitch 4–64 px and a finite two-value origin.');
  }
  const ox = ((origin[0] % pitch) + pitch) % pitch;
  const oy = ((origin[1] % pitch) + pitch) % pitch;
  const x0 = ox - pitch, y0 = oy - pitch;
  return { pitch, x0, y0, columns: Math.ceil((width - x0) / pitch), rows: Math.ceil((height - y0) / pitch) };
}

function color(value) {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) {
    throw new TypeError('Backdrop sampler must return three finite RGB channels.');
  }
  return value.map(channel => Math.max(0, Math.min(255, channel)));
}

/** A bounded 3×3 tent filter; radius is in final delivery pixels. */
export function sampleBackdrop(sample, u, v, time, radius, width, height) {
  if (radius <= 0) return color(sample(clamp01(u), clamp01(v), time));
  const sum = [0, 0, 0];
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
    const weight = (x === 0 ? 2 : 1) * (y === 0 ? 2 : 1) / 16;
    const value = color(sample(clamp01(u + x * radius / width), clamp01(v + y * radius / height), time));
    for (let c = 0; c < 3; c++) sum[c] += value[c] * weight;
  }
  return sum;
}

const css = rgb => `rgb(${rgb.map(Math.round).join(',')})`;

/**
 * Draw only a background. Draw titles, glyphs and cards AFTER this function.
 * sample(u,v,time) uses normalized screen coordinates and seconds, returns RGB.
 * Call in identity pixel coordinates; pitch and blurRadius are output pixels.
 */
export function drawHalftoneStage(ctx, {
  width, height, sample, time = 0, pitch = 7, origin = [0, 0], focus = 0,
  paper = [247, 247, 243], ink = [28, 39, 52], blurRadius = 20,
  quietMix = 0.68, dotOpacity = 0.48, reducedMotion = false,
} = {}) {
  if (typeof sample !== 'function') throw new TypeError('An authored backdrop sampler is required.');
  if (![time, focus, blurRadius, quietMix, dotOpacity].every(Number.isFinite) || blurRadius < 0 ||
      focus < 0 || focus > 1 || quietMix < 0 || quietMix > 1 || dotOpacity < 0 || dotOpacity > 1) {
    throw new RangeError('Use finite time, nonnegative blurRadius and normalized focus/quietMix/dotOpacity.');
  }
  const grid = screenLattice(width, height, pitch, origin);
  const paperColor = color(paper), inkColor = color(ink);
  const f = reducedMotion ? 1 : focus;
  const sampleTime = reducedMotion ? 0 : time;
  const radius = f * blurRadius;
  ctx.save();
  try {
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    for (let row = 0; row < grid.rows; row++) for (let column = 0; column < grid.columns; column++) {
      const x = grid.x0 + column * pitch, y = grid.y0 + row * pitch;
      const cx = x + pitch / 2, cy = y + pitch / 2;
      const rgb = sampleBackdrop(sample, cx / width, cy / height, sampleTime, radius, width, height);
      const backdrop = rgb.map((channel, i) => mix(channel, paperColor[i], f * quietMix));
      ctx.globalAlpha = 1;
      ctx.fillStyle = css(backdrop);
      ctx.fillRect(x, y, pitch + 0.1, pitch + 0.1);
      const luminance = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
      const dotRadius = pitch * (0.18 + 0.22 * (1 - luminance));
      ctx.globalAlpha = dotOpacity * (1 - 0.9 * f);
      ctx.fillStyle = css(rgb.map((channel, i) => mix(channel, inkColor[i], 0.52)));
      ctx.beginPath();
      ctx.arc(cx, cy, dotRadius, 0, 2 * Math.PI);
      ctx.fill();
    }
  } finally {
    ctx.restore();
  }
  return { ...grid, focus: f, sampleTime, blurRadius: radius };
}
