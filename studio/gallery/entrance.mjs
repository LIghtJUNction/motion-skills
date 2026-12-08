/** Five authored material mechanisms. Canvas2D, 1200 × 720, six-second loops. */
const W=1200,H=720,TAU=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
const lerp=(a,b,p)=>a+(b-a)*p;
const clock=t=>((t%6)+6)%6;
const envelope=(t,a,b,c,d)=>ease((t-a)/b)*(1-ease((t-c)/d));
const shift=(p,x,y)=>p.map(([a,b])=>[a+x,b+y]);
function path(c,p){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()}
function polygon(c,p,color){path(c,p);c.fillStyle=color;c.fill()}
function stroke(c,p,color,width=1,closed=false){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(closed)c.closePath();c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function disk(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()}
function begin(c,color){c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.lineJoin='round';c.lineCap='round';c.fillStyle=color;c.fillRect(0,0,W,H)}
function gradient(c,x0,y0,x1,y1,stops){const g=c.createLinearGradient(x0,y0,x1,y1);for(const [at,color]of stops)g.addColorStop(at,color);return g}
function ellipse(c,x,y,rx,ry,color,rotation=0){c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,TAU);c.fillStyle=color;c.fill()}

// One carved, asymmetric shell opens a long slit into a deep architectural
// aperture. The inner walls remain attached to the same edges throughout.
export function entrance(c,seconds){
 const t=clock(seconds),open=envelope(t,.25,1.65,3.55,1.85);
 begin(c,'#0c1018');c.translate(598,350);c.rotate(-.25);
 const bezier=(a,b,d,e,n=64)=>Array.from({length:n+1},(_,i)=>{const q=i/n,u=1-q;return [0,1].map(k=>u*u*u*a[k]+3*u*u*q*b[k]+3*u*q*q*d[k]+q*q*q*e[k])});
 const outer=[...bezier([-328,44],[-213,-240-22*open],[153,-225+36*open],[320,-43]),...bezier([320,-43],[204,243+18*open],[-167,235-28*open],[-328,44]).slice(1)];
 const inner=[...bezier([-240,31],[-140,-23-150*open],[160,-33-144*open],[240,-30]),...bezier([240,-30],[145,34+155*open],[-166,49+137*open],[-240,31]).slice(1)];
 const depth=[37,43],rearOuter=shift(outer,...depth),rearInner=shift(inner,...depth);
 polygon(c,shift(rearOuter,22,28),'#05070c');
 polygon(c,rearOuter,gradient(c,-260,-150,260,220,[[0,'#2356df'],[.48,'#112b76'],[1,'#08122d']]));
 polygon(c,rearInner,gradient(c,-260,-110,250,170,[[0,'#0b101d'],[.6,'#0b142a'],[1,'#142b5b']]));
 // A warm reveal belongs to the rear wall, and is occluded by the shell.
 c.save();path(c,rearInner);c.clip();
 polygon(c,[[74,-210],[110,-210],[177,230],[141,230]],gradient(c,70,-100,170,170,[[0,'#f5ad78'],[1,'#d95c32']]));
 c.restore();
 for(let i=0;i<inner.length-1;i++){
  const f=i/(inner.length-1),shade=f<.5?'#244a9c':'#0c1b3a';
  polygon(c,[inner[i],inner[i+1],rearInner[i+1],rearInner[i]],shade);
 }
 c.beginPath();outer.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();inner.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.fillStyle=gradient(c,-250,-210,220,220,[[0,'#fffdf4'],[.42,'#eaedec'],[1,'#adb9c6']]);c.fill('evenodd');
 stroke(c,outer.slice(0,65),'#fafcf8',1.8);
 stroke(c,inner.slice(0,65),'#8c9daf',1.7);
 stroke(c,inner.slice(65),'#f2f4ec',1.7);
 c.restore();
}

const axon=(x,z,h=0)=>[638+.94*x-.43*z,420+.24*x+.67*z-h];
function capsulePoints(radius=112,half=208){
 const p=[];for(let i=0;i<=48;i++){const a=-Math.PI/2+i/48*Math.PI;p.push([half+radius*Math.cos(a),radius*Math.sin(a)])}
 for(let i=0;i<=48;i++){const a=Math.PI/2+i/48*Math.PI;p.push([-half+radius*Math.cos(a),radius*Math.sin(a)])}return p;
}
function flatSolid(c,world,h,depth,top,side){
 const upper=world.map(([x,z])=>axon(x,z,h)),lower=world.map(([x,z])=>axon(x,z,h-depth));
 polygon(c,lower,side);
 for(let i=0;i<upper.length;i++){const j=(i+1)%upper.length;polygon(c,[upper[i],upper[j],lower[j],lower[i]],side)}
 polygon(c,upper,top);return upper;
}

// A keyed inlay follows the same profile as the carved socket. The casing is a
// rounded machine part, with a continuous edge and a deep, readable recess.
export function install(c,seconds){
 const t=clock(seconds),seat=envelope(t,.4,1.65,3.6,1.75);
 begin(c,'#f2f1ec');
 ellipse(c,660,500,318,49,'#dedfdc',.11);
 const outer=capsulePoints(),hole=[[-102,-71],[-61,-71],[-26,-37],[26,-37],[61,-71],[102,-71],[102,71],[61,71],[26,37],[-26,37],[-61,71],[-102,71]];
 const top=outer.map(([x,z])=>axon(x,z)),bottom=outer.map(([x,z])=>axon(x,z,-30));
 polygon(c,bottom,'#11171c');
 for(let i=0;i<top.length;i++){const j=(i+1)%top.length;polygon(c,[top[i],top[j],bottom[j],bottom[i]],'#151f27')}
 const cavity=hole.map(([x,z])=>axon(x,z,-25));polygon(c,cavity,'#070d14');
 c.beginPath();outer.forEach(([x,z],i)=>{const p=axon(x,z);i?c.lineTo(...p):c.moveTo(...p)});c.closePath();
 hole.forEach(([x,z],i)=>{const p=axon(x,z);i?c.lineTo(...p):c.moveTo(...p)});c.closePath();
 c.fillStyle=gradient(c,340,230,830,535,[[0,'#3c4a56'],[.52,'#202c36'],[1,'#14202a']]);c.fill('evenodd');
 stroke(c,top,'#72818b',1.4,true);
 const lip=hole.map(([x,z])=>axon(x,z));stroke(c,lip,'#5d6c79',2,true);
 // Inlay translation, vertical seating and changing cast shadow share one clock.
 const dx=-180*(1-ease(seat*1.45)),height=174*(1-ease((seat-.15)/.85))+1;
 const insert=hole.map(([x,z])=>[x*.965+dx,z*.955]);
 c.save();c.globalAlpha=.15*(1-seat);polygon(c,insert.map(([x,z])=>axon(x+height*.23,z+height*.2,1)),'#030810');c.restore();
 const keyPaint=gradient(c,300,140,740,470,[[0,'#638cff'],[.38,'#2457ff'],[1,'#1134b3']]);
 let face;
 if(height<24){
  // The casing's top occludes every below-plane face outside its real socket.
  c.save();path(c,lip);c.clip();flatSolid(c,insert,height,24,keyPaint,'#092372');c.restore();
  face=flatSolid(c,insert,height,height,keyPaint,'#092372');
 }else face=flatSolid(c,insert,height,24,keyPaint,'#092372');
 stroke(c,face.slice(0,4),'#a2baff',2);
 // A small copper-facing cut edge remains part of the key, not a status mark.
 stroke(c,[face[3],face[4]],'#f29c6f',3);
 c.restore();
}

// One impact releases a visible contact chain. The following slabs wait for the
// predecessor, then elastic hinges recover from the far end without a reset.
export function causality(c,seconds){
 const t=clock(seconds),count=10;
 begin(c,'#1946df');
 stroke(c,[[204,491],[1113,491]],'#1135ad',3);
 const profile=[[-15,-216],[15,-216],[29,-206],[29,9],[15,0],[-15,0]];
 const angles=Array.from({length:count},(_,i)=>.88*envelope(t,.95+i*.105,.34,3.0+(count-1-i)*.115,.68));
 // The next slab's rear-face plane constrains every vertex of its predecessor.
 // Include the visible side thickness, so a falling slab cannot outrun contact
 // and penetrate a neighbour. The far-end hinge also drives the return chain.
 const clearance=(a,b)=>{
  const delta=a-b,co=Math.cos(delta),si=Math.sin(delta);
  return Math.max(...profile.map(([x,y])=>x*co-y*si))-72*Math.cos(b)+15;
 };
 for(let i=count-2;i>=0;i--){
  if(clearance(angles[i],angles[i+1])<=-.5)continue;
  let low=angles[i+1],high=angles[i];
  for(let iteration=0;iteration<24;iteration++){
   const angle=(low+high)/2;
   if(clearance(angle,angles[i+1])>-.5)high=angle;else low=angle;
  }
  angles[i]=low;
 }
 const pieces=angles.map((angle,i)=>({x:244+i*72,y:482,angle}));
 for(const o of [...pieces].reverse()){
  ellipse(c,o.x+23,496,29+43*Math.sin(o.angle),8,'#1238b5');
  c.save();c.translate(o.x,o.y);c.rotate(o.angle);
  polygon(c,profile,'#8da9d5');
  c.beginPath();c.roundRect(-15,-216,30,216,3);c.fillStyle=gradient(c,-15,-216,15,0,[[0,'#fffcee'],[.65,'#e8e9e5'],[1,'#c8d5df']]);c.fill();
  stroke(c,[[-14,-212],[-14,-2]],'#ffffff',1.7);
  c.restore();disk(c,o.x,o.y,5,'#0b2b9a');
 }
 const approach=envelope(t,.4,.55,1.35,.8),x=244-15-43-78*(1-approach),y=320;
 const copper=c.createRadialGradient(x-17,y-20,2,x+8,y+12,55);copper.addColorStop(0,'#ffc182');copper.addColorStop(.5,'#ff824c');copper.addColorStop(1,'#ce3d1d');
 disk(c,x,y,43,copper);
 c.restore();
}

// Three independently curved paths resolve into one trilobed contour. Each
// path changes curvature as it arrives; the result is more than a translated tile.
export function director(c,seconds){
 const t=clock(seconds),join=envelope(t,.25,1.85,3.65,1.85);
 begin(c,'#f0f1ed');
 // Frame the released paths and their cast shadows with a 60 px vertical margin.
 c.translate(600,330);c.scale(.84,.84);c.translate(-600,-350);
 const parts=[],colors=[['#1c53ee','#102f8c','#799cff'],['#ee7546','#9d3c24','#ffb68a'],['#26333d','#111a23','#677987']];
 for(let i=0;i<3;i++){
  const a=-Math.PI/2+i*TAU/3,b=a+TAU/3,mid=(a+b)/2;
  const dx=Math.cos(mid)*85*(1-join),dy=Math.sin(mid)*85*(1-join);
  const turn=[.43,-.30,.23][i]*(1-join),pts=[];
  function point(u,side){
   const q=lerp(a+.006,b-.006,u)+turn*Math.sin(Math.PI*u);
   const r=194*(1+.16*Math.cos(3*q)) + side*40 + 44*(1-join)*Math.sin(Math.PI*u);
   return [600+dx+r*Math.cos(q),350+dy+r*Math.sin(q)];
  }
  for(let j=0;j<=56;j++)pts.push(point(j/56,1));
  for(let j=56;j>=0;j--)pts.push(point(j/56,-1));
  parts.push({pts,i});
 }
 for(const {pts}of parts)polygon(c,shift(pts,14,24),'#d7d9d5');
 for(const {pts,i}of parts){
  polygon(c,shift(pts,5,11),colors[i][1]);
  polygon(c,pts,gradient(c,380,160,790,580,[[0,colors[i][2]],[.22,colors[i][0]],[1,colors[i][1]]]));
  stroke(c,pts.slice(0,57),colors[i][2],2);
 }
 c.restore();
}

const paperProject=([x,z,h])=>[608+.96*x-.50*z,436+.26*x+.54*z-.93*h];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const difference=(a,b)=>a.map((n,i)=>n-b[i]);

// A continuous spiral cut lifts from a flat sheet. The narrow gaps and the
// unbroken strip disclose the construction; height changes one connected form.
export function studio(c,seconds){
 const t=clock(seconds),lift=envelope(t,.35,1.8,3.6,1.75),steps=240;
 begin(c,'#ecefeb');
 const sample=(u,side=0)=>{const a=-.55+u*TAU*3,r=40+240*u+side*37;return [r*Math.cos(a),r*Math.sin(a),270*lift*Math.pow(1-u,.9)]};
 const quads=[];
 for(let i=0;i<steps;i++){
  const u=i/steps,v=(i+1)/steps,points=[sample(u,-1),sample(u,1),sample(v,1),sample(v,-1)];
  const normal=cross(difference(points[1],points[0]),difference(points[3],points[0]));
  const n=Math.hypot(...normal),brightness=(normal[0]*-.4+normal[1]*-.35+normal[2])/(n*1.13);
  const shade=Math.round(35+31*Math.max(0,brightness));
  const depth=points.reduce((s,p)=>s+.45*p[0]+.8*p[1]+.38*p[2],0)/4;
  quads.push({points,depth,shade});
 }
 // A quiet projected shadow describes the same lifted strip on its ground plane.
 c.save();c.globalAlpha=.18;
 for(const {points}of quads){const p=points.map(([x,z,h])=>paperProject([x+h*.38,z+h*.22,-10]));polygon(c,p,'#778a83')}
 c.restore();
 quads.sort((a,b)=>a.depth-b.depth);
 for(const {points,shade}of quads){
  const top=points.map(paperProject),bottom=points.map(([x,z,h])=>paperProject([x,z,h-6]));
  polygon(c,[top[1],top[2],bottom[2],bottom[1]],'#102327');
  polygon(c,[top[0],top[3],bottom[3],bottom[0]],'#14252a');
  polygon(c,top,`rgb(${shade-10},${shade},${shade+7})`);
  // Shared seam coverage prevents hairline gaps between the sampled quads.
  stroke(c,top,`rgb(${shade-10},${shade},${shade+7})`,.75,true);
  stroke(c,[top[1],top[2]],'#728e97',1.1);
 }
 stroke(c,[paperProject(sample(0,-1)),paperProject(sample(0,1))],'#f99b70',4);
 c.restore();
}
