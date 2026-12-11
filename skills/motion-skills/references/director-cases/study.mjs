/** Original synthetic studies. No downloaded assets, dependencies or audio. */
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
export const kinds = ['causal', 'prediction', 'reaction', 'feedback'];
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { x = clamp(x); return x*x*(3-2*x); };
export function sample(kind, seconds, reducedMotion = false) {
  if (!kinds.includes(kind)) throw new Error(`Unknown study: ${kind}`);
  if (!Number.isFinite(seconds)) throw new Error('seconds must be finite');
  const t = reducedMotion ? 2 : Math.max(0, seconds);
  if (kind === 'causal') {
    const p = ease((t-.35)/.65);
    const x = p < .45 ? 90+230*p/.45 : p < .6 ? 320 : 320+230*(p-.6)/.4;
    const y = p < .45 ? 180 : p < .6 ? 180-70*(p-.45)/.15 : 110;
    return { kind, x, y, lit: t>=1, p };
  }
  if (kind === 'prediction') {
    const p = ease((t-1.05)/.6);
    const x = p < .3 ? 110+150*p/.3 : p < .6 ? 260 : 260+270*(p-.6)/.4;
    const y = p < .3 ? 180 : p < .6 ? 180+80*(p-.3)/.3 : 260;
    return { kind, x, y, p };
  }
  if (kind === 'reaction') {
    const push = ease((t-.25)/.35);
    const release = ease((t-.85)/.45);
    const compression = t<.72 ? 0 : .08*Math.sin(Math.PI*clamp((t-.72)/.58));
    return { kind, x: 150+150*push-150*release, y: 180, compression, p: push };
  }
  const p = ease((t-.3)/.7);
  return { kind, p, closed: t>=1, accent: ease((t-1)/.18) };
}
// Small declarative primitives are shared by Canvas and SVG: one source of layout.
export function primitives(s) {
  const a = [ ['rect',0,0,640,360,'#101c27'] ];
  const line = (x,y,w,h,c='#526779') => a.push(['rect',x,y,w,h,c]);
  const dot = (x,y,r,c='#ffd17c') => a.push(['circle',x,y,r,c]);
  if (s.kind==='causal' || s.kind==='prediction') {
    line(80,178,480,4); line(318,108,4,144);
    line(320,s.kind==='causal'?108:258,240,4);
    if(s.kind==='prediction') {
      line(258,178,4,84);line(260,258,60,4);
      line(280,125,12,95,'#b3c7d5');
    }
    dot(s.x,s.y,16);
    if(s.lit) dot(550,110,24,'#82d9c0');
  } else if(s.kind==='reaction') {
    line(340,220,180,5);
    // Soft pad's bottom remains y=220.
    a.push(['rect',340,150+70*s.compression,160,70*(1-s.compression),'#82d9c0']);
    dot(s.x,180,40);
  } else {
    line(390,100,6,160); line(390,254,170,6); line(554,100,6,160);
    for(let i=0;i<3;i++) {
      const p=ease((s.p-i*.16)/.68);
      a.push(['rect',80+120*i+(330-120*i)*p,140+28*i,52,22,'#ffd17c']);
    }
    if(s.closed) line(390,100,170,6,'#82d9c0');
  }
  return a;
}
export function render(ctx, seconds, width, height) {
  const index = Math.min(3,Math.max(0,Math.floor(seconds/2)));
  const s=sample(kinds[index],Math.max(0,seconds-index*2));
  ctx.save();ctx.scale(width/640,height/360);
  for(const [type,x,y,w,h,c] of primitives(s)) {
    ctx.fillStyle=type==='circle'?h:c;
    if(type==='rect') ctx.fillRect(x,y,w,h);
    else { ctx.beginPath();ctx.arc(x,y,w,0,Math.PI*2);ctx.fill(); }
  }
  ctx.restore();
}
export function svgContactSheet() {
  const frames=[0,.85,1.8];
  let out='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="800" viewBox="0 0 1920 1600"><title>Original director studies: static samples, not playback</title>';
  for(let row=0;row<4;row++) for(let col=0;col<3;col++) {
    out+=`<g transform="translate(${col*640} ${row*400})">`;
    for(const [type,x,y,w,h,c] of primitives(sample(kinds[row],frames[col]))) {
      out+=type==='rect'?`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`:`<circle cx="${x}" cy="${y}" r="${w}" fill="${h}"/>`;
    }
    out+=`<text x="20" y="385" font-family="sans-serif" font-size="22">${kinds[row]} / ${frames[col]}s</text></g>`;
  }
  return out+'</svg>';
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  if(process.argv.length!==4 || process.argv[2]!=='--svg') throw new Error('Usage: node study.mjs --svg OUTPUT.svg');
  await writeFile(process.argv[3],svgContactSheet());
  console.log(`Wrote static contact sheet: ${process.argv[3]}`);
}
