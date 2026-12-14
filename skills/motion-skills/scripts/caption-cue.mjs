// Keep each authored phrase intact. Times are absolute seconds, dimensions are pixels.
// measure(row) returns the width of that array of phrases in the actual render font(s).
export function captionCue({ id, phrases, bounds, lineHeight, exit, fade, min_hold }, measure) {
  const positive = x => Number.isFinite(x) && x > 0;
  const time = x => Number.isFinite(x) && x >= 0;
  if (!Array.isArray(phrases) || !phrases.length || typeof measure !== 'function')
    throw new Error('Supply timed phrases and a row measurement function.');
  if (typeof id !== 'string' || !id.trim() || !time(bounds?.x) || !time(bounds?.y))
    throw new Error('Supply a caption ID and nonnegative origin.');
  if (!positive(bounds?.width) || !positive(bounds.height) || !positive(lineHeight))
    throw new Error('Supply positive bounds and line height.');
  if (!time(fade) || !positive(exit) || !positive(min_hold))
    throw new Error('Supply exit, fade duration and minimum hold.');
  const fits = row => {
    const width = measure(row);
    if (!positive(width)) throw new Error('Invalid row measurement.');
    return width <= bounds.width;
  };
  const rows = [];
  let row = [], enter = Infinity, ready = 0;
  for (const part of phrases) {
    if (typeof part?.text !== 'string' || !part.text.trim() || /[\r\n]/.test(part.text)
        || !time(part.at) || !time(part.settle)) throw new Error('Invalid timed phrase.');
    enter = Math.min(enter, part.at);
    ready = Math.max(ready, part.at + part.settle);
    if (row.length && !fits([...row, part])) {
      rows.push(row);
      row = [];
    }
    if (!row.length && !fits([part])) throw new Error('One phrase exceeds the available width.');
    row.push(part);
  }
  rows.push(row);
  if (rows.length * lineHeight > bounds.height) throw new Error('Too many caption rows.');
  const until = exit - fade;
  if (until <= ready || until - ready + 1e-9 < min_hold)
    throw new Error('Insufficient hold after every phrase has settled.');
  const text = rows.map(r => r.map(p => p.text).join('')).join('\n');
  return { rows, cue: { id, text, bounds, enter, readable_from: ready, readable_until: until, exit, min_hold } };
}

// Draw a whole line on a dedicated transparent canvas. Scene light can tint only its ink.
export function compositeCaption(frame, layer, cue, time, paintType, paintLight) {
  if (frame.canvas === layer.canvas || frame.canvas.width !== layer.canvas.width ||
      frame.canvas.height !== layer.canvas.height) throw new Error('Use a separate frame-sized caption layer.');
  if (!Number.isFinite(time)) throw new Error('Supply a finite caption time.');
  if (time < cue.enter || time >= cue.exit) return;
  const alpha = time < cue.readable_from ? (time - cue.enter) / (cue.readable_from - cue.enter)
    : time > cue.readable_until ? (cue.exit - time) / (cue.exit - cue.readable_until) : 1;
  layer.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
  layer.save();
  try { paintType(layer, cue, time); } finally { layer.restore(); }
  if (paintLight) {
    layer.save();
    try {
      layer.globalCompositeOperation = 'source-atop';
      paintLight(layer, cue, time);
    } finally { layer.restore(); }
  }
  frame.save();
  try {
    frame.globalAlpha *= alpha;
    frame.drawImage(layer.canvas, 0, 0);
  } finally { frame.restore(); }
}
