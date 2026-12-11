/** Original geometric comparison; no reference assets or external inputs. */
export const duration = 6;
const words = ['PAIR', 'SEPARATE', 'RETURN'];
const clamp = x => Math.max(0, Math.min(1, x));
export function sampleLayout(seconds, variant) {
  if (!Number.isFinite(seconds)) throw new Error('seconds must be finite');
  if (!['repeated', 'event'].includes(variant)) throw new Error('Unknown variant');
  const t = Math.max(0, Math.min(duration, seconds));
  const shot = Math.min(2, Math.floor(t / 2));
  const local = t - shot * 2;
  const p = clamp((local - .4) / .8);
  const eased = p * p * (3 - 2 * p);
  // Both treatments show the same pair/separation/return and use the same clock.
  const gap = shot === 0 ? 35 : shot === 1 ? 35 + 110 * eased : 145 - 110 * eased;
  const center = variant === 'repeated' ? [320, 190] : [[320, 190], [320, 140], [320, 230]][shot];
  return { shot, local, word: words[shot], gap, center,
    label: variant === 'repeated' ? [24, 320] : [center[0], center[1] - 65],
    align: variant === 'repeated' ? 'left' : 'center' };
}
export function drawPanel(ctx, state) {
  ctx.fillStyle = '#12212d'; ctx.fillRect(0, 0, 640, 360);
  ctx.fillStyle = '#ffd17c';
  for (const sign of [-1, 1]) ctx.fillRect(state.center[0] + sign * state.gap - 20, state.center[1] - 20, 40, 40);
  ctx.fillStyle = '#eef1e8'; ctx.font = '24px DejaVu Sans'; ctx.textAlign = state.align;
  ctx.fillText(state.word, ...state.label);
}
export function render(ctx, seconds, width, height) {
  ctx.save();
  try {
    ctx.scale(width / 1280, height / 400);
    for (const [index, variant] of ['repeated', 'event'].entries()) {
      ctx.save();
      try {
        ctx.translate(index * 640, 40);
        drawPanel(ctx, sampleLayout(seconds, variant));
      } finally { ctx.restore(); }
    }
    ctx.fillStyle = '#080f16'; ctx.fillRect(0, 0, 1280, 40);
    ctx.fillStyle = '#eef1e8'; ctx.font = '18px DejaVu Sans'; ctx.textAlign = 'left';
    ctx.fillText('A / repeated staging', 24, 27);
    ctx.fillText('B / event-led staging', 664, 27);
  } finally { ctx.restore(); }
}
