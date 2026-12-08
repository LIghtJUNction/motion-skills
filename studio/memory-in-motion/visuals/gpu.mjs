import {createCanvas} from '@napi-rs/canvas';

/*
 * VRAM passage: one indexed page grid, expressed as pixels, ribbons or a surface.
 * Every (column,row) retains its membership while the presentation changes.
 * This is authored illustrative geometry, not a performance visualization.
 */
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const add = (a,b) => a.map((v,i) => v+b[i]);
const sub = (a,b) => a.map((v,i) => v-b[i]);
const scale = (a,b) => a.map(v => v*b);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => {const s = Math.hypot(...a)||1; return scale(a,1/s);};
const dot = (a,b) => a.reduce((v,q,i)=>v+q*b[i],0);
const palettes = [
  [0.00, [26,30,74]], [0.20,[51,76,217]], [0.39,[123,144,226]],
  [0.57,[225,231,222]], [0.71,[240,184,204]], [0.83,[207,229,149]], [1,[243,246,226]],
];
function rgb(c) { return `rgb(${c.map(x=>Math.round(clamp(x,0,255))).join(',')})`; }
function colorAt(k, light) {
  k=clamp(k); let c=palettes[palettes.length-1][1];
  for(let i=1;i<palettes.length;i++) if(k<=palettes[i][0]) {
    const a=palettes[i-1],b=palettes[i],f=(k-a[0])/(b[0]-a[0]);
    c=a[1].map((v,j)=>mix(v,b[1][j],f));break;
  }
  return c.map(v=>v*light);
}
function rotate(v, rx, ry, rz) {
  let [x,y,z]=v, c=Math.cos(rx),s=Math.sin(rx);
  [y,z]=[y*c-z*s,y*s+z*c];c=Math.cos(ry);s=Math.sin(ry);
  [x,z]=[x*c+z*s,-x*s+z*c];c=Math.cos(rz);s=Math.sin(rz);
  return [x*c-y*s,x*s+y*c,z];
}
function point(u,v,time,progress,mode) {
  // A cut upper-right corner is retained by every representation.
  const right=1-.15*clamp((.20-v)/.20);
  const a=-1+u*right*2, b=(v-.5)*1.37;
  const curl=1.48 + .15*Math.sin(time*.55);
  const warped=[
    Math.sin(a*curl)/curl*1.30 + .075*Math.sin(b*3.3+time*.56),
    b+.16*Math.sin(a*2.2+time*.74),
    (1-Math.cos(a*curl))*.76 + .22*Math.sin(b*3.4+a*.9+time*.81),
  ];
  const blend=smooth(progress);
  const flat=[a,b,0];
  let p=flat.map((q,i)=>mix(q,warped[i],blend));
  if(mode==='raster') {
    const settle=smooth((progress-v*.12)/.88);
    // Parallel scan rows remain present; their z excursion arrives in a wave.
    p=flat.map((q,i)=>mix(q,warped[i],settle));
    p[0]+=(1-settle)*.18*Math.sin(v*TAU*2+time*2);
  }
  return rotate(p, .42+.10*Math.sin(time*.23), -.34+.13*Math.sin(time*.35), -.23);
}
function project(v,x,y,size) {
  const k=3.9/(3.9-v[2]);
  return [x+v[0]*size*.54*k,y+v[1]*size*.54*k,v[2]];
}
function path(ctx,points) {
  ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
  ctx.closePath();
}

/**
 * Draw a seekable illustrative GPU image formation on a transparent canvas.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} options See the parent production's API contract.
 */
export function drawGpu(ctx,{
  x=960,y=540,size=780,time=0,progress=1,mode='surface',accent='#d7ff49',
  alpha=1,
}={}) {
  progress=clamp(progress);ctx.save();ctx.globalAlpha*=alpha;
  const cols=mode==='raster'?42:54, rows=mode==='wire'?28:42;
  const grid=[];
  for(let j=0;j<=rows;j++) {
    const row=[];
    for(let i=0;i<=cols;i++) {
      const p=point(i/cols,j/rows,time,progress,mode);
      row.push({p,s:project(p,x,y,size)});
    }
    grid.push(row);
  }
  const faces=[];
  const lighting=unit([-.45,-.70,1.5]);
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const q=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]];
    const norm=unit(cross(sub(q[1].p,q[0].p),sub(q[3].p,q[0].p)));
    const depth=q.reduce((s,p)=>s+p.p[2],0)/4;
    const light=.66+.34*Math.abs(dot(norm,lighting));
    const facing=Math.abs(norm[2]);
    // A broad anisotropic highlight reads as a coherent reflective sheet.
    const band=.5+.5*Math.sin(norm[0]*2.8+norm[1]*3.4+(i/cols)*1.30+time*.42);
    const k=clamp(.12+.74*band+.12*facing);
    const spec=Math.pow(Math.max(0,dot(norm,lighting)),14)*.27;
    const color=colorAt(k,light+spec);
    faces.push({q,depth,color,i,j,norm});
  }
  faces.sort((a,b)=>a.depth-b.depth);
  if(mode==='wire') {
    // Opaque warm-black backing supplies correct hidden-surface occlusion.
    for(const f of faces){
      path(ctx,f.q.map(p=>p.s));ctx.fillStyle='#11130f';ctx.fill();
      const facing=Math.abs(f.norm[2]);
      ctx.strokeStyle=`rgba(231,237,209,${.25+.48*facing})`;
      ctx.lineWidth=size*.0009;ctx.stroke();
    }
    // A single selected row remains an attached data landmark.
    const row=Math.round(rows*.37);
    ctx.beginPath();grid[row].forEach((q,i)=>i?ctx.lineTo(q.s[0],q.s[1]):ctx.moveTo(q.s[0],q.s[1]));
    ctx.strokeStyle=accent;ctx.lineWidth=size*.004;ctx.stroke();
  } else {
    for(const f of faces) {
      const center=f.q.reduce((a,p)=>add(a,p.s),[0,0,0]).map(v=>v/4);
      const shrink=mode==='raster'?.93:1.0018;
      const pts=f.q.map(p=>p.s.map((v,i)=>i<2?mix(center[i],v,shrink):v));
      path(ctx,pts);ctx.fillStyle=rgb(f.color);ctx.fill();
      if(mode==='surface') {
        // A thin matching stroke seals antialias seams without a faceted grid.
        ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=Math.max(.45,size*.00055);ctx.stroke();
      } else {
        ctx.strokeStyle='rgba(244,247,236,.12)';ctx.lineWidth=.45;ctx.stroke();
      }
    }
    // Fine, attached horizontal data traces add material grain, not floating HUD.
    if(mode==='surface') {
      for(let j=1;j<rows;j+=2) {
        const points=grid[j];
        ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.s[0],p.s[1]):ctx.moveTo(p.s[0],p.s[1]));
        ctx.strokeStyle='rgba(252,253,244,.16)';ctx.lineWidth=size*.00065;ctx.stroke();
      }
    }
  }
  // The physical page rim preserves its silhouette and cut-corner landmark.
  const edge=[];
  for(let i=0;i<=cols;i++)edge.push(grid[0][i].s);
  for(let j=1;j<=rows;j++)edge.push(grid[j][cols].s);
  for(let i=cols-1;i>=0;i--)edge.push(grid[rows][i].s);
  for(let j=rows-1;j>0;j--)edge.push(grid[j][0].s);
  path(ctx,edge);ctx.strokeStyle=mode==='wire'?'rgba(247,250,230,.80)':'rgba(246,248,227,.77)';
  ctx.lineWidth=size*.002;ctx.stroke();
  ctx.restore();
}

export default drawGpu;

// The second VRAM world renders an actual image first, then reveals its sampling.
// Indexed torus vertices are rasterized with a depth buffer; coarse pixels are
// reductions of that same image, not unrelated colored squares.
const FB_RES = 768, FB_U=128, FB_V=64;
const fbCanvas=createCanvas(FB_RES,FB_RES), fbCtx=fbCanvas.getContext('2d');
const sampleCanvas=createCanvas(FB_RES,FB_RES), sampleCtx=sampleCanvas.getContext('2d');
const fbImage=fbCtx.createImageData(FB_RES,FB_RES);
const fbDepth=new Float32Array(FB_RES*FB_RES);
const torusBase=[];
for(let j=0;j<=FB_V;j++)for(let i=0;i<=FB_U;i++) {
  const u=i/FB_U*TAU,v=j/FB_V*TAU,cu=Math.cos(u),su=Math.sin(u),cv=Math.cos(v),sv=Math.sin(v);
  const radius=1+.35*cv;
  const pos=[radius*cu,.76*radius*su,.35*sv+.065*Math.sin(2*u)];
  const du=[-radius*su,.76*radius*cu,.13*Math.cos(2*u)];
  const dv=[-.35*sv*cu,-.76*.35*sv*su,.35*cv];
  torusBase.push({pos,n:unit(cross(du,dv)),u,v});
}
function envChrome(n, u, time) {
  // Three large studio reflections, plus faint colored environment edges.
  const rx=2*n[0]*n[2],ry=2*n[1]*n[2],rz=2*n[2]*n[2]-1;
  const broad=Math.exp(-Math.pow((rx+.24)/.36,4));
  const strip=Math.exp(-Math.pow((ry-.57)/.18,2));
  const low=Math.exp(-Math.pow((ry+.64)/.09,2));
  const grad=.095+.08*(ry+1)+.04*rz;
  let silver=clamp(grad+.63*broad+.75*strip+.40*low,.045,1);
  const inner=.87+.13*Math.abs(Math.cos(u));
  silver*=inner;
  const blue=Math.exp(-Math.pow((rx-.72)/.32,2))*.13;
  const warm=Math.exp(-Math.pow((rx+.80)/.24,2))*.12;
  const lime=Math.exp(-Math.pow((ry+.17)/.16,2))*Math.max(0,rx)*.08;
  return [clamp(silver+warm+lime)*255,clamp(silver+warm*.4+lime)*255,clamp(silver+blue-warm*.18-lime*.6)*255];
}
function rasterTri(a,b,c) {
  const minx=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),maxx=Math.min(FB_RES-1,Math.floor(Math.max(a.x,b.x,c.x)));
  const miny=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y))),maxy=Math.min(FB_RES-1,Math.floor(Math.max(a.y,b.y,c.y)));
  const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
  if(Math.abs(den)<1e-6)return;
  const inv=1/den;
  for(let py=miny;py<=maxy;py++)for(let px=minx;px<=maxx;px++) {
    const wa=((b.y-c.y)*(px-c.x)+(c.x-b.x)*(py-c.y))*inv;
    const wb=((c.y-a.y)*(px-c.x)+(a.x-c.x)*(py-c.y))*inv;
    const wc=1-wa-wb;
    if(wa<-.001||wb<-.001||wc<-.001)continue;
    const z=wa*a.z+wb*b.z+wc*c.z,index=py*FB_RES+px;
    if(z<=fbDepth[index])continue;
    fbDepth[index]=z;const p=index*4;
    for(let j=0;j<3;j++)fbImage.data[p+j]=wa*a.color[j]+wb*b.color[j]+wc*c.color[j];
    fbImage.data[p+3]=255;
  }
}
function chromeFrame(time) {
  fbImage.data.fill(0);fbDepth.fill(-Infinity);
  const rx=.34+.16*Math.sin(time*.48),ry=-.30+.15*Math.sin(time*.37),rz=-.22+.09*Math.sin(time*.64);
  const vertices=torusBase.map(q=>{
    const p=rotate(q.pos,rx,ry,rz),n=rotate(q.n,rx,ry,rz);
    const k=4.5/(4.5-p[2]);
    return {x:FB_RES*.5+p[0]*FB_RES*.335*k,y:FB_RES*.5+p[1]*FB_RES*.335*k,z:p[2],color:envChrome(n,q.u,time)};
  });
  for(let j=0;j<FB_V;j++)for(let i=0;i<FB_U;i++) {
    const a=j*(FB_U+1)+i,b=a+1,c=a+FB_U+2,d=a+FB_U+1;
    rasterTri(vertices[a],vertices[b],vertices[c]);rasterTri(vertices[a],vertices[c],vertices[d]);
  }
  fbCtx.putImageData(fbImage,0,0);return fbCanvas;
}

/** A pixel framebuffer resolving an original chrome oval sculpture. */
export function drawFramebuffer(ctx,{
  x=960,y=540,size=1260,time=0,progress=1,mode='chrome',alpha=1,
}={}) {
  progress=clamp(progress);const source=chromeFrame(time);
  const levels=[14,22,34,52,80,128,256,768];
  const level=levels[Math.min(levels.length-1,Math.floor(progress*levels.length))];
  ctx.save();ctx.globalAlpha*=alpha;
  if(progress>=.94&&mode!=='pixels') {
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(source,x-size/2,y-size/2,size,size);
  } else {
    sampleCtx.clearRect(0,0,FB_RES,FB_RES);
    sampleCtx.imageSmoothingEnabled=true;sampleCtx.imageSmoothingQuality='high';
    sampleCtx.drawImage(source,0,0,FB_RES,FB_RES,0,0,level,level);
    // Small gaps expose sampling only while the image is coarse enough to read.
    if(level<=80) {
      const data=sampleCtx.getImageData(0,0,level,level).data;
      const cell=size/level,gap=Math.max(1,cell*.055);
      for(let j=0;j<level;j++)for(let i=0;i<level;i++) {
        const at=(j*level+i)*4;if(data[at+3]<12)continue;
        const left=x-size/2+i*cell,top=y-size/2+j*cell;
        ctx.fillStyle=`rgba(${data[at]},${data[at+1]},${data[at+2]},${data[at+3]/255})`;
        ctx.fillRect(left+gap/2,top+gap/2,cell-gap,cell-gap);
      }
    } else {
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(sampleCanvas,0,0,level,level,x-size/2,y-size/2,size,size);
    }
  }
  ctx.restore();
}
