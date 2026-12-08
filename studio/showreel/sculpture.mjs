/** Original illustrative geometry; native Canvas 2D in normalized 1600 × 900. */
const W=1600,H=900;
const C={paper:'#f3f0e8',ink:'#171819',blue:'#2146eb',red:'#ef4c2d'};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const color=(hex,f=1)=>{const n=parseInt(hex.slice(1),16);return `rgb(${Math.round(Math.min(255,(n>>16)*f))},${Math.round(Math.min(255,((n>>8)&255)*f))},${Math.round(Math.min(255,(n&255)*f))})`;};
const LIGHT=unit([-.45,-.65,1]);
const R=(p,rx,ry,rz)=>{
 let [x,y,z]=p;
 [y,z]=[y*Math.cos(rx)-z*Math.sin(rx),y*Math.sin(rx)+z*Math.cos(rx)];
 [x,z]=[x*Math.cos(ry)+z*Math.sin(ry),-x*Math.sin(ry)+z*Math.cos(ry)];
 [x,y]=[x*Math.cos(rz)-y*Math.sin(rz),x*Math.sin(rz)+y*Math.cos(rz)];
 return[x,y,z];
};
function polygon(ctx,pts,fill,edge=.45){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(edge){ctx.lineJoin='round';ctx.lineWidth=edge;ctx.strokeStyle=fill;ctx.stroke();}}
function background(ctx,bg){ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);}
function project(p,scale=1,cx=800,cy=450){return[cx+p[0]*scale,cy+p[1]*scale,p[2]];}
function softShadow(ctx,center,y,width,alpha=.09){ctx.save();ctx.translate(center,y);ctx.scale(width,26);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(23,24,25,${alpha})`);g.addColorStop(1,'rgba(23,24,25,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}

/** Five rigid faces joined on shared y-axis hinges. World geometry is independent of view. */
export function foldGeometry(progress=0){
 const u=clamp(progress),target=[0,1.12,-1.59,1.59,-1.12];
 const hinges=target.map((a,i)=>a*smooth((u-(i-1)*.115-.08)/.39));
 const points=[[0,0,0]];let angle=0;
 for(let i=0;i<5;i++){angle+=hinges[i];points.push(add(points.at(-1),[180*Math.cos(angle),0,180*Math.sin(angle)]));}
 const cx=(Math.min(...points.map(p=>p[0]))+Math.max(...points.map(p=>p[0])))/2;
 const cz=(Math.min(...points.map(p=>p[2]))+Math.max(...points.map(p=>p[2])))/2;
 return {hinges,points:points.map(p=>[p[0]-cx,p[1],p[2]-cz]),width:160,faceCount:5};
}

export function drawFold(ctx,progress,opts={}){
 const u=clamp(progress),settle=smooth(u/.82),bg=opts.bg||C.paper,accent=opts.accent||C.blue;
 background(ctx,bg);
 const g=foldGeometry(u),rx=mix(0,.70,settle),ry=mix(0,-.18,settle),rz=mix(0,-.14,settle),scale=mix(1,1.38,settle);
 const camera=p=>R(p,rx,ry,rz),proj=p=>project(camera(p),scale,opts.cx??800,opts.cy??448);
 const faces=[];const thickness=2.2;
 for(let i=0;i<5;i++){
  const a=g.points[i],b=g.points[i+1],sections=i===4?[[0,.4],[.4,1]]:[[0,1]];
  for(const [p0,p1]of sections){
   const va=a.map((x,k)=>mix(x,b[k],p0)),vb=a.map((x,k)=>mix(x,b[k],p1));
   const corners=[[va[0],-80,va[2]],[vb[0],-80,vb[2]],[vb[0],80,vb[2]],[va[0],80,va[2]]];
   const normal=unit(cross(sub(corners[1],corners[0]),sub(corners[3],corners[0])));
   const nv=camera(normal),front=nv[2]>=0;
   const lit=.61+.39*Math.max(0,dot(front?nv:mul(nv,-1),LIGHT));
   const base=i===4&&p0>=.4?C.red:accent;
   faces.push({pts:corners.map(proj),z:corners.reduce((a,p)=>a+camera(p)[2],0)/4,fill:color(front?base:C.ink,lit)});
   for(const [j,k]of[[0,1],[2,3],...(i===0&&p0===0?[[3,0]]:[]),...(i===4&&p1===1?[[1,2]]:[])]){
    const p=corners[j],q=corners[k],shift=mul(normal,-thickness);
    const edge=[p,q,add(q,shift),add(p,shift)];
    faces.push({pts:edge.map(proj),z:edge.reduce((a,p)=>a+camera(p)[2],0)/4+.01,fill:color(base,.48)});
   }
  }
 }
 if(opts.shadow!==false&&u>.1)softShadow(ctx,800,665+20*settle,380,.08*settle);
 faces.sort((a,b)=>a.z-b.z).forEach(f=>polygon(ctx,f.pts,f.fill,.45));
}

const FINAL_FOLD=foldGeometry(1).points;
function foldedCenter(s){
 const q=clamp(s)*5,i=Math.min(4,Math.floor(q)),f=q-i;
 return FINAL_FOLD[i].map((x,k)=>mix(x,FINAL_FOLD[i+1][k],f));
}
function ribbonCenter(s,relax){
 const phase=2*Math.PI*s,fold=foldedCenter(s),flow=[900*(s-.5),-180*Math.sin(phase),65*Math.cos(phase+.15)];
 return fold.map((x,k)=>mix(x,flow[k],relax));
}
function ribbonVertex(s,v,progress){
 const u=clamp(progress),relax=smooth(u/.55),turn=smooth(u/.82),phase=2*Math.PI*s;
 const center=ribbonCenter(s,relax);
 const tangent=unit([900,-180*2*Math.PI*Math.cos(phase),-65*2*Math.PI*Math.sin(phase+.15)]);
 const flat=unit([-tangent[1],tangent[0],0]),binormal=unit(cross(tangent,flat));
 const angle=turn*(.88*Math.sin(phase-.5)+.85*(s-.5));
 const wanted=add(mul(flat,Math.cos(angle)),mul(binormal,Math.sin(angle)));
 const raw=[0,1,0].map((x,k)=>mix(x,wanted[k],relax));
 const across=unit(raw);
 return add(center,mul(across,80*v));
}

export function ribbonGeometry(progress=0,segments=150,bands=8){
 const vertices=[];
 for(let i=0;i<=segments;i++){
  const row=[];for(let j=0;j<=bands;j++)row.push(ribbonVertex(i/segments,-1+2*j/bands,progress));vertices.push(row);
 }
 return {vertices,segments,bands};
}

/** Project the same material coordinates used by drawRibbon, without painting.
 * parameters includes the exact 0.88 material boundary alongside regular samples.
 */
export function ribbonProjection(progress=1,segments=240){
 const u=clamp(progress),e=smooth(u/.82),relax=smooth(u/.55);
 const camera=p=>R(p,mix(.70,.11,e),mix(-.18,-.16,e),mix(-.14,-.12,e));
 const proj=p=>project(camera(p),mix(1.38,1.18,e),800,mix(448,450,e)).slice(0,2);
 const parameters=[...new Set([...Array.from({length:segments+1},(_,i)=>i/segments),.2,.4,.6,.8,.88])].sort((a,b)=>a-b);
 return {center:parameters.map(s=>proj(ribbonCenter(s,relax))),left:parameters.map(s=>proj(ribbonVertex(s,-1,u))),right:parameters.map(s=>proj(ribbonVertex(s,1,u))),redStart:.88,parameters};
}

/** The folded material is relaxed in-place into an open surface; its final 12% stays vermilion. */
export function drawRibbon(ctx,progress,opts={}){
 const u=clamp(progress);
 if(u===0){drawFold(ctx,1,opts);return;}
 const e=smooth(u/.82),bg=opts.bg||C.paper,accent=opts.accent||C.blue;
 background(ctx,bg);
 const camera=p=>R(p,mix(.70,.11,e),mix(-.18,-.16,e),mix(-.14,-.12,e));
 const scale=mix(1.38,1.18,e),cx=opts.cx??800,cy=opts.cy??mix(448,450,e);
 const proj=p=>project(camera(p),scale,cx,cy);
 const segments=opts.segments||240,faces=[];
 // Keep crease positions and the exact material boundary in the sampling partition.
 const knots=[...new Set([...Array.from({length:segments+1},(_,i)=>i/segments),.2,.4,.6,.8,.88])].sort((a,b)=>a-b);
 const rows=knots.map(s=>[ribbonVertex(s,-1,u),ribbonVertex(s,1,u)]);
 const normalAt=(s,v)=>{
  const ds=sub(ribbonVertex(Math.min(1,s+.0001),v,u),ribbonVertex(Math.max(0,s-.0001),v,u));
  const dv=sub(ribbonVertex(s,Math.min(1,v+.0001),u),ribbonVertex(s,Math.max(-1,v-.0001),u));
  return camera(unit(cross(ds,dv)));
 };
 for(let i=0;i<knots.length-1;i++){
  const lo=knots[i],hi=knots[i+1],s=(lo+hi)/2;
  // A small overlap removes antialiased interior cracks; clipping preserves the outer boundary.
  const a=Math.max(0,lo-.0007),b=Math.min(1,hi+.0007);
  const raw=[ribbonVertex(a,-1,u),ribbonVertex(b,-1,u),ribbonVertex(b,1,u),ribbonVertex(a,1,u)];
  const colors=[-1,1].map(v=>{const n=normalAt(s,v),front=n[2]>=0,ambient=mix(.61,.50,e),lit=ambient+(1-ambient)*Math.max(0,dot(front?n:mul(n,-1),LIGHT));return color(s>=.88?C.red:(front?accent:C.ink),lit);});
  const points=raw.map(proj),delta=sub(add(points[1],points[2]),add(points[0],points[3])),axis=unit([delta[0],delta[1],0]);
  // Cover interior raster edges in screen pixels, including near-edge-on faces.
  const over=1.15;for(const j of[0,3]){points[j][0]-=axis[0]*over;points[j][1]-=axis[1]*over;}for(const j of[1,2]){points[j][0]+=axis[0]*over;points[j][1]+=axis[1]*over;}
  faces.push({pts:points,z:points.reduce((a,p)=>a+p[2],0)/4,colors});
 }
 if(opts.shadow!==false)softShadow(ctx,800,mix(685,730,e),mix(380,420,e),mix(.08,.065,e));
 ctx.save();
 const boundary=[...rows.map(row=>proj(row[0])),...rows.map(row=>proj(row[1])).reverse()];
 ctx.beginPath();boundary.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.clip();
 faces.sort((a,b)=>a.z-b.z).forEach(f=>{
  const a=mul(add(f.pts[0],f.pts[1]),.5),b=mul(add(f.pts[2],f.pts[3]),.5);
  const g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);g.addColorStop(0,f.colors[0]);g.addColorStop(1,f.colors[1]);polygon(ctx,f.pts,g,0);
 });
 ctx.restore();
}
