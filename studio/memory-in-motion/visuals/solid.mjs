/**
 * A deterministic beveled memory page, drawn with Canvas 2D.
 * Coordinates are logical output pixels; Euler angles are radians (X, Y, Z).
 * +Z faces the viewer. Geometry is culled and sorted in camera space.
 * No fonts, textures, external renderer, or mutable frame state are required.
 */

const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = a => { const d = Math.hypot(...a) || 1; return a.map(v => v / d); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t));
const css = (a, alpha = 1) => `rgba(${a.slice(0,3).map(v => Math.round(clamp(v, 0, 255))).join(',')},${clamp(alpha)})`;
const WHITE = [255, 255, 251], BLACK = [8, 12, 20];
const LIGHT = norm([-0.55, -0.8, 1.45]);

function rgb(value) {
  if (Array.isArray(value)) return value.slice(0, 3);
  const s = String(value || '#e8e4d8').trim();
  if (/^#[0-9a-f]{3}$/i.test(s)) return [...s.slice(1)].map(v => parseInt(v + v, 16));
  if (/^#[0-9a-f]{6,8}$/i.test(s)) return [1,3,5].map(i => parseInt(s.slice(i, i+2),16));
  const m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (m) return m.slice(1,4).map(Number);
  const named = {white:WHITE, black:BLACK, ivory:[245,243,230], blue:[38,71,240], red:[239,64,43], silver:[173,183,194]};
  return named[s.toLowerCase()] || [232,228,216];
}

function path(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i=1; i<points.length; i++) ctx.lineTo(points[i][0],points[i][1]);
  ctx.closePath();
}

function insetPolygon(poly, amount) {
  return poly.map((p,i) => {
    const a = poly[(i+poly.length-1)%poly.length], b = poly[(i+1)%poly.length];
    const u = norm([p[0]-a[0],p[1]-a[1],0]);
    const v = norm([b[0]-p[0],b[1]-p[1],0]);
    const n1 = [-u[1],u[0]], n2 = [-v[1],v[0]];
    const bis = norm([n1[0]+n2[0],n1[1]+n2[1],0]);
    const k = amount / Math.max(.08,bis[0]*n1[0]+bis[1]*n1[1]);
    return [p[0]+bis[0]*k,p[1]+bis[1]*k];
  });
}

function roundedLoop(poly, radius, z) {
  const out=[];
  for(let i=0;i<poly.length;i++) {
    const p=poly[i], a=poly[(i+poly.length-1)%poly.length], b=poly[(i+1)%poly.length];
    const u=norm([p[0]-a[0],p[1]-a[1],0]), v=norm([b[0]-p[0],b[1]-p[1],0]);
    const r=Math.min(radius,Math.hypot(p[0]-a[0],p[1]-a[1])*.22,Math.hypot(b[0]-p[0],b[1]-p[1])*.22);
    const s=[p[0]-u[0]*r,p[1]-u[1]*r], e=[p[0]+v[0]*r,p[1]+v[1]*r];
    for(const t of [0,.2,.4,.6,.8,1]) {
      const q=1-t;
      out.push([q*q*s[0]+2*q*t*p[0]+t*t*e[0],q*q*s[1]+2*q*t*p[1]+t*t*e[1],z]);
    }
  }
  return out;
}

function rotation(rx,ry,rz) {
  const sx=Math.sin(rx),cx=Math.cos(rx),sy=Math.sin(ry),cy=Math.cos(ry),sz=Math.sin(rz),cz=Math.cos(rz);
  return p => {
    const y=p[1]*cx-p[2]*sx, z=p[1]*sx+p[2]*cx;
    const x=p[0]*cy+z*sy, zz=-p[0]*sy+z*cy;
    return [x*cz-y*sz,x*sz+y*cz,zz];
  };
}

/**
 * drawSlab(ctx, {x,y,size,aspect,rx,ry,rz,depth,color,material,accent,notch,time,alpha})
 * material: 'ceramic' or 'metal' ('metallic' / 'chrome' are accepted aliases).
 * Optional shadow=false is useful when many pages are closely assembled.
 * Returns projected bounds, the face normal, and a local->screen projector.
 */
export function drawSlab(ctx, options={}) {
  const {
    x=960,y=540,size=500,aspect=1.35,rx=-.36,ry=-.4,rz=-.08,
    depth=size*.065,color='#e8e4d8',material='ceramic',accent,
    notch=true,time=0,alpha=1,shadow=true,
  }=options;
  if (!(size>0) || !(aspect>0) || !(alpha>0)) return null;
  const w=size,h=size/aspect,d=Math.max(.15,depth),b=Math.min(d*.32,size*.011);
  const cut=notch?Math.min(w*.12,h*.21):0;
  const poly=notch ? [[-w/2,-h/2],[w/2-cut,-h/2],[w/2,-h/2+cut],[w/2,h/2],[-w/2,h/2]] : [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
  const radius=Math.max(.8,size*.014),inner=insetPolygon(poly,b);
  const front=roundedLoop(inner,Math.max(.6,radius-b),d/2);
  const upper=roundedLoop(poly,radius,d/2-b);
  const lower=roundedLoop(poly,radius,-d/2+b);
  const back=roundedLoop(inner,Math.max(.6,radius-b),-d/2);
  const rotate=rotation(rx,ry,rz),focal=Math.max(2400,size*4.8);
  const projectCamera=p => { const s=focal/(focal-p[2]);return [x+p[0]*s,y+p[1]*s]; };
  const project=p => projectCamera(rotate(p));
  const faces=[];
  function add(points,kind) {
    const vertices=points.map(rotate),center=[0,0,0];
    for(const v of vertices) for(let j=0;j<3;j++)center[j]+=v[j]/vertices.length;
    let normal;
    if(kind==='front') normal=rotate([0,0,1]);
    else if(kind==='back') normal=rotate([0,0,-1]);
    else normal=norm(cross(sub(vertices[1],vertices[0]),sub(vertices[2],vertices[0])));
    if(dot(normal,[-center[0],-center[1],focal-center[2]])<=0)return;
    faces.push({vertices,points:vertices.map(projectCamera),center,normal,kind});
  }
  add(front,'front');
  add(back.slice().reverse(),'back');
  for(let i=0;i<front.length;i++) {
    const j=(i+1)%front.length;
    add([front[i],upper[i],upper[j],front[j]],'bevel');
    add([upper[i],lower[i],lower[j],upper[j]],'side');
    add([lower[i],back[i],back[j],lower[j]],'bevel');
  }
  faces.sort((a,b)=>a.center[2]-b.center[2]);
  const all=upper.concat(lower,front,back).map(project);
  const bounds={left:Math.min(...all.map(p=>p[0])),right:Math.max(...all.map(p=>p[0])),top:Math.min(...all.map(p=>p[1])),bottom:Math.max(...all.map(p=>p[1]))};
  const base=rgb(color),metal=/metal|chrome|silver/.test(material);
  ctx.save();
  ctx.globalAlpha*=clamp(alpha);
  if(shadow) {
    // A broad ground shadow, independent of time and stable through rotation.
    const span=(bounds.right-bounds.left)*.58;
    ctx.save();
    ctx.translate(x+size*.055,bounds.bottom+size*.065);
    ctx.scale(Math.max(1,span),Math.max(1,size*.095));
    const g=ctx.createRadialGradient(-.08,0,.04,0,0,1);
    g.addColorStop(0,'rgba(5,9,16,0.16)');g.addColorStop(.45,'rgba(5,9,16,0.075)');g.addColorStop(1,'rgba(5,9,16,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  for(const face of faces) {
    const diffuse=clamp(dot(face.normal,LIGHT));
    const facing=clamp(face.normal[2]);
    path(ctx,face.points);
    if(face.kind==='front'||face.kind==='back') {
      const z=face.kind==='front'?d/2:-d/2;
      const a=project([-w*.52,-h*.46,z]),e=project([w*.58,h*.58,z]);
      const g=ctx.createLinearGradient(a[0],a[1],e[0],e[1]);
      if(metal) {
        // Broad reflected light cards; their position follows surface orientation.
        const shift=clamp(.5+face.normal[0]*.15-face.normal[1]*.12,.3,.7);
        const lo=mix(BLACK,base,.42+diffuse*.18),mid=mix(base,WHITE,.2+diffuse*.22);
        g.addColorStop(0,css(mix(lo,WHITE,.10)));
        g.addColorStop(Math.max(.08,shift-.30),css(mid));
        g.addColorStop(Math.max(.16,shift-.13),css(mix(base,WHITE,.84)));
        g.addColorStop(shift,css(mix(base,WHITE,.48)));
        g.addColorStop(Math.min(.87,shift+.09),css(lo));
        g.addColorStop(Math.min(.94,shift+.28),css(mix(base,WHITE,.56)));
        g.addColorStop(1,css(mix(base,BLACK,.30)));
      } else {
        const lit=mix(base,WHITE,.11+diffuse*.19),shade=mix(base,BLACK,.10+.15*(1-diffuse));
        g.addColorStop(0,css(lit));g.addColorStop(.38,css(base));g.addColorStop(1,css(shade));
      }
      ctx.fillStyle=g;ctx.fill();
      ctx.save();path(ctx,face.points);ctx.clip();
      // Soft, coherent light falloff; no decorative noise or overlaid wireframe.
      const lightPoint=project([-w*.28,-h*.42,z]);
      const r=Math.max(w,h)*.85;
      const glow=ctx.createRadialGradient(lightPoint[0],lightPoint[1],0,lightPoint[0],lightPoint[1],r);
      glow.addColorStop(0,`rgba(255,255,251,${metal?.17:.12})`);glow.addColorStop(1,'rgba(255,255,251,0)');
      ctx.fillStyle=glow;ctx.fillRect(bounds.left-2,bounds.top-2,bounds.right-bounds.left+4,bounds.bottom-bounds.top+4);
      if(accent && face.kind==='front') {
        const ax=-w*.35,ay=h*.31,aw=w*.135,ah=Math.max(1.2,h*.009);
        path(ctx,[[ax,ay,z+.03],[ax+aw,ay,z+.03],[ax+aw,ay+ah,z+.03],[ax,ay+ah,z+.03]].map(project));
        ctx.fillStyle=css(rgb(accent),.88);ctx.fill();
      }
      ctx.restore();
    } else {
      const isBevel=face.kind==='bevel';
      const half=norm([LIGHT[0],LIGHT[1],LIGHT[2]+1]);
      const spec=Math.pow(clamp(dot(face.normal,half)),metal?18:28);
      let tone=mix(BLACK,base,(metal?.30:.42)+diffuse*(metal?.53:.49));
      if(isBevel)tone=mix(tone,WHITE,.06+diffuse*.16+spec*(metal?.68:.36));
      else tone=mix(tone,WHITE,spec*(metal?.32:.13));
      ctx.fillStyle=css(tone);ctx.fill();
      // Underpaint shared edges by less than one pixel to suppress raster cracks.
      ctx.lineJoin='round';ctx.lineWidth=.55;ctx.strokeStyle=css(tone);ctx.stroke();
    }
  }
  ctx.restore();
  return {bounds,normal:rotate([0,0,1]),project,front:front.map(project),time};
}

/** A deliberately modest stack helper; a scene may instead position each page. */
export function drawSlabStack(ctx,options={}) {
  const {count=5,gap=14,stepX=-5,stepY=-8,...slab}=options;
  const output=[];
  for(let i=count-1;i>=0;i--)output.push(drawSlab(ctx,{...slab,x:(slab.x??960)+i*stepX,y:(slab.y??540)+i*(stepY-gap),shadow:i===count-1 && slab.shadow!==false}));
  return output;
}
