/**
 * Open Frame — original, seekable material constructions.
 * Canvas coordinates are illustrative units in a 1600 × 900 plate.
 * Every treatment resolves to the same authored open-bracket contour.
 * These are authored material studies, not measured physical simulations.
 */
export const MATERIALS = Object.freeze(['paper', 'clay', 'fiber', 'ink', 'fabric', 'paint', 'pixel', 'schematic']);
export const MATERIAL_LENGTHS = Object.freeze({ paper: 3.4, clay: 2.8, fiber: 3.5, ink: 2.7, fabric: 3.8, paint: 2.9, pixel: 2.4, schematic: 3.1 });
export const BRACKET_CONTOUR = Object.freeze([[510, 240], [660, 240], [660, 302], [572, 302], [572, 598], [660, 598], [660, 660], [510, 660]].map(Object.freeze));

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = x => { const p = clamp(x); return p * p * (3 - 2 * p); };
const hash = n => { let x = Math.imul(n ^ 0x41c6ce57, 0x45d9f3b); x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const rgba = (rgb, alpha = 1) => `rgba(${rgb.map(x => Math.round(clamp(x, 0, 255))).join(',')},${clamp(alpha)})`;

function polygon(ctx, points, close = true) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  if (close) ctx.closePath();
}
function bracket(ctx) { polygon(ctx, BRACKET_CONTOUR); }
function leftAndRight(ctx, fn) {
  for (let side = 0; side < 2; side++) {
    ctx.save();
    if (side) { ctx.translate(1600, 0); ctx.scale(-1, 1); }
    fn(side);
    ctx.restore();
  }
}
function line(ctx, points, color, width = 1) {
  polygon(ctx, points, false); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function disc(ctx, x, y, radius, color) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fillStyle = color; ctx.fill();
}
function plate(ctx, color, { grain = 0, seed = 1, light = true } = {}) {
  ctx.fillStyle = color; ctx.fillRect(0, 0, 1600, 900);
  if (!grain) return;
  ctx.save(); ctx.lineWidth = 1;
  for (let i = 0; i < 780; i++) {
    const x = hash(i * 5 + seed) * 1600, y = hash(i * 5 + 41 + seed) * 900;
    ctx.strokeStyle = light ? `rgba(52,45,31,${grain * (.18 + .82 * hash(i + seed))})` : `rgba(233,239,252,${grain * (.18 + .82 * hash(i + seed))})`;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1 + hash(i + 601) * 4, y + hash(i + 317) * 1.4); ctx.stroke();
  }
  ctx.restore();
}
function castShadow(ctx, { alpha = .17, blur = 22, x = 10, y = 17 } = {}) {
  ctx.save(); ctx.shadowColor = `rgba(29,27,24,${alpha})`; ctx.shadowBlur = blur; ctx.shadowOffsetX = x; ctx.shadowOffsetY = y;
  bracket(ctx); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
}
function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [position, color] of stops) g.addColorStop(position, color);
  return g;
}
function paperFace(ctx, points, color, seed, shade = 0) {
  polygon(ctx, points); ctx.fillStyle = color; ctx.fill();
  ctx.save(); polygon(ctx, points); ctx.clip();
  const minX = Math.min(...points.map(p => p[0])), maxX = Math.max(...points.map(p => p[0]));
  const minY = Math.min(...points.map(p => p[1])), maxY = Math.max(...points.map(p => p[1]));
  for (let i = 0; i < 180; i++) {
    const x = lerp(minX, maxX, hash(i * 11 + seed)), y = lerp(minY, maxY, hash(i * 11 + seed + 7));
    line(ctx, [[x, y], [x + 1.5 + hash(i + seed) * 5, y + .35]], `rgba(91,78,54,${.025 + hash(i + 15) * .045})`, .7);
  }
  ctx.fillStyle = gradient(ctx, minX, minY, maxX, maxY, [[0, 'rgba(255,255,255,.25)'], [1, `rgba(91,64,33,${.055 + shade})`]]);
  ctx.fillRect(minX, minY, maxX - minX, maxY - minY); ctx.restore();
}

// Three faces per bracket: fixed spine plus two independently cut flaps.
// Both flap hinges belong to x=572; orthographic projection preserves their shared edge.
function flap(y, angle) {
  const farX = 572 + 88 * Math.cos(angle), elevation = 88 * Math.sin(angle);
  return [[572, y], [farX, y - elevation * .32], [farX, y + 62 - elevation * .32], [572, y + 62]];
}
function paper(ctx, t) {
  plate(ctx, '#e8e1d5', { grain: .06, seed: 17 });
  leftAndRight(ctx, side => {
    const a = (1 - smooth((t - side * .1) / 1.4)) * 1.23;
    const b = -(1 - smooth((t - .21 - side * .1) / 1.5)) * 1.05;
    const top = flap(240, a), bottom = flap(598, b);
    ctx.save(); ctx.shadowColor = 'rgba(82,64,39,.24)'; ctx.shadowBlur = 22; ctx.shadowOffsetX = 10; ctx.shadowOffsetY = 16;
    polygon(ctx, [[510, 240], [572, 240], [572, 660], [510, 660]]); ctx.fillStyle = '#ede8dd'; ctx.fill();
    polygon(ctx, top); ctx.fill(); polygon(ctx, bottom); ctx.fill(); ctx.restore();
    paperFace(ctx, [[510, 240], [572, 240], [572, 660], [510, 660]], '#fcfaf1', 170 + side);
    paperFace(ctx, top, side ? '#f8d955' : '#f26447', 510 + side, .07 * Math.sin(a));
    paperFace(ctx, bottom, side ? '#f26447' : '#f8d955', 890 + side, .07 * Math.abs(Math.sin(b)));
    line(ctx, [[572, 240], [572, 302]], 'rgba(91,60,27,.29)', 1.5);
    line(ctx, [[572, 598], [572, 660]], 'rgba(91,60,27,.29)', 1.5);
    line(ctx, [[511, 241], [511, 659]], 'rgba(255,255,255,.72)', 1.3);
    // Cut edges and hinge-local scoring remain attached to the individual faces.
    line(ctx, [top[1], top[2]], 'rgba(88,47,25,.26)', 1.2);
    line(ctx, [bottom[1], bottom[2]], 'rgba(88,47,25,.26)', 1.2);
  });
}

function clay(ctx, t) {
  plate(ctx, '#f6cc7b', { grain: .035, seed: 31 });
  // Ten deliberate pose exposures; the base contact y=660 does not slide.
  const pose = Math.min(14, Math.max(0, Math.floor(t * 10))), u = smooth(pose / 14);
  leftAndRight(ctx, side => {
    ctx.translate(541, 660); ctx.scale(lerp(1.28, 1, u), lerp(.72, 1, u)); ctx.translate(-541, -660);
    castShadow(ctx, { alpha: .23, blur: 24, x: 7, y: 15 });
    bracket(ctx); ctx.fillStyle = '#bd3828'; ctx.fill();
    ctx.save(); bracket(ctx); ctx.clip();
    // A broad rounded cross-section, with all volume shading contained by the
    // registered cut contour. Stable impressions carry the handled-clay reading.
    ctx.save(); ctx.translate(-3.5, -3.5); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (let width = 72; width >= 5; width -= 2) {
      const light = Math.sin(clamp((72 - width) / 68) * Math.PI * .5);
      threadPath(ctx, 596); ctx.lineWidth = width;
      ctx.strokeStyle = rgba([lerp(181, 250, light), lerp(46, 117, light), lerp(31, 77, light)]); ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 48; i++) {
      const x = 512 + hash(i * 19 + 3 + side * 101) * 145, y = 241 + hash(i * 19 + 8) * 418;
      const r = 1.5 + hash(i * 19 + 9) * 5.2;
      const g = ctx.createRadialGradient(x + r * .3, y + r * .35, .1, x, y, r);
      g.addColorStop(0, 'rgba(122,32,17,.14)'); g.addColorStop(.67, 'rgba(160,44,22,.05)'); g.addColorStop(1, 'rgba(255,181,132,.13)');
      disc(ctx, x, y, r, g);
    }
    // Attached handling prints, not fresh per-frame noise.
    for (const [x, y, angle] of [[540, 366, -.6], [549, 564, .45], [614, 269, -.35]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
      for (let r = 6; r < 30; r += 3.8) {
        ctx.beginPath(); ctx.ellipse(0, 0, r * .67, r, 0, -.7, 2.7);
        ctx.strokeStyle = 'rgba(135,37,20,.12)'; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(-.65, -.6, r * .67, r, 0, -.7, 2.7);
        ctx.strokeStyle = 'rgba(255,165,113,.22)'; ctx.lineWidth = .8; ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  });
}

const ROUTE_LENGTH = 596;
function threadPoint(distance) {
  const d = clamp(distance, 0, ROUTE_LENGTH);
  if (d < 119) return { x: 660 - d, y: 271, angle: Math.PI };
  if (d < 477) return { x: 541, y: 271 + d - 119, angle: Math.PI / 2 };
  return { x: 541 + d - 477, y: 629, angle: 0 };
}
function threadPath(ctx, end) {
  ctx.beginPath(); ctx.moveTo(660, 271);
  for (const d of [119, 477, 596]) {
    const point = threadPoint(Math.min(end, d)); ctx.lineTo(point.x, point.y);
    if (end < d) break;
  }
}
function fiber(ctx, t) {
  plate(ctx, '#e5ebee', { grain: .035, seed: 71 });
  leftAndRight(ctx, side => {
    const p = smooth((t - side * .08) / 1.78), end = ROUTE_LENGTH * p;
    ctx.save(); ctx.shadowColor = 'rgba(31,48,80,.24)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 10;
    threadPath(ctx, end); ctx.lineWidth = 62; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.strokeStyle = '#234bb0'; ctx.stroke(); ctx.restore();
    ctx.save(); bracket(ctx); ctx.clip();
    threadPath(ctx, end); ctx.lineWidth = 62; ctx.lineJoin = 'miter'; ctx.strokeStyle = '#3154b5'; ctx.stroke();
    const spacing = 9.2;
    for (let i = 0; i * spacing < end; i++) {
      const d = i * spacing + 3, s = threadPoint(d);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
      for (let lane = -1; lane <= 1; lane++) {
        const n = lane * 18, shade = hash(i * 3 + lane + 71 + side * 17);
        const yarn = () => { ctx.beginPath(); ctx.moveTo(-5, n - 10); ctx.bezierCurveTo(9, n - 12, 10, n + 7, -4, n + 10); ctx.bezierCurveTo(-9, n + 2, -8, n - 5, -5, n - 10); };
        yarn(); ctx.strokeStyle = '#173478'; ctx.lineWidth = 7.1; ctx.stroke();
        yarn(); ctx.strokeStyle = rgba([61 + shade * 20, 93 + shade * 21, 190 + shade * 20]); ctx.lineWidth = 5.1; ctx.stroke();
        ctx.save(); ctx.translate(-.8, -.8); yarn(); ctx.strokeStyle = 'rgba(167,192,255,.42)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
        // Fine fibers follow this loop's local frame and keep stable IDs.
        for (let f = 0; f < 2; f++) {
          const fx = -4 + hash(i * 13 + lane * 7 + f + 200) * 10, fy = n - 8 + hash(i * 13 + f + 501) * 16;
          line(ctx, [[fx, fy], [fx + 1.5, fy - 2.5]], 'rgba(181,201,249,.32)', .65);
        }
      }
      ctx.restore();
    }
    // Two deliberate joining stitches disclose the corners of the continuous route.
    for (const [distance, x, y] of [[119, 541, 271], [477, 541, 629]]) if (end > distance + 15) {
      for (let i = -2; i <= 2; i++) line(ctx, [[x - 18 + i * 5, y - 22], [x + 19 + i * 5, y + 19]], 'rgba(143,174,245,.58)', 2.1);
    }
    ctx.restore();
    if (p > 0 && p < .99) {
      const s = threadPoint(end); disc(ctx, s.x, s.y, 5, '#a9c5ff');
    }
  });
}

function ink(ctx, t) {
  plate(ctx, '#f0efe4', { grain: .08, seed: 119 });
  leftAndRight(ctx, side => {
    const p = smooth((t - side * .06) / 1.58), front = 660 - p * 420;
    ctx.save(); bracket(ctx); ctx.clip();
    ctx.fillStyle = '#141d28'; ctx.fillRect(510, front, 150, 660 - front);
    for (let i = 0; i < 28; i++) {
      const x = 507 + i * 6.2, radius = 10 + hash(i + 140 + side * 37) * 13;
      disc(ctx, x, front + 4 + hash(i + 83) * 9, radius, '#141d28');
    }
    // A bounded authored density field; the target mask protects every inner gap.
    for (let i = 0; i < 500; i++) {
      const x = 510 + hash(i * 7 + side * 13 + 1) * 150, y = 240 + hash(i * 7 + 3) * 420;
      if (y < front - 4) continue;
      const r = .6 + hash(i + 630) * 2.4;
      disc(ctx, x, y, r, i % 3 ? 'rgba(58,72,83,.17)' : 'rgba(238,237,223,.13)');
    }
    for (let i = 0; i < 17; i++) {
      const x = 513 + i * 8.7;
      line(ctx, [[x, Math.max(240, front)], [x - 5 + hash(i + 4) * 10, 660]], 'rgba(2,11,22,.12)', 1 + hash(i + 2) * 3.2);
    }
    ctx.restore();
    if (p < .995) for (let i = 0; i < 15; i++) {
      const spread = 1 - p, x = 510 + hash(i * 7 + side + 700) * 150;
      const y = front - 6 - hash(i * 7 + 901) * 44 * spread;
      if (y > 215 && y < 680) disc(ctx, x, y, (.8 + hash(i + 99) * 3.1) * spread, `rgba(20,29,40,${spread * .7})`);
    }
  });
}

const CLOTH_PANELS = [
  { x: 510, y: 240, w: 62, h: 420, nx: 8, ny: 34, phase: 0 },
  { x: 572, y: 240, w: 88, h: 62, nx: 12, ny: 8, phase: .7 },
  { x: 572, y: 598, w: 88, h: 62, nx: 12, ny: 8, phase: 1.5 },
];
function clothPoint(panel, u, v, time) {
  // Entire seam boundaries are pinned. No moving texture or changing topology.
  const envelope = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
  const excitation = .35 + .65 * (1 - smooth(time / 1.8));
  const z = envelope * (17 * Math.sin(u * 10.5 + v * 5.5 + panel.phase + time * .65) + 6 * Math.sin(v * 19 - time * .5)) * excitation;
  return { x: panel.x + u * panel.w + z * .16, y: panel.y + v * panel.h - z * .35, z };
}
function fabric(ctx, t) {
  plate(ctx, '#3540b7', { grain: .022, seed: 173, light: false });
  leftAndRight(ctx, side => {
    castShadow(ctx, { alpha: .13, blur: 25, x: 6, y: 16 });
    ctx.save(); bracket(ctx); ctx.clip();
    for (const panel of CLOTH_PANELS) {
      for (let y = 0; y < panel.ny; y++) for (let x = 0; x < panel.nx; x++) {
        const u = x / panel.nx, v = y / panel.ny;
        const vertices = [[u, v], [u + 1 / panel.nx, v], [u + 1 / panel.nx, v + 1 / panel.ny], [u, v + 1 / panel.ny]].map(([a, b]) => clothPoint(panel, a, b, t + side * .2));
        const center = clothPoint(panel, u + .5 / panel.nx, v + .5 / panel.ny, t + side * .2);
        const dx = vertices[1].z - vertices[0].z, dy = vertices[3].z - vertices[0].z;
        const light = clamp(.7 - dx * .045 - dy * .025 + center.z * .006, .33, 1);
        const paint = rgba([lerp(192, 255, light), lerp(164, 247, light), lerp(71, 169, light)], .95);
        polygon(ctx, vertices.map(p => [p.x, p.y])); ctx.fillStyle = ctx.strokeStyle = paint; ctx.lineWidth = .8; ctx.fill(); ctx.stroke();
      }
      // Warp and weft are sampled from the same material surface.
      for (let i = 1; i < panel.nx * 2; i++) {
        const u = i / (panel.nx * 2), points = [];
        for (let j = 0; j <= panel.ny; j++) { const p = clothPoint(panel, u, j / panel.ny, t + side * .2); points.push([p.x, p.y]); }
        line(ctx, points, 'rgba(255,254,209,.19)', .65);
      }
      for (let j = 1; j < panel.ny * 2; j++) {
        const v = j / (panel.ny * 2), points = [];
        for (let i = 0; i <= panel.nx; i++) { const p = clothPoint(panel, i / panel.nx, v, t + side * .2); points.push([p.x, p.y]); }
        line(ctx, points, 'rgba(120,91,35,.09)', .65);
      }
    }
    ctx.restore();
    for (const [x, y] of [[510, 240], [660, 240], [510, 660], [660, 660]]) {
      disc(ctx, x, y, 3.5, '#fdf1af'); disc(ctx, x, y, 1.2, '#67609a');
    }
    line(ctx, [[511, 240], [511, 660]], 'rgba(255,255,210,.35)', 1);
  });
}

function paint(ctx, t) {
  plate(ctx, '#f8e74d', { grain: .025, seed: 211 });
  leftAndRight(ctx, side => {
    const u = smooth(t / 1.55);
    ctx.translate(541, 450); ctx.transform(lerp(.84, 1, u), lerp(.08, 0, u), lerp(-.09, 0, u), 1, 0, 0); ctx.translate(-541, -450);
    castShadow(ctx, { alpha: .15, blur: 11, x: 8, y: 11 });
    bracket(ctx); ctx.fillStyle = side ? '#176aba' : '#ed5949'; ctx.fill();
    ctx.save(); bracket(ctx); ctx.clip();
    const palette = side ? ['#164d9a', '#1774b9', '#248fca', '#3db5ce', '#153d7d', '#74d0d5'] : ['#c83d39', '#f46b50', '#f88864', '#e34b44', '#b43138', '#ffad76'];
    for (let i = 0; i < 115; i++) {
      const x = 502 + hash(i * 17 + 811 + side * 101) * 164, y = 228 + hash(i * 17 + 813) * 448;
      const vertical = y > 302 && y < 598;
      const length = 15 + hash(i * 17 + 817) * 61, width = 5 + hash(i * 17 + 819) * 17;
      const angle = vertical ? Math.PI / 2 + (hash(i + 41) - .5) * .2 : (hash(i + 43) - .5) * .24;
      ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.lineCap = 'butt';
      const opacity = clamp((u * 1.25 - hash(i + 71) * .3) * 3);
      ctx.globalAlpha = opacity;
      line(ctx, [[-length * .5, 0], [length * .5, 0]], palette[i % palette.length], width);
      for (let ridge = 0; ridge < 4; ridge++) {
        const offset = (hash(i * 7 + ridge + 831) - .5) * width;
        line(ctx, [[-length * .5 + hash(i + ridge + 31) * 6, offset], [length * .5 - hash(i + ridge + 71) * 8, offset + .7]], i % 3 ? 'rgba(255,234,172,.25)' : 'rgba(75,28,40,.18)', .75);
      }
      ctx.restore();
    }
    line(ctx, [[518, 648], [518, 247], [651, 247]], side ? '#6bc5dc' : '#ffae79', 4);
    ctx.restore();
  });
}

function pixel(ctx, t) {
  plate(ctx, '#172b26');
  // Logical raster: 800×450, enlarged 2× to this plate. Each tile is 6×6 logical pixels.
  // All construction positions are sampled on a 2-unit grid; only tile poses are stepped.
  const tick = Math.floor(t * 12) / 12;
  const palette = ['#a5d75d', '#aade69', '#b7e875', '#94ca52', '#c7ed8b'];
  leftAndRight(ctx, side => {
    for (let panelIndex = 0; panelIndex < CLOTH_PANELS.length; panelIndex++) {
      const panel = CLOTH_PANELS[panelIndex];
      for (let y = panel.y, row = 0; y < panel.y + panel.h; y += 12, row++) for (let x = panel.x, column = 0; x < panel.x + panel.w; x += 12, column++) {
      const cellId = row * 17 + column + side * 1009 + panelIndex * 557;
      const delay = (1 - (y - 240) / 420) * .75 + hash(cellId + 713) * .4;
      const p = smooth((tick - delay) / .55);
      if (p <= 0) continue;
      const dx = Math.round((1 - p) * (column < 5 ? -36 : 48) / 2) * 2;
      const dy = Math.round((1 - p) * -70 / 2) * 2;
      const right = Math.min(x + 12, panel.x + panel.w), bottom = Math.min(y + 12, panel.y + panel.h);
      const w = Math.max(2, right - x), h = Math.max(2, bottom - y);
      // Partial boundary tiles keep the exact two-unit silhouette and protected aperture.
      ctx.fillStyle = palette[Math.floor(hash(cellId + 19) * palette.length)]; ctx.fillRect(x + dx, y + dy, w, h);
      if (p > .98) {
        ctx.fillStyle = 'rgba(224,255,181,.32)'; ctx.fillRect(x, y, w, 2);
        if (hash(cellId + 123) > .62) { ctx.fillStyle = 'rgba(42,88,40,.2)'; ctx.fillRect(x + w - 2, y + 2, 2, Math.max(0, h - 2)); }
      }
    }
    }
  });
}

function dimension(ctx, x0, y0, x1, y1) {
  line(ctx, [[x0, y0], [x1, y1]], 'rgba(200,222,244,.5)', 1);
  const angle = Math.atan2(y1 - y0, x1 - x0), dx = Math.cos(angle + Math.PI / 4) * 7, dy = Math.sin(angle + Math.PI / 4) * 7;
  line(ctx, [[x0 - dx, y0 - dy], [x0 + dx, y0 + dy]], 'rgba(222,237,253,.75)', 1.4);
  line(ctx, [[x1 - dx, y1 - dy], [x1 + dx, y1 + dy]], 'rgba(222,237,253,.75)', 1.4);
}
function schematic(ctx, t) {
  plate(ctx, '#153e70', { grain: .035, seed: 271, light: false });
  ctx.save(); ctx.strokeStyle = 'rgba(164,201,234,.035)'; ctx.lineWidth = .7;
  for (let x = 40; x < 1600; x += 40) line(ctx, [[x, 0], [x, 900]], 'rgba(164,201,234,.035)', .7);
  for (let y = 30; y < 900; y += 40) line(ctx, [[0, y], [1600, y]], 'rgba(164,201,234,.035)', .7);
  ctx.restore();
  leftAndRight(ctx, side => {
    const u = smooth((t - side * .06) / 1.6), angle = .98 * (1 - u);
    const panels = [[[510, 240], [572, 240], [572, 660], [510, 660]], flap(240, angle), flap(598, -angle)];
    ctx.save(); ctx.setLineDash([6, 7]); bracket(ctx); ctx.strokeStyle = 'rgba(203,225,247,.3)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
    for (let index = 0; index < panels.length; index++) {
      const face = panels[index]; polygon(ctx, face); ctx.fillStyle = 'rgba(201,224,243,.08)'; ctx.fill();
      ctx.save(); polygon(ctx, face); ctx.clip();
      for (let y = 210; y < 700; y += 10) line(ctx, [[500, y], [680, y - 90]], 'rgba(201,224,243,.22)', 1);
      ctx.restore(); polygon(ctx, face); ctx.strokeStyle = '#d5e5f3'; ctx.lineWidth = 2.4; ctx.stroke();
    }
    // All leaders terminate on the actual shared hinges, in the same subject coordinates.
    for (const y of [240, 302, 598, 660]) {
      disc(ctx, 572, y, 4.2, '#f7ca6b'); disc(ctx, 572, y, 1.6, '#153e70');
    }
    dimension(ctx, 468, 240, 468, 660); dimension(ctx, 510, 204, 660, 204);
    line(ctx, [[477, 240], [504, 240]], 'rgba(200,222,244,.4)', 1);
    line(ctx, [[477, 660], [504, 660]], 'rgba(200,222,244,.4)', 1);
    line(ctx, [[510, 214], [510, 232]], 'rgba(200,222,244,.4)', 1);
    line(ctx, [[660, 214], [660, 232]], 'rgba(200,222,244,.4)', 1);
    if (u < .98) {
      ctx.beginPath(); ctx.ellipse(572, 271, 72, 24, 0, -Math.PI / 2, -Math.PI / 2 + angle);
      ctx.strokeStyle = 'rgba(246,201,107,.8)'; ctx.lineWidth = 1.8; ctx.stroke();
    }
  });
}

const DRAW = { paper, clay, fiber, ink, fabric, paint, pixel, schematic };

function heldLight(ctx, kind, t) {
  if (t < 1.8 || !['paper', 'clay', 'fiber', 'paint'].includes(kind)) return;
  // Only the broad illumination changes during a hold. Surface marks and cut
  // landmarks stay still; this is not an independent texture animation.
  const gain = smooth((t - 1.8) / .6), drift = Math.sin((t - 1.8) * .8) * 18;
  leftAndRight(ctx, side => {
    ctx.save(); bracket(ctx); ctx.clip();
    ctx.fillStyle = gradient(ctx, 490 + drift, 220, 690 + drift, 700,
      [[0, 'rgba(255,247,219,0)'], [.38, `rgba(255,247,219,${gain * (side ? .045 : .07)})`], [.72, 'rgba(255,247,219,0)']]);
    ctx.fillRect(510, 240, 150, 420); ctx.restore();
  });
}

/** Draw a complete 1600×900 plate. time is local seconds and never advances hidden state.
 * options.settle=true skips construction; a number supplies a minimum local time.
 * options.variant is reserved for caller metadata; it never reseeds surface identity.
 */
export function drawMaterial(ctx, kind, time, options = {}) {
  if (!MATERIALS.includes(kind)) throw new RangeError(`Unknown Open Frame material: ${kind}`);
  if (!Number.isFinite(time)) throw new TypeError('Material time must be finite seconds');
  const settle = options.settle === true ? 2.2 : Number.isFinite(options.settle) ? options.settle : 0;
  const t = Math.max(0, time, settle);
  ctx.save();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  DRAW[kind](ctx, t);
  heldLight(ctx, kind, t);
  ctx.restore();
}
