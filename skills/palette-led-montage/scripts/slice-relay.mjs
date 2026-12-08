/**
 * Stretch narrow slices of an existing frame into aligned bands.
 * The caller owns timing and must snapshot a live canvas before drawing to it.
 * There are no frame counters, random values, background fills or dependencies.
 */

function positive(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number greater than zero`);
  }
  return value;
}

function unit(value, name, openStart = false) {
  if (!Number.isFinite(value) || value > 1 || (openStart ? value <= 0 : value < 0)) {
    throw new RangeError(`${name} must be ${openStart ? 'greater than 0 and at most 1' : 'between 0 and 1'}`);
  }
  return value;
}

/**
 * Return drawImage rectangles {sx, sy, sw, sh, dx, dy, dw, dh}.
 * axis='x' stretches horizontally within horizontal bands; 'y' transposes this.
 * width/height default to source dimensions. amount is required in [0, 1].
 * Source fraction decreases linearly from 1 to minSourceFraction as amount rises.
 * Target band boundaries share rounded coordinates, so there are no gaps.
 */
export function sliceRelayPlan({
  sourceWidth,
  sourceHeight,
  width = sourceWidth,
  height = sourceHeight,
  amount,
  axis = 'x',
  bands = 8,
  focus = 0.5,
  minSourceFraction = 0.03,
} = {}) {
  positive(sourceWidth, 'sourceWidth');
  positive(sourceHeight, 'sourceHeight');
  positive(width, 'width');
  positive(height, 'height');
  unit(amount, 'amount');
  unit(focus, 'focus');
  unit(minSourceFraction, 'minSourceFraction', true);
  if (axis !== 'x' && axis !== 'y') throw new RangeError('axis must be x or y');
  if (!Number.isSafeInteger(bands) || bands < 1) {
    throw new RangeError('bands must be a positive safe integer');
  }

  // One sample preserves the full-image endpoint, including transparent pixels.
  if (amount === 0 || minSourceFraction === 1) {
    return [{sx: 0, sy: 0, sw: sourceWidth, sh: sourceHeight,
      dx: 0, dy: 0, dw: width, dh: height}];
  }

  const horizontal = axis === 'x';
  const sourceAlong = horizontal ? sourceWidth : sourceHeight;
  const sourceAcross = horizontal ? sourceHeight : sourceWidth;
  const targetAlong = horizontal ? width : height;
  const targetAcross = horizontal ? height : width;
  // More bands than available target pixels cannot add another visible strip.
  const count = Math.min(bands, Math.ceil(targetAcross));
  const sampledLength = sourceAlong * (1 - amount + amount * minSourceFraction);
  const travel = Math.max(0, sourceAlong - sampledLength);
  const rectangles = [];
  let targetStart = 0;
  let sourceStart = 0;

  for (let index = 0; index < count; index++) {
    const targetEnd = index === count - 1
      ? targetAcross
      : Math.min(targetAcross, Math.round((index + 1) * targetAcross / count));
    const sourceEnd = index === count - 1
      ? sourceAcross
      : targetEnd / targetAcross * sourceAcross;
    if (targetEnd > targetStart) {
      // Small, repeatable variation. Edge focus values stay anchored at the edge.
      const offset = Math.sin((index + 1) * 2.399963229728653)
        * 0.16 * amount * Math.min(focus, 1 - focus);
      const sampleStart = Math.max(0, Math.min(travel, (focus + offset) * travel));
      const acrossSource = sourceEnd - sourceStart;
      const acrossTarget = targetEnd - targetStart;
      rectangles.push(horizontal
        ? {sx: sampleStart, sy: sourceStart, sw: sampledLength, sh: acrossSource,
          dx: 0, dy: targetStart, dw: targetAlong, dh: acrossTarget}
        : {sx: sourceStart, sy: sampleStart, sw: acrossSource, sh: sampledLength,
          dx: targetStart, dy: 0, dw: acrossTarget, dh: targetAlong});
    }
    targetStart = targetEnd;
    sourceStart = sourceEnd;
  }
  return rectangles;
}

function dimensions(source) {
  if (source === null || (typeof source !== 'object' && typeof source !== 'function')) {
    throw new TypeError('source must be a canvas, image, video or image bitmap');
  }
  // An unloaded image/video must fail, even if it has CSS/attribute dimensions.
  for (const [wide, high] of [['naturalWidth', 'naturalHeight'],
    ['videoWidth', 'videoHeight'], ['width', 'height']]) {
    if (wide in source || high in source) {
      return {sourceWidth: positive(source[wide], wide),
        sourceHeight: positive(source[high], high)};
    }
  }
  throw new TypeError('source has no intrinsic dimensions');
}

/**
 * Draw an image/canvas/video using the plan and return the rectangles.
 * options accepts width, height, amount, axis, bands, focus, minSourceFraction.
 * Intrinsic dimensions are selected in this order: natural*, video*, width/height.
 * Existing transform, clipping, globalAlpha and composite operation are honored.
 * Source cropping uses drawImage itself, leaving the caller's current path intact.
 * Passing ctx.canvas as source is rejected: use an offscreen snapshot instead.
 */
export function drawSliceRelay(ctx, source, options = {}) {
  if (!ctx || typeof ctx.save !== 'function' || typeof ctx.restore !== 'function'
      || typeof ctx.drawImage !== 'function') {
    throw new TypeError('ctx must be a Canvas 2D rendering context');
  }
  if (source === ctx.canvas) {
    throw new TypeError('snapshot the target canvas before using it as the source');
  }
  const rectangles = sliceRelayPlan({...options, ...dimensions(source)});
  ctx.save();
  try {
    for (const {sx, sy, sw, sh, dx, dy, dw, dh} of rectangles) {
      ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
    }
  } finally {
    ctx.restore();
  }
  return rectangles;
}
