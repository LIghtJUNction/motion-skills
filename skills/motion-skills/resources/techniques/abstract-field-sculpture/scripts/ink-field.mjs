// Consume music_lanes.py output. Seconds always refer to the full production mix.
const clamp = x => Math.max(0, Math.min(1, x));

export function musicClock(data, accents) {
  const { hz, duration, low, body, air, onset } = data;
  const last = Math.ceil(duration * hz - 1e-8);
  if (!Number.isInteger(hz) || hz < 1 || !Number.isFinite(duration) || duration <= 0 ||
      ![low, body, air, onset].every(lane => Array.isArray(lane) &&
        lane.length === last + 1 && lane.length >= 2 &&
        lane.every(v => Number.isFinite(v) && v >= 0 && v <= 1))) {
    throw new RangeError('Invalid music lanes');
  }
  if (accents !== undefined && (!Array.isArray(accents) || accents.some((t, i) =>
    !Number.isFinite(t) || t < 0 || t >= duration || (i && t <= accents[i - 1])))) {
    throw new RangeError('Expected ordered accent times in the mix');
  }
  // Integrate the interpolated velocity once. Random seeks and sharded renders
  // then follow the same path, including across rests and tempo changes.
  const distance = new Float64Array(low.length);
  for (let i = 1; i < low.length; ++i) {
    distance[i] = distance[i - 1] + (low[i - 1] + low[i]) / (2 * hz);
  }
  return function sample(t) {
    if (!Number.isFinite(t) || t < 0 || t > duration) throw new RangeError('Time outside mix');
    const i = Math.min(Math.floor(t * hz), low.length - 2);
    const f = clamp(t * hz - i);
    const read = lane => lane[i] + f * (lane[i + 1] - lane[i]);
    let hit = read(onset);
    if (accents !== undefined) {
      let lo = 0, hi = accents.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (accents[mid] <= t) lo = mid + 1;
        else hi = mid;
      }
      hit = lo ? Math.exp((accents[lo - 1] - t) / .12) : 0;
    }
    const bass = read(low);
    return { low: bass, body: read(body), air: read(air), hit,
      travel: distance[i] + f * (low[i] + bass) / (2 * hz) };
  };
}

// xy in world units, y up. x result = signed pigment boundary, y = line coordinate.
// Supply a different GLSL field for each subject. The default is a fold in a sheet.
const fold = `
vec2 field(vec2 p) {
  float a = p.x * 3.1 + travel * .62;
  float crest = (.13 + .019 * sound.x) * sin(a) + .08 * p.x;
  float d = p.y - crest;
  float spread = .78 + .35 * cos(a + .7) + .18 * sin(7. * p.x - .4 * travel)
               - .15 * sound.y;
  return vec2(d, d / spread + .065 * sin(3. * d - a));
}`;

const vertex = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

const fragment = geometry => `#version 300 es
precision highp float;
uniform vec2 resolution, center;
uniform vec4 sound, cue;
uniform float zoom, angle, travel, seconds, pigment, lines, spacing, fracture, filament;
uniform vec3 dye, foil;
uniform sampler2D matte;
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
             mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y) - .5;
}
float wash(vec2 p, float frequency) {
  float a = .52, sum = 0.;
  for (int i = 0; i < 6; ++i) {
    float footprint = frequency / (resolution.y * zoom);
    sum += a * noise(p) * (1. - smoothstep(.35, 1., footprint));
    p = mat2(1.66,1.23,-1.23,1.66) * p + 7.;
    frequency *= 2.066;
    a *= .59;
  }
  return sum;
}
// Integrate the periodic stroke over a pixel. Above Nyquist fade to mean ink.
float integral(float v, float width) {
  return floor(v) * width + min(fract(v), width);
}
float engraving(float v, float width) {
  float dx = max(.0001, fwidth(v));
  float a = v + .5*width;
  float ink = (integral(a+.5*dx,width)-integral(a-.5*dx,width))/dx;
  return mix(clamp(ink,0.,1.), width, smoothstep(.32,.63,dx));
}
${geometry}
void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  vec2 screen = (gl_FragCoord.xy - .5 * resolution) / resolution.y;
  // Keep the matte registered while only the outer field tears.
  float strip = floor(screen.y * 153.);
  float shift = (hash(vec2(strip, 17.)) - .5) * fracture * .14;
  screen.x += shift * smoothstep(.06, .48, abs(screen.x));
  float c = cos(angle), s = sin(angle);
  vec2 p = center + mat2(c,s,-s,c) * screen / zoom;
  vec2 q = field(p);
  float d = q.x, u = q.y;
  float drift = wash(p * 4.2 + vec2(.09,-.04) * travel, 4.2);
  float fiber = wash(p * vec2(32., 59.) + drift * 3., 59.);
  float stain = drift + .56 * fiber;
  float edge = d + .028 * stain;
  float aa = max(.00001, fwidth(edge));
  float paper = smoothstep(-aa, aa, edge);
  float mist = exp(-abs(d + .12*stain) * 8.);
  float thread = engraving(u / spacing, .19 + .055 * sound.z);
  float gather = exp(-abs(u) * 6.8);
  float glint = exp(-abs(d) * 65.) * (.24 + .36 * sound.w);
  float density = .021 + .12*mist + .27*mist*stain
                + .11*fiber*(.3+mist) + lines * gather * (.13 + .72*thread);
  vec3 dark = vec3(.012,.012,.017);
  vec3 light = vec3(.975,.967,.95);
  float tint = pigment * clamp(.12 + 1.4*mist + .54*stain, 0., 1.);
  vec3 base = mix(dark, light, paper);
  vec3 paint = mix(base, mix(light, dark, paper), clamp(density, 0., .93));
  paint = mix(paint, dye, tint * (.16 + .23*lines*thread*gather + .26*mist));
  paint = mix(paint, mix(light,foil,pigment), glint);
  // The zero contour can remain when the other lines fade. Scale its core in pixels.
  float px = abs(u) / max(.000001, length(vec2(dFdx(u), dFdy(u))));
  float core = 1. - smoothstep(.3, 1.25, px);
  float halo = exp(-px * .18) * (.17 + .23 * sound.w);
  vec3 threadColor = mix(mix(light,dark,paper), foil, pigment);
  paint = mix(paint, threadColor, filament * min(1., core + halo));
  // Composite a clean, independently drawn silhouette after the frequencies.
  float subject = texture(matte, uv).a;
  paint = mix(paint, mix(light, dark, paper), subject);
  float grain = hash(gl_FragCoord.xy) - .5;
  color = vec4(paint + .032 * grain, 1.);
}`;

// Use a dedicated WebGL2 canvas. The optional Canvas2D alpha matte is top-left.
export function createInkField(canvas, geometry = fold, {
  dye = [.14, .20, .74], foil = [.93, .69, .32],
} = {}) {
  if (![dye, foil].every(rgb => rgb.length === 3 && rgb.every(v => Number.isFinite(v) && v === clamp(v)))) {
    throw new RangeError('Expected RGB triples in [0,1]');
  }
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('Ink fields require WebGL2');
  const program = gl.createProgram();
  try {
    for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment(geometry)]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (err) {
    gl.deleteProgram(program);
    throw err;
  }
  const matte = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, matte);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const transparent = new Uint8Array(4);
  const locations = new Map();
  function set(name, ...values) {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    gl['uniform' + values.length + 'f'](locations.get(name), ...values);
  }
  function draw({ seconds, music, mask, center = [0, 0], zoom = 1, angle = 0,
    pigment = 0, lines = 1, spacing = .014, fracture = 0, filament = 0, cue = [0, 0, 0, 0] }) {
    const { low, body, air, hit, travel } = music;
    if (center.length !== 2 || cue.length !== 4 || zoom <= 0 || spacing <= 0 ||
        ![seconds, ...center, ...cue, zoom, angle, spacing, travel].every(Number.isFinite) ||
        ![low, body, air, hit, pigment, lines, fracture, filament].every(v => Number.isFinite(v) && v === clamp(v))) {
      throw new RangeError('Invalid field controls');
    }
    const { width, height } = canvas;
    if (mask && (mask.width !== width || mask.height !== height)) throw new Error('Matte size mismatch');
    gl.useProgram(program);
    gl.viewport(0, 0, width, height);
    set('resolution', width, height);
    set('center', ...center);
    set('sound', low, body, air, hit);
    set('cue', ...cue);
    set('travel', travel);
    set('seconds', seconds);
    set('angle', angle);
    set('zoom', zoom);
    set('pigment', pigment);
    set('lines', lines);
    set('spacing', spacing);
    set('fracture', fracture);
    set('filament', filament);
    set('dye', ...dye);
    set('foil', ...foil);
    gl.bindTexture(gl.TEXTURE_2D, matte);
    if (mask) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, transparent);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw new Error('Ink field draw failed');
    return canvas;
  }
  // Register a vector drawing to a world point before the optional strip effect.
  function project([x, y], { center = [0, 0], zoom = 1, angle = 0 } = {}) {
    const dx = x - center[0], dy = y - center[1], c = Math.cos(angle), s = Math.sin(angle);
    const { width, height } = canvas;
    return [width / 2 + height * zoom * (c * dx + s * dy),
      height / 2 - height * zoom * (c * dy - s * dx)];
  }
  function dispose() {
    gl.deleteTexture(matte);
    gl.deleteProgram(program);
  }
  return { draw, project, dispose };
}
