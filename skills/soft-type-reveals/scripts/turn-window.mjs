/** A single expressive edge around fixed, measured text. All coordinates are pixels. */
export function turnWindow({
  bounds, padding, depth, edge, profiles, startFrame, endFrame, holdFrames,
}, frame, { reducedMotion = false } = {}) {
  const { x, y, width, height } = bounds ?? {};
  if (![x, y, width, height, padding, depth].every(Number.isFinite) ||
      width <= 0 || height <= 0 || padding <= 0 || depth < 0 || depth >= padding) {
    throw new RangeError('Use positive text bounds and keep depth below padding.');
  }
  if (![startFrame, endFrame, holdFrames, frame].every(Number.isSafeInteger) ||
      startFrame < 0 || frame < 0 || endFrame <= startFrame || holdFrames < 1) {
    throw new RangeError('Expected an ordered frame interval and positive integer holdFrames.');
  }
  if (!Array.isArray(profiles) || !profiles.length || !Array.from(profiles).every(row =>
    Array.isArray(row) && row.length && Array.from(row).every(v => Number.isFinite(v) && Math.abs(v) <= 1))) {
    throw new RangeError('Provide nonempty edge profiles with offsets in [-1, 1].');
  }
  if (typeof reducedMotion !== 'boolean') throw new TypeError('reducedMotion must be a boolean.');
  const side = ['top', 'right', 'bottom', 'left'].indexOf(edge);
  if (side < 0) throw new Error('Unknown window edge.');
  const left = x - padding, right = x + width + padding;
  const top = y - padding, bottom = y + height + padding;
  const corners = [[left, top], [right, top], [right, bottom], [left, bottom]];
  if (reducedMotion || frame < startFrame || frame >= endFrame) return corners;

  const pose = Math.floor((frame - startFrame) / holdFrames) % profiles.length;
  const [nx, ny] = [[0, -1], [1, 0], [0, 1], [-1, 0]][side];
  const [ax, ay] = corners[side], [bx, by] = corners[(side + 1) % 4];
  const points = profiles[pose].map((v, i, row) => {
    const u = (i + 1) / (row.length + 1);
    return [ax + (bx - ax) * u + nx * v * depth, ay + (by - ay) * u + ny * v * depth];
  });
  return [...corners.slice(0, side + 1), ...points, ...corners.slice(side + 1)];
}
