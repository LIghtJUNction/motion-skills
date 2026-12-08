// Small declarative renderer for regression studies, not a production storyboard.
// Normalized geometry is shared by the normal, canonical and SVG render paths.
// Retain the public field/export name for schema compatibility; the values identify abstract studies.
export const PRODUCTS = ['shape-assembly', 'contour-flow', 'layered-focus'];
export const BEATS = ['question', 'obstacle', 'action', 'mechanism', 'proof', 'resolution', 'invitation'];
const SHAPES = ['rect', 'ellipse', 'line', 'polyline', 'text'];
const fail = message => { throw new Error(`Invalid creativity candidate: ${message}`); };
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
function number(value, path, low, high) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < low || value > high) fail(`${path} must be finite in [${low}, ${high}].`);
}
function camera(value, path) {
  if (!record(value)) fail(`${path} is required.`);
  for (const key of ['x', 'y']) number(value[key], `${path}.${key}`, -2, 3);
  number(value.zoom, `${path}.zoom`, 0.1, 10);
  number(value.rotation, `${path}.rotation`, -Math.PI * 8, Math.PI * 8);
}

export function validateCandidate(candidate) {
  if (!record(candidate) || candidate.schemaVersion !== 1) fail('schemaVersion must equal 1.');
  if (!PRODUCTS.includes(candidate.product)) fail(`product must be one of ${PRODUCTS.join(', ')}.`);
  if (!text(candidate.title) || !text(candidate.fontFamily)) fail('title and fontFamily are required.');
  number(candidate.duration, 'duration', 0.1, 600);
  if (!record(candidate.palette)) fail('palette is required.');
  for (const key of ['background', 'foreground', 'accent']) {
    if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(candidate.palette[key] ?? '')) fail(`palette.${key} must be an opaque hex color.`);
  }
  if (!Array.isArray(candidate.shots) || !candidate.shots.length || candidate.shots.length > 64) fail('shots must contain 1–64 shots.');
  let end = 0;
  const shotIds = new Set();
  for (const [index, shot] of candidate.shots.entries()) {
    const path = `shots[${index}]`;
    if (!record(shot) || !text(shot.id) || shotIds.has(shot.id)) fail(`${path}.id must be nonempty and unique.`);
    shotIds.add(shot.id);
    if (!BEATS.includes(shot.beat)) fail(`${path}.beat is not in the narrative vocabulary.`);
    if (!text(shot.purpose)) fail(`${path}.purpose is required.`);
    number(shot.start, `${path}.start`, 0, candidate.duration);
    number(shot.end, `${path}.end`, 0, candidate.duration);
    if (shot.start !== end || shot.end <= shot.start) fail(`${path} must be positive and exactly contiguous with the previous shot.`);
    end = shot.end;
    if (!record(shot.camera)) fail(`${path}.camera is required.`);
    camera(shot.camera.from, `${path}.camera.from`);
    camera(shot.camera.to, `${path}.camera.to`);
    if (!Array.isArray(shot.elements) || !shot.elements.length || shot.elements.length > 500) fail(`${path}.elements must contain 1–500 elements.`);
    const ids = new Set();
    for (const [i, element] of shot.elements.entries()) {
      const item = `${path}.elements[${i}]`;
      if (!record(element) || !text(element.id) || ids.has(element.id)) fail(`${item}.id must be nonempty and unique within its shot.`);
      ids.add(element.id);
      if (!SHAPES.includes(element.shape)) fail(`${item}.shape is unsupported.`);
      for (const key of ['x', 'y']) number(element[key], `${item}.${key}`, -2, 3);
      if (['rect', 'ellipse'].includes(element.shape)) {
        for (const key of ['w', 'h']) number(element[key], `${item}.${key}`, 0.0001, 3);
      } else if (element.shape === 'line') {
        for (const key of ['w', 'h']) number(element[key], `${item}.${key}`, -3, 3);
        if (element.w === 0 && element.h === 0) fail(`${item} cannot be a zero-length line.`);
      } else if (element.shape === 'polyline') {
        if (!Array.isArray(element.points) || element.points.length < 2 || element.points.length > 256) fail(`${item}.points must contain 2–256 points.`);
        for (const point of element.points) {
          if (!Array.isArray(point) || point.length !== 2) fail(`${item}.points must contain coordinate pairs.`);
          number(point[0], `${item}.points.x`, -3, 3);
          number(point[1], `${item}.points.y`, -3, 3);
        }
      } else {
        if (!text(element.text)) fail(`${item}.text must be nonempty.`);
        number(element.fontSize ?? 0.04, `${item}.fontSize`, 0.005, 0.3);
      }
      if (element.fill !== undefined && typeof element.fill !== 'boolean') fail(`${item}.fill must be boolean.`);
      if (element.ink !== undefined && !['foreground', 'accent'].includes(element.ink)) fail(`${item}.ink must name a palette entry.`);
      if (element.lineWidth !== undefined) number(element.lineWidth, `${item}.lineWidth`, 0.0001, 0.05);
      if (element.keyframes !== undefined) {
        if (!Array.isArray(element.keyframes) || element.keyframes.length < 2 || element.keyframes.length > 128) fail(`${item}.keyframes must contain 2–128 entries.`);
        if (element.keyframes[0]?.at !== 0 || element.keyframes.at(-1)?.at !== 1) fail(`${item}.keyframes must cover local progress 0 through 1.`);
        let previous = -1;
        for (const keyframe of element.keyframes) {
          if (!record(keyframe)) fail(`${item}.keyframes must be objects.`);
          number(keyframe.at, `${item}.keyframes.at`, 0, 1);
          if (keyframe.at <= previous) fail(`${item}.keyframes must have strictly increasing times.`);
          previous = keyframe.at;
          if (Object.keys(keyframe).some(key => !['at', 'x', 'y', 'scale', 'opacity'].includes(key))) fail(`${item}.keyframes contains an unsupported property.`);
          for (const key of ['x', 'y']) if (keyframe[key] !== undefined) number(keyframe[key], `${item}.keyframes.${key}`, -2, 3);
          if (keyframe.scale !== undefined) number(keyframe.scale, `${item}.keyframes.scale`, 0.01, 10);
          if (keyframe.opacity !== undefined) number(keyframe.opacity, `${item}.keyframes.opacity`, 0, 1);
        }
      }
    }
    if (!shot.elements.some(element => element.shape !== 'text')) fail(`${path} must contain visible non-text geometry.`);
  }
  if (end !== candidate.duration) fail('shots must exactly cover the declared duration.');
  return candidate;
}

const lerp = (a, b, t) => a + (b - a) * t;
function elementAt(element, progress) {
  let previous = { x: element.x, y: element.y, scale: 1, opacity: 1 };
  const frames = (element.keyframes ?? [{ at: 0 }, { at: 1 }]).map(frame => {
    previous = { ...previous, ...frame };
    return previous;
  });
  const right = Math.max(1, frames.findIndex(frame => frame.at >= progress));
  const a = frames[right - 1], b = frames[right];
  const fraction = (progress - a.at) / (b.at - a.at);
  const state = { ...element };
  for (const key of ['x', 'y', 'scale', 'opacity']) state[key] = lerp(a[key], b[key], fraction);
  return state;
}

export function sampleScene(candidate, seconds) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > candidate.duration) throw new Error('Sample time must lie within the candidate duration.');
  const shotIndex = seconds === candidate.duration ? candidate.shots.length - 1 : candidate.shots.findIndex(shot => seconds >= shot.start && seconds < shot.end);
  if (shotIndex < 0) throw new Error('No shot covers the sample time; validate the candidate first.');
  const shot = candidate.shots[shotIndex], progress = (seconds - shot.start) / (shot.end - shot.start);
  const camera = Object.fromEntries(['x', 'y', 'zoom', 'rotation'].map(key => [key, lerp(shot.camera.from[key], shot.camera.to[key], progress)]));
  return { shot, shotIndex, progress, camera, elements: shot.elements.map(element => elementAt(element, progress)) };
}

export function renderCandidate(ctx, candidate, seconds, width, height, { canonical = false } = {}) {
  const sample = sampleScene(candidate, seconds);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = canonical ? '#000000' : candidate.palette.background;
  ctx.fillRect(0, 0, width, height);
  ctx.scale(width, height);
  ctx.translate(0.5, 0.5);
  ctx.rotate(-sample.camera.rotation);
  ctx.scale(sample.camera.zoom, sample.camera.zoom);
  ctx.translate(-sample.camera.x, -sample.camera.y);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  for (const element of sample.elements) {
    if (canonical && element.shape === 'text') continue;
    ctx.save();
    ctx.translate(element.x, element.y);
    ctx.scale(element.scale, element.scale);
    ctx.globalAlpha = element.opacity;
    ctx.strokeStyle = ctx.fillStyle = canonical ? '#ffffff' : candidate.palette[element.ink ?? 'foreground'];
    ctx.lineWidth = canonical ? 0.004 : element.lineWidth ?? 0.004;
    ctx.beginPath();
    if (element.shape === 'rect') ctx.rect(0, 0, element.w, element.h);
    if (element.shape === 'ellipse') ctx.ellipse(element.w / 2, element.h / 2, element.w / 2, element.h / 2, 0, 0, Math.PI * 2);
    if (element.shape === 'line') { ctx.moveTo(0, 0); ctx.lineTo(element.w, element.h); }
    if (element.shape === 'polyline') {
      element.points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    }
    if (element.shape === 'text') {
      // Preserve readable type aspect under the normalized geometric transform.
      ctx.scale(1 / width, 1 / height);
      ctx.font = `${(element.fontSize ?? 0.04) * height}px "${candidate.fontFamily.replace(/["\\]/g, '')}"`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(element.text, 0, 0);
    } else if (element.fill) ctx.fill();
    else ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  return sample;
}

const escapeXML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const n = value => Number(value.toFixed(6));
export function svgFrame(candidate, seconds, width, height, { canonical = false } = {}) {
  const sample = sampleScene(candidate, seconds), camera = sample.camera;
  const clipId = `frame-${candidate.product}-${String(n(seconds)).replace(/\W/g, '-')}-${width}-${height}-${canonical ? 'neutral' : 'normal'}`;
  const elements = sample.elements.filter(element => !canonical || element.shape !== 'text').map(element => {
    const ink = escapeXML(canonical ? '#ffffff' : candidate.palette[element.ink ?? 'foreground']);
    const fill = element.fill || element.shape === 'text' ? ink : 'none';
    const stroke = element.fill || element.shape === 'text' ? 'none' : ink;
    const common = `fill="${fill}" stroke="${stroke}" stroke-width="${n(canonical ? 0.004 : element.lineWidth ?? 0.004)}"`;
    let shape;
    if (element.shape === 'rect') shape = `<rect width="${n(element.w)}" height="${n(element.h)}" ${common}/>`;
    if (element.shape === 'ellipse') shape = `<ellipse cx="${n(element.w / 2)}" cy="${n(element.h / 2)}" rx="${n(element.w / 2)}" ry="${n(element.h / 2)}" ${common}/>`;
    if (element.shape === 'line') shape = `<path d="M0 0L${n(element.w)} ${n(element.h)}" ${common}/>`;
    if (element.shape === 'polyline') shape = `<polyline points="${element.points.map(point => point.map(n).join(',')).join(' ')}" ${common}/>`;
    if (element.shape === 'text') shape = `<text transform="scale(${n(1 / width)} ${n(1 / height)})" font-family="${escapeXML(candidate.fontFamily)}" font-size="${n((element.fontSize ?? 0.04) * height)}" ${common}>${escapeXML(element.text)}</text>`;
    return `<g transform="translate(${n(element.x)} ${n(element.y)}) scale(${n(element.scale)})" opacity="${n(element.opacity)}">${shape}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" overflow="hidden"><defs><clipPath id="${clipId}" clipPathUnits="userSpaceOnUse"><rect width="${width}" height="${height}"/></clipPath></defs><g clip-path="url(#${clipId})"><rect width="${width}" height="${height}" fill="${escapeXML(canonical ? '#000000' : candidate.palette.background)}"/><g transform="scale(${width} ${height}) translate(.5 .5) rotate(${n(-camera.rotation * 180 / Math.PI)}) scale(${n(camera.zoom)}) translate(${n(-camera.x)} ${n(-camera.y)})">${elements}</g></g></svg>`;
}
