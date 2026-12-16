// Each cue describes the entire visible set. Seeking or rendering out of order
// must give the same result as playing forward from the start of the shot.
const empty = Object.freeze([]);

export function maskTrack(cues, fps, { reducedMotion = false } = {}) {
  if (!Number.isFinite(fps) || fps <= 0) throw new RangeError('Use a positive delivery frame rate');
  if (!Array.isArray(cues) || !cues.length) throw new TypeError('Provide at least one mask cue');
  let previous = -1;
  const states = cues.map(([seconds, show]) => {
    const frame = Math.round(seconds * fps);
    if (!Number.isFinite(seconds) || seconds < 0 || !Number.isSafeInteger(frame) || frame <= previous) {
      throw new RangeError('Order cues by nonnegative seconds and group hits that share a frame');
    }
    previous = frame;
    if (show === 'full') return { frame, show };
    if (!Array.isArray(show) || show.some(id => typeof id !== 'string' || !id.trim())) {
      throw new TypeError('Use a list of mask names or "full"');
    }
    return { frame, show: Object.freeze([...new Set(show)]) };
  });
  return frame => {
    if (!Number.isSafeInteger(frame) || frame < 0) throw new RangeError('Use a zero-based frame index');
    if (reducedMotion) return states.at(-1).show;
    return states.findLast(state => state.frame <= frame)?.show ?? empty;
  };
}

// Opaque, registered RGBA8 plates. Masks carry coverage in alpha only.
// Take the strongest coverage once so overlapping feathers never double light.
export function paintMaskBeat(out, { base, color, masks }, show) {
  const { width, height, data } = out;
  const check = (image, label) => {
    if (!image || image.width !== width || image.height !== height ||
        !(image.data instanceof Uint8ClampedArray) || image.data.length !== 4 * width * height) {
      throw new TypeError('Expected matching RGBA8 ImageData for ' + label);
    }
    if (label !== 'output' && image.data.buffer === data.buffer) throw new Error('Use a separate output buffer');
    return image.data;
  };
  check(out, 'output');
  const a = check(base, 'base'), b = check(color, 'color');
  if (show !== 'full' && !Array.isArray(show)) throw new TypeError('Use a maskTrack state');
  if (show === 'full' || show.length === 0) {
    data.set(show === 'full' ? b : a);
    return out;
  }
  const layers = show.map(id => check(masks.get(id), 'mask ' + id));
  for (let i = 0; i < data.length; i += 4) {
    let coverage = 0;
    for (const layer of layers) coverage = Math.max(coverage, layer[i + 3]);
    const t = coverage / 255;
    for (let c = i; c < i + 3; c++) data[c] = a[c] + t * (b[c] - a[c]);
    data[i + 3] = 255;
  }
  return out;
}
