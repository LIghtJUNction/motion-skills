// Original CPU study. No external assets, random state, network or dependencies.
export const duration = 3;
export function state(t) {
  if (!Number.isFinite(t) || t < 0 || t > duration) throw new RangeError('time must be in [0,3]');
  // Match cut at 2 s keeps the anchor while changing the interpretation to a dial.
  const x = t < 2 ? 54 + 106 * Math.min(t / 1.6, 1) : 160;
  return { x, y: 90, radius: 22, detail: t >= 2, age: t - 1.6 };
}
export function pixel(x, y, t) {
  const s = state(t), bg = [22, 29, 35];
  const dx = x - s.x, dy = y - s.y;
  let c = bg;
  // Far structural stripe; object and foreground have distinct depth ownership.
  if (y > 117 && y < 122) c = [50, 61, 66];
  if (dx * dx + dy * dy <= s.radius ** 2) {
    // Authored directional reflectance, not physical light transport.
    const k = Math.max(0, 1 - Math.abs(dx + 9) / 18);
    c = [Math.round(168 + 43*k), Math.round(103 + 35*k), Math.round(46 + 20*k)];
    if (s.detail && Math.abs(dx) < 2 && dy < 0) c = [37, 40, 39];
  }
  // Six finite-lived chips, emitted only after the disc clears the baffle.
  if (s.age >= 0 && s.age < .36) {
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const px = 160 + Math.cos(a) * (24 + 32*s.age);
      const py = 90 + Math.sin(a) * (24 + 32*s.age) + 45*s.age*s.age;
      if (Math.abs(x-px) < 1.3 && Math.abs(y-py) < 1.3) c = [185, 162, 121];
    }
  }
  // Front baffle always wins; no additive bloom may leak through it.
  if (!s.detail && x >= 92 && x < 125 && y >= 43 && y < 137) c = [63, 79, 82];
  return c;
}
export function frame(t, width=320, height=180) {
  if (![width,height].every(n=>Number.isInteger(n)&&n>0&&n<=1920)) throw new RangeError('invalid dimensions');
  const bytes = new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const offset=(y*width+x)*4;
    bytes.set(pixel((x+.5)*320/width,(y+.5)*180/height,t),offset); bytes[offset+3]=255;
  }
  return bytes;
}
// The normal repository entry point: tools/render.mjs --scene THIS_FILE.
export function render(ctx,t,width,height) {
  const image=ctx.createImageData(width,height); image.data.set(frame(t,width,height));
  ctx.putImageData(image,0,0);
}
