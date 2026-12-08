/** Four authored graphic mechanisms. 1200 × 720; deterministic six-second loops. */
const TAU = Math.PI * 2;
const mod = t => ((t % 6) + 6) % 6;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const pulse = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));

function rect(c, x, y, w, h, color) {
  c.fillStyle = color; c.fillRect(x, y, w, h);
}
function circle(c, x, y, radius, color) {
  c.beginPath(); c.arc(x, y, radius, 0, TAU); c.fillStyle = color; c.fill();
}
function path(c, points, close = true) {
  c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  if (close) c.closePath();
}
function poly(c, points, color) { path(c, points); c.fillStyle = color; c.fill(); }
function clip(c, x, y, w, h) { c.beginPath(); c.rect(x, y, w, h); c.clip(); }
function line(c, points, color, width = 1) {
  path(c, points, false); c.lineWidth = width; c.strokeStyle = color; c.stroke();
}

// A cut-metal R: the counter, shoulder and diagonal leg belong to one outline.
// Every lamina uses the same outline, so separation exposes its construction.
function letter(c) {
  c.beginPath();
  c.moveTo(-206, -244); c.lineTo(-2, -244);
  c.bezierCurveTo(143, -244, 210, -180, 210, -89);
  c.bezierCurveTo(210, -18, 167, 30, 96, 51);
  c.lineTo(229, 244); c.lineTo(110, 244); c.lineTo(-8, 66);
  c.lineTo(-100, 66); c.lineTo(-100, 244); c.lineTo(-206, 244); c.closePath();
  c.moveTo(-100, -151); c.lineTo(-2, -151);
  c.bezierCurveTo(64, -151, 99, -131, 99, -87);
  c.bezierCurveTo(99, -43, 64, -21, -2, -21);
  c.lineTo(-100, -21); c.closePath();
}

export function typography(c, seconds) {
  const t = mod(seconds), open = pulse(t, .55, 2.0, 3.65, 5.25);
  // A flat stage preserves the GIF palette for the cut metal and its layers.
  c.save(); rect(c, 0, 0, 1200, 720, '#17181b');
  c.translate(640 + open * 43, 325 - open * 15);
  c.transform(.98, -.12 + open * .045, .17, .92, 0, 0);
  const spread = lerp(5.6, 18.5, open);
  for (let i = 10; i >= 0; i--) {
    c.save(); c.translate(-i * spread, i * spread * .56);
    if (i === 10) { c.shadowColor = '#000000b8'; c.shadowBlur = 34; c.shadowOffsetX = 22; c.shadowOffsetY = 28; }
    letter(c);
    const face = c.createLinearGradient(-220, -260, 240, 250);
    if (i === 0) {
      face.addColorStop(0, '#fffef7'); face.addColorStop(.46, '#dddcd4'); face.addColorStop(1, '#f4f2e9');
    } else if (i === 5) {
      face.addColorStop(0, '#ff764e'); face.addColorStop(1, '#af301e');
    } else {
      face.addColorStop(0, i % 2 ? '#35373a' : '#a6a9a8');
      face.addColorStop(.45, i % 2 ? '#131518' : '#636b6e');
      face.addColorStop(1, i % 2 ? '#303236' : '#b7b9b2');
    }
    c.fillStyle = face; c.fill('evenodd'); c.shadowColor = 'transparent';
    c.lineWidth = i ? 1.5 : 2.4; c.strokeStyle = i ? '#dddcd24d' : '#ffffffb3'; c.stroke();
    if (i === 0) {
      // Broad shading and the cut edges carry the material at thumbnail size.
      c.globalAlpha = open * .65;
      line(c, [[-100, -151], [99, -151], [99, -21], [-100, -21]], '#303436', 1.2);
      for (const [x, y] of [[-100, -151], [99, -87], [-100, -21]]) {
        circle(c, x, y, 4.3, '#ef6844'); circle(c, x, y, 1.5, '#fff5dc');
      }
    }
    c.restore();
  }
  c.restore();
}

function rotate3(p, rx, ry, rz) {
  const a = Math.cos(rx), b = Math.sin(rx), d = Math.cos(ry), e = Math.sin(ry), f = Math.cos(rz), g = Math.sin(rz);
  const x = p[0], y = p[1] * a - p[2] * b, z = p[1] * b + p[2] * a;
  const xx = x * d + z * e, zz = -x * e + z * d;
  return [xx * f - y * g, xx * g + y * f, zz];
}
function ribbonPoint(u, v, phase) {
  const a = TAU * (u * 1.18 - .12) + .10 * Math.sin(phase);
  const radius = 151 + v * 74;
  return [Math.cos(a) * radius, (u - .5) * 575, Math.sin(a) * radius];
}
function ribbon(c, phase, view) {
  const target = view.whole ? [0, 0, 0] : rotate3(ribbonPoint(view.focus ?? .5, 0, phase), ...view.rotation);
  const projected = p => {
    const q = rotate3(p, ...view.rotation), z = q[2] - target[2];
    const perspective = 1800 / (1800 - z);
    return [(q[0] - target[0]) * view.scale * perspective + view.x,
      (q[1] - target[1]) * view.scale * perspective + view.y, z];
  };
  const faces = [], bands = [-1, -.94, -.885, .885, .94, 1];
  for (let i = 0; i < 108; i++) {
    const u0 = i / 108, u1 = (i + 1) / 108;
    for (let j = 0; j < bands.length - 1; j++) {
      const points = [[u0, bands[j]], [u1, bands[j]], [u1, bands[j + 1]], [u0, bands[j + 1]]]
        .map(([u, v]) => projected(ribbonPoint(u, v, phase)));
      const shade = .60 + .25 * Math.cos(TAU * ((u0 + u1) * .59) - .8) + .08 * (j / 4);
      let color;
      if (j === 1 || j === 3) color = `rgb(${Math.round(248 * shade)},${Math.round(221 * shade)},${Math.round(178 * shade)})`;
      else if (j === 0 || j === 4) color = `rgb(${Math.round(121 * shade)},${Math.round(36 * shade)},${Math.round(29 * shade)})`;
      else color = `rgb(${Math.round(255 * shade)},${Math.round(88 * shade)},${Math.round(53 * shade)})`;
      faces.push({points, color, z: points.reduce((a, p) => a + p[2], 0) / 4});
    }
  }
  faces.sort((a, b) => a.z - b.z);
  c.lineJoin = 'round';
  for (const f of faces) {
    path(c, f.points); c.fillStyle = f.color; c.fill(); c.strokeStyle = f.color; c.lineWidth = .65; c.stroke();
  }
}

// All three panes sample one continuous ribbon, with registered stripe edges.
// A whole view, a local crop and an end-on view give scale a visible purpose.
export function montage(c, seconds) {
  const phase = TAU * mod(seconds) / 6;
  const split = 655 + 65 * Math.sin(phase), horizon = 354 + 37 * Math.sin(phase + .4);
  c.save(); rect(c, 0, 0, 1200, 720, '#e8e3d7');
  c.save(); clip(c, 0, 0, split - 5, 720);
  rect(c, 0, 0, split, 720, '#e9e3cd');
  c.save(); c.translate(split * .49 + 30, 641); c.scale(1, .18);
  circle(c, 0, 0, 153, '#39342e18'); c.restore();
  ribbon(c, phase, {x: split * .50 - 8, y: 350, scale: .92, whole: true,
    rotation: [-.19, .35 + .51 * Math.sin(phase), -.15]});
  c.restore();
  c.save(); clip(c, split + 5, 0, 1200 - split - 5, horizon - 5);
  rect(c, split, 0, 1200 - split, horizon, '#183ac1');
  ribbon(c, phase, {x: split + (1200 - split) * .44, y: horizon * .57, scale: 2.38,
    focus: .28, rotation: [.17, -1.1 + .09 * Math.sin(phase), -.45]});
  c.restore();
  c.save(); clip(c, split + 5, horizon + 5, 1200 - split - 5, 720 - horizon - 5);
  rect(c, split, horizon, 1200 - split, 720 - horizon, '#cac5e9');
  ribbon(c, phase, {x: split + (1200 - split) * .50, y: horizon + (720 - horizon) * .50,
    scale: .76, whole: true, rotation: [1.28, -.25, .25 + .16 * Math.sin(phase)]});
  c.restore(); c.restore();
}

function apertureContour(c, rx, ry, rotation, reverse = false) {
  const n = 180;
  for (let i = 0; i <= n; i++) {
    const a = (reverse ? -i : i) / n * TAU;
    // A pinched oval gives both the silhouette and its negative space identity.
    const x = rx * (Math.cos(a) + .135 * Math.cos(3 * a));
    const y = ry * Math.sin(a) * (1 - .16 * Math.cos(2 * a));
    const px = 600 + x * Math.cos(rotation) - y * Math.sin(rotation);
    const py = 360 + x * Math.sin(rotation) + y * Math.cos(rotation);
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
}

// One continuous black/white figure is complemented by a travelling field.
// The inversion is applied after construction; every edge remains registered.
export function masks(c, seconds) {
  const phase = TAU * mod(seconds) / 6;
  c.save(); rect(c, 0, 0, 1200, 720, '#ffffff');
  const angle = -.08;
  for (let i = 0; i < 8; i++) {
    const rx = 463 - i * 47, ry = 246 - i * 25.4;
    c.beginPath(); apertureContour(c, rx, ry, angle);
    apertureContour(c, rx - 25, ry - 13.8, angle, true);
    c.fillStyle = '#000000'; c.fill('evenodd');
  }
  // The field keeps a constant width and moves slowly enough to read both states.
  const offset = Math.round(350 - 210 * Math.cos(phase));
  c.globalCompositeOperation = 'difference';
  poly(c, [[offset - 100, -80], [offset + 375, -80], [offset + 555, 800], [offset + 80, 800]], '#ffffff');
  c.globalCompositeOperation = 'source-over'; c.restore();
}

function cursor(c, x, y, pressed) {
  c.save(); c.translate(x, y); c.scale(pressed ? .94 : 1, pressed ? .94 : 1);
  path(c, [[0, 0], [0, 31], [8.6, 23.3], [15.7, 37.8], [22.0, 34.8], [14.8, 20.5], [27.3, 20.2]]);
  c.shadowColor = '#00000038'; c.shadowBlur = 4; c.shadowOffsetY = 2;
  c.fillStyle = '#111316'; c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = '#ffffff'; c.lineWidth = 2.7; c.lineJoin = 'round'; c.stroke(); c.restore();
}
function irisState(t) {
  const value = pulse(t, 1.35, 2.55, 3.25, 4.55);
  const angle = lerp(.79, -.39, value), handle = [600 + 269 * Math.cos(angle), 343 + 269 * Math.sin(angle)];
  const rest = [946, 610], closed = [600 + 269 * Math.cos(.79), 343 + 269 * Math.sin(.79)];
  let pointer;
  if (t < .55) pointer = rest;
  else if (t < 1.15) { const p = ease((t - .55) / .6); pointer = [lerp(rest[0], closed[0], p), lerp(rest[1], closed[1], p)]; }
  else if (t < 4.85) pointer = handle;
  else { const p = ease((t - 4.85) / .7); pointer = [lerp(closed[0], rest[0], p), lerp(closed[1], rest[1], p)]; }
  return {value, handle, pointer, pressed: t >= 1.25 && t < 4.7};
}
function polar(radius, angle) { return [radius * Math.cos(angle), radius * Math.sin(angle)]; }
function irisBoundary(angle, radius, twist) {
  return [polar(211, angle), polar(211 * .72 + radius * .28, angle + twist * .18),
    polar(211 * .25 + radius * .75, angle + twist * .72), polar(radius, angle + twist)];
}

// The cursor turns a small cam-ring handle. A shared value changes every blade,
// opening a clean eight-sided aperture instead of moving an unrelated decoration.
export function interaction(c, seconds) {
  const t = mod(seconds), state = irisState(t), value = state.value;
  c.save(); rect(c, 0, 0, 1200, 720, '#e9ebe6');
  c.save(); c.translate(600, 343);
  c.shadowColor = '#1a1e263d'; c.shadowBlur = 30; c.shadowOffsetY = 24;
  circle(c, 0, 0, 253, '#25282b'); c.shadowColor = 'transparent';
  const ring = c.createRadialGradient(-50, -70, 80, 0, 0, 254);
  ring.addColorStop(0, '#70767a'); ring.addColorStop(.79, '#1c1f22'); ring.addColorStop(.87, '#565c60');
  ring.addColorStop(.93, '#202428'); ring.addColorStop(1, '#767c7e'); circle(c, 0, 0, 253, ring);
  c.beginPath(); c.arc(0, 0, 244, 0, TAU); c.strokeStyle = '#c7cac683'; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.arc(0, 0, 220, 0, TAU); c.strokeStyle = '#07090b'; c.lineWidth = 7; c.stroke();
  const light = c.createRadialGradient(-25, -35, 5, 0, 0, 180);
  light.addColorStop(0, '#ffedab'); light.addColorStop(.5, '#ffbf39'); light.addColorStop(1, '#dc8128');
  circle(c, 0, 0, 212, light);
  const radius = lerp(33, 140, value), twist = lerp(.90, .29, value);
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 - .20, b = (i + 1) * TAU / 8 - .20;
    const first = irisBoundary(a, radius, twist), second = irisBoundary(b, radius, twist);
    c.beginPath(); c.moveTo(...first[0]); c.arc(0, 0, 211, a, b);
    c.bezierCurveTo(...second[1], ...second[2], ...second[3]); c.lineTo(...first[3]);
    c.bezierCurveTo(...first[2], ...first[1], ...first[0]); c.closePath();
    const shade = c.createLinearGradient(-160, -170, 160, 170);
    const k = Math.round(13 * Math.sin(a + 1.1));
    shade.addColorStop(0, `rgb(${192 + k},${198 + k},${195 + k})`);
    shade.addColorStop(.55, `rgb(${109 + k},${119 + k},${121 + k})`);
    shade.addColorStop(1, `rgb(${158 + k},${167 + k},${163 + k})`);
    c.fillStyle = shade; c.fill(); c.lineWidth = 1.7; c.strokeStyle = '#2f363a'; c.stroke();
    // A grazing highlight separates adjacent, shared blade boundaries.
    c.beginPath(); c.moveTo(...first[0]); c.bezierCurveTo(...first[1], ...first[2], ...first[3]);
    c.strokeStyle = '#eff1d940'; c.lineWidth = 1.4; c.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const p = polar(234, i * TAU / 6 + .18);
    circle(c, p[0], p[1], 5.5, '#111518');
    line(c, [[p[0] - 3.1, p[1] + .6], [p[0] + 3.1, p[1] - .6]], '#8d9697', 1.2);
  }
  c.restore();
  const [hx, hy] = state.handle;
  line(c, [[600 + (hx - 600) * .924, 343 + (hy - 343) * .924], [hx, hy]], '#1c2225', 14);
  circle(c, hx, hy, 14, '#333a3c'); circle(c, hx - 1.4, hy - 2.2, 10.5, state.pressed ? '#e59f31' : '#f5ca60');
  if (t > 1.20 && t < 1.55) {
    const p = (t - 1.20) / .35;
    c.beginPath(); c.arc(hx, hy, 19 + p * 20, 0, TAU); c.strokeStyle = `rgba(177,123,28,${(1 - p) * .45})`; c.lineWidth = 2; c.stroke();
  }
  cursor(c, state.pointer[0], state.pointer[1], state.pressed); c.restore();
}
