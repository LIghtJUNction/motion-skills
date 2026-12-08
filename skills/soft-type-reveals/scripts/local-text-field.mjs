// A local text-image effect. Shape complete text before uploading it. The
// renderer owns one dedicated WebGL2 canvas; sources use its backing size and
// all effect coordinates use the declared layoutSize, with a top-left origin.
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
  return value;
}
function tuple(value, length, name, positive = false) {
  if (!Array.isArray(value) || value.length !== length) throw new TypeError(`${name} needs ${length} numbers.`);
  return Array.from(value, item => {
    finite(item, name);
    if (positive && item <= 0) throw new RangeError(`${name} must be positive.`);
    return item;
  });
}
function uint(value, name) {
  if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) throw new RangeError(`${name} must be a uint32.`);
  return value;
}

/** Stable 24-bit cell noise, independent of frame order and output resolution. */
export function cellNoise(cell, seed = 0) {
  const [x, y] = tuple(cell, 2, 'cell');
  if (![x, y].every(v => Number.isInteger(v) && v >= 0 && v <= 0x7fffffff)) {
    throw new RangeError('cell coordinates must be nonnegative int32 values.');
  }
  uint(seed, 'seed');
  let n = (Math.imul(x, 0x9e3779b9) ^ Math.imul(y, 0x85ebca6b) ^ seed) >>> 0;
  n ^= n >>> 16;
  n = Math.imul(n, 0x7feb352d) >>> 0;
  n ^= n >>> 15;
  n = Math.imul(n, 0x846ca68b) >>> 0;
  n ^= n >>> 16;
  return (n & 0x00ffffff) / 0x01000000;
}

/** Validate a draw request and derive its event-local, stateless timing. */
export function prepareTextFieldState(options = {}, layoutSize) {
  const size = tuple(layoutSize, 2, 'layoutSize', true);
  const mode = options.mode ?? 'resolve';
  if (!['resolve', 'refract'].includes(mode)) throw new RangeError('mode must be resolve or refract.');
  const progress = clamp(finite(options.progress ?? 0, 'progress'));
  const region = tuple(options.region ?? [0, 0, ...size], 4, 'region');
  if (region[0] < 0 || region[1] < 0 || region[2] <= 0 || region[3] <= 0 ||
      region[0] + region[2] > size[0] || region[1] + region[3] > size[1]) {
    throw new RangeError('region must have positive extent and fit inside layoutSize.');
  }
  const center = tuple(options.center ?? [region[0] + region[2] / 2, region[1] + region[3] / 2], 2, 'center');
  const radius = tuple(options.radius ?? [region[2] / 3, region[3] / 3], 2, 'radius', true);
  const strength = tuple(options.strength ?? [24, 16], 2, 'strength');
  const cellSize = tuple(options.cellSize ?? [8, 8], 2, 'cellSize', true);
  const gridSize = [Math.ceil(region[2] / cellSize[0]), Math.ceil(region[3] / cellSize[1])];
  if (gridSize.some(v => v > 0x7fffffff)) throw new RangeError('cellSize creates an unsupported grid.');
  const direction = options.direction ?? 'right';
  if (!['right', 'left', 'down', 'up'].includes(direction)) throw new RangeError('Unknown direction.');
  const accent = tuple(options.accent ?? [0.15, 0.5, 1], 3, 'accent');
  if (accent.some(v => v < 0 || v > 1)) throw new RangeError('accent must use RGB values from 0 to 1.');
  const edgeWidth = finite(options.edgeWidth ?? 0.045, 'edgeWidth');
  if (edgeWidth < 0 || edgeWidth > 0.25) throw new RangeError('edgeWidth must be between 0 and 0.25 progress units.');
  const seed = uint(options.seed ?? 0, 'seed');
  // Explicit endpoints avoid sin(PI)'s nonzero floating-point residue.
  const envelope = progress === 0 || progress === 1 ? 0 : Math.sin(Math.PI * progress) ** 2;
  return { mode, progress, region, center, radius, strength, cellSize, gridSize,
    direction, accent, edgeWidth, seed, envelope, layoutSize: size };
}

/** CPU reference for geometry checks; the renderer evaluates this field per pixel. */
export function sampleTextField(point, state) {
  const [x, y] = tuple(point, 2, 'point');
  const [rx, ry, rw, rh] = state.region;
  const outside = x < rx || y < ry || x >= rx + rw || y >= ry + rh;
  if (outside) return { mix: 0, displacement: [0, 0], accentWeight: 0 };
  if (state.mode === 'refract') {
    const q = [(x - state.center[0]) / state.radius[0], (y - state.center[1]) / state.radius[1]];
    const r2 = q[0] ** 2 + q[1] ** 2;
    if (r2 >= 1 || state.envelope === 0) return { mix: 0, displacement: [0, 0], accentWeight: 0 };
    const border = Math.min(x - rx, y - ry, rx + rw - x, ry + rh - y);
    const taper = smooth(border / (Math.min(...state.radius) * 0.15));
    const falloff = (1 - r2) ** 2 * state.envelope * taper;
    return { mix: 0, displacement: q.map((v, i) => -v * state.strength[i] * falloff || 0), accentWeight: 0 };
  }
  if (state.progress === 0 || state.progress === 1) {
    return { mix: state.progress, displacement: [0, 0], accentWeight: 0 };
  }
  const cell = [Math.floor((x - rx) / state.cellSize[0]), Math.floor((y - ry) / state.cellSize[1])];
  const vertical = state.direction === 'down' || state.direction === 'up';
  const axis = vertical ? 1 : 0;
  let front = (cell[axis] + 0.5) / state.gridSize[axis];
  if (state.direction === 'left' || state.direction === 'up') front = 1 - front;
  const threshold = 0.76 * front + 0.24 * cellNoise(cell, state.seed);
  const edge = state.edgeWidth === 0 ? 0 : 1 - smooth(Math.abs(state.progress - threshold) / state.edgeWidth);
  return { mix: state.progress >= threshold ? 1 : 0, displacement: [0, 0],
    accentWeight: 0.65 * edge * state.envelope };
}

const vertexSource = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragmentSource = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform vec2 uBacking;
uniform vec2 uLayout;
uniform vec4 uRegion;
uniform vec2 uCenter;
uniform vec2 uRadius;
uniform vec2 uStrength;
uniform vec2 uCell;
uniform vec2 uGrid;
uniform vec3 uAccent;
uniform float uProgress;
uniform float uEnvelope;
uniform float uEdge;
uniform uint uSeed;
uniform int uMode;
uniform int uDirection;
out vec4 color;

float noiseCell(uvec2 cell) {
  uint n = cell.x * 0x9e3779b9u ^ cell.y * 0x85ebca6bu ^ uSeed;
  n ^= n >> 16;
  n *= 0x7feb352du;
  n ^= n >> 15;
  n *= 0x846ca68bu;
  n ^= n >> 16;
  return float(n & 0x00ffffffu) / 16777216.0;
}
vec4 readFrom(vec2 p) {
  vec2 halfPixel = 0.5 / uBacking;
  return texture(uFrom, clamp(p / uLayout, halfPixel, 1.0 - halfPixel));
}
void main() {
  vec2 uv = vec2(gl_FragCoord.x / uBacking.x, 1.0 - gl_FragCoord.y / uBacking.y);
  vec2 p = uv * uLayout;
  vec4 from = texture(uFrom, uv);
  vec2 local = p - uRegion.xy;
  if (any(lessThan(local, vec2(0.0))) || any(greaterThanEqual(local, uRegion.zw))) {
    color = from;
    return;
  }
  if (uMode == 1) {
    if (uEnvelope == 0.0) { color = from; return; }
    vec2 q = (p - uCenter) / uRadius;
    float r2 = dot(q, q);
    if (r2 >= 1.0) { color = from; return; }
    vec2 edgeDistance = min(local, uRegion.zw - local);
    float border = min(edgeDistance.x, edgeDistance.y);
    float taper = smoothstep(0.0, min(uRadius.x, uRadius.y) * 0.15, border);
    vec2 offset = -q * uStrength * pow(1.0 - r2, 2.0) * uEnvelope * taper;
    color = readFrom(p + offset);
    return;
  }
  if (uProgress == 0.0) { color = from; return; }
  vec4 to = texture(uTo, uv);
  if (uProgress == 1.0) { color = to; return; }
  vec2 cell = floor(local / uCell);
  float front = uDirection < 2 ? (cell.x + 0.5) / uGrid.x : (cell.y + 0.5) / uGrid.y;
  if (uDirection == 1 || uDirection == 3) front = 1.0 - front;
  float threshold = 0.76 * front + 0.24 * noiseCell(uvec2(cell));
  color = mix(from, to, step(threshold, uProgress));
  float edge = uEdge == 0.0 ? 0.0 : 1.0 - smoothstep(0.0, uEdge, abs(uProgress - threshold));
  float alpha = max(from.a, to.a);
  color = mix(color, vec4(uAccent * alpha, alpha), 0.65 * edge * uEnvelope);
}`;

/**
 * Create a renderer using a dedicated canvas. setSources() accepts two already
 * laid-out HTMLCanvasElement, OffscreenCanvas or HTMLImageElement sources
 * matching canvas.width/height. Draw ImageBitmap into a canvas first: its
 * upload ignores WebGL's unpack premultiplication and flip flags. After a backing
 * resize, upload matching sources again. A reveal uses a transparent outgoing
 * source; a replacement uses two different text images with stable context.
 *
 * resolve: progress 0 = outgoing; 1 = incoming inside region. Outside stays
 * outgoing. refract: both endpoints = outgoing; peak local warp is at 0.5.
 * Direction is the direction of the reveal front. edgeWidth is in progress
 * units, accent RGB is normalized, and all lengths use layout pixels.
 * Sources and fragment output use premultiplied alpha throughout.
 */
export function createTextFieldRenderer(canvas, { layoutSize = [canvas.width, canvas.height] } = {}) {
  const size = tuple(layoutSize, 2, 'layoutSize', true);
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false,
    stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL2 is unavailable; a text-field render was not produced.');
  if (!gl.getContextAttributes()?.premultipliedAlpha) throw new Error('Use a dedicated premultiplied-alpha WebGL2 canvas.');
  const shaders = [], textures = [];
  let program, vao, disposed = false, uploadedSize = null;
  function dispose() {
    if (disposed) return;
    for (const texture of textures) gl.deleteTexture(texture);
    for (const shader of shaders) gl.deleteShader(shader);
    if (program) gl.deleteProgram(program);
    if (vao) gl.deleteVertexArray(vao);
    disposed = true;
  }
  function live() {
    if (disposed) throw new Error('Text-field renderer has been disposed.');
    if (gl.isContextLost()) throw new Error('Text-field WebGL2 context is lost.');
  }
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('Could not allocate a text-field shader.');
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Text-field shader compilation failed: ${gl.getShaderInfoLog(shader)}`);
    }
    program = gl.createProgram();
    if (!program) throw new Error('Could not allocate the text-field program.');
    shaders.forEach(shader => gl.attachShader(program, shader));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Text-field shader link failed: ${gl.getProgramInfoLog(program)}`);
    vao = gl.createVertexArray();
    if (!vao) throw new Error('Could not allocate the text-field vertex array.');
    for (let i = 0; i < 2; i++) {
      const texture = gl.createTexture();
      if (!texture) throw new Error('Could not allocate a text-field texture.');
      textures.push(texture);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
  } catch (error) { dispose(); throw error; }
  const uniforms = Object.fromEntries(['From', 'To', 'Backing', 'Layout', 'Region', 'Center', 'Radius',
    'Strength', 'Cell', 'Grid', 'Accent', 'Progress', 'Envelope', 'Edge', 'Seed', 'Mode', 'Direction']
    .map(name => [name, gl.getUniformLocation(program, `u${name}`)]));

  function setSources(outgoing, incoming = outgoing) {
    live();
    const backing = [canvas.width, canvas.height];
    tuple(backing, 2, 'canvas backing size', true);
    for (const source of [outgoing, incoming]) {
      const supported = (typeof HTMLCanvasElement !== 'undefined' && source instanceof HTMLCanvasElement) ||
        (typeof OffscreenCanvas !== 'undefined' && source instanceof OffscreenCanvas) ||
        (typeof HTMLImageElement !== 'undefined' && source instanceof HTMLImageElement);
      if (!supported) throw new TypeError('Use canvas or HTMLImageElement sources; draw ImageBitmap into a canvas before uploading.');
      const sourceSize = [source?.naturalWidth ?? source?.width, source?.naturalHeight ?? source?.height];
      if (sourceSize[0] !== backing[0] || sourceSize[1] !== backing[1]) {
        throw new RangeError('Both source images must match the canvas backing dimensions.');
      }
    }
    // Upload only after both dimension checks pass. A failed upload invalidates
    // the pair; it must not draw an old/new mixture as a successful new state.
    uploadedSize = null;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    [outgoing, incoming].forEach((source, index) => {
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, textures[index]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      const error = gl.getError();
      if (error !== gl.NO_ERROR) throw new Error(`Text-field texture upload failed with WebGL error ${error}.`);
    });
    uploadedSize = backing;
  }

  function draw(options = {}) {
    live();
    if (!uploadedSize || uploadedSize[0] !== canvas.width || uploadedSize[1] !== canvas.height) {
      throw new Error('Upload matching sources before drawing, including after a canvas resize.');
    }
    const state = prepareTextFieldState(options, size);
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.SCISSOR_TEST);
    textures.forEach((texture, index) => {
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    });
    gl.uniform1i(uniforms.From, 0);
    gl.uniform1i(uniforms.To, 1);
    gl.uniform2fv(uniforms.Backing, uploadedSize);
    gl.uniform2fv(uniforms.Layout, size);
    gl.uniform4fv(uniforms.Region, state.region);
    for (const [name, value] of [['Center', state.center], ['Radius', state.radius],
      ['Strength', state.strength], ['Cell', state.cellSize], ['Grid', state.gridSize]]) gl.uniform2fv(uniforms[name], value);
    gl.uniform3fv(uniforms.Accent, state.accent);
    gl.uniform1f(uniforms.Progress, state.progress);
    gl.uniform1f(uniforms.Envelope, state.envelope);
    gl.uniform1f(uniforms.Edge, state.edgeWidth);
    gl.uniform1ui(uniforms.Seed, state.seed);
    gl.uniform1i(uniforms.Mode, state.mode === 'refract' ? 1 : 0);
    gl.uniform1i(uniforms.Direction, ['right', 'left', 'down', 'up'].indexOf(state.direction));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const error = gl.getError();
    if (error !== gl.NO_ERROR) throw new Error(`Text-field draw failed with WebGL error ${error}.`);
    return state;
  }
  return { setSources, draw, dispose };
}
