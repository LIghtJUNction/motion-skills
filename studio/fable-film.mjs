/**
 * The Creative Thread — an original Motion Skills film.
 * One authored spline is represented by materials, typography, particles,
 * time samples and composable layers. These scenes belong to this film only.
 * Rebuild material plates with tools/fable-materials.py before rendering.
 */
import { readFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { shotAt } from '../skills/fable-promo/scripts/match-cut.mjs';
import { makeLattice, drawPointCloud } from '../skills/cinematic-point-cloud/scripts/point-cloud.mjs';
import { drawText } from '../skills/soft-type-reveals/scripts/type-motion.mjs';
import { drawPlane } from '../skills/spatial-interface-motion/scripts/spatial-motion.mjs';
import { scanState, traceUntil } from '../skills/causal-scan-trace/scripts/scan-trace.mjs';
import { waveAt } from '../skills/reactive-icon-field/scripts/reactive-field.mjs';
import { cameraAt, projectPoint } from '../skills/semantic-atlas-camera/scripts/atlas-camera.mjs';

const require = createRequire(import.meta.url);
let canvasModule;
try { canvasModule = require('@napi-rs/canvas'); }
catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND' || !process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  canvasModule = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas'));
}
const { createCanvas, loadImage } = canvasModule;
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = resolve(process.env.FABLE_ASSET_DIR || join(root, 'dist/fable-plates'));
let geometry;
try { geometry = JSON.parse(await readFile(join(assets, 'geometry.json'), 'utf8')); }
catch (error) { throw new Error('Build the film material plates first: blender -b --python tools/fable-materials.py -- --output dist/fable-plates', {cause:error}); }

export const DURATION = 20;
export const SHOTS = [
  {id:'paper', start:0, end:3},
  {id:'chrome', start:3, end:5.2},
  {id:'glass', start:5.2, end:6.88},
  {id:'construction', start:6.88, end:7.84},
  {id:'type', start:7.84, end:8.76},
  {id:'points', start:8.76, end:9.96},
  {id:'layers', start:9.96, end:10.92},
  {id:'relations', start:10.92, end:12.08},
  {id:'feedback', start:12.08, end:13.2},
  {id:'light', start:13.2, end:14.4},
  {id:'signature', start:14.4, end:20},
];
const TAU = 2*Math.PI;
const clamp = (x,a=0,b=1) => Math.max(a,Math.min(b,x));
const mix = (a,b,u) => a+(b-a)*u;
const ease = u => {u=clamp(u);return u*u*(3-2*u);};
const plates = new Map();
const lattice = makeLattice(54,168);
const viewport = {x:0,y:0,width:1920,height:1080};
const steadyCamera = {x:960,y:540,scale:1,focusId:'creative-thread'};

async function plate(name) {
  if (!plates.has(name)) plates.set(name, loadImage(join(assets, name+'.png')));
  return plates.get(name);
}
function sample(u, edge='center') {
  const points = geometry[edge], f = clamp(u)*(points.length-1), i=Math.min(points.length-2,Math.floor(f));
  const a=points[i],b=points[i+1],q=f-i;
  return {x:mix(a.x,b.x,q),y:mix(a.y,b.y,q)};
}
function tangent(u) {
  const a=sample(u-.001),b=sample(u+.001),d=Math.hypot(b.x-a.x,b.y-a.y)||1;
  return {x:(b.x-a.x)/d,y:(b.y-a.y)/d};
}
function surface(u,v) {
  const a=sample(u,'back'),b=sample(u,'front');
  return {x:mix(a.x,b.x,v),y:mix(a.y,b.y,v)};
}
function stroke(ctx,points,{color='#222',width=1,alpha=1}={}) {
  if(!points.length)return;
  ctx.save();ctx.globalAlpha*=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.restore();
}
function contour(ctx,{edge='center',offset=0,start=0,end=1,color='#222',width=1,alpha=1}={}) {
  const points=[];
  for(let j=0;j<=240;j++){const p=sample(mix(start,end,j/240),edge);points.push({x:p.x,y:p.y+offset});}
  stroke(ctx,points,{color,width,alpha});
}
function ribbonPath(ctx,{offset=0,thickness=1,origin=[0,0]}={}) {
  const mids=geometry.center;
  ctx.beginPath();
  for(let j=0;j<geometry.back.length;j++) {
    const a=geometry.back[j],c=mids[j];
    const x=a.x-origin[0],y=c.y+(a.y-c.y)*thickness+offset-origin[1];
    j?ctx.lineTo(x,y):ctx.moveTo(x,y);
  }
  for(let j=geometry.front.length-1;j>=0;j--) {
    const a=geometry.front[j],c=mids[j];ctx.lineTo(a.x-origin[0],c.y+(a.y-c.y)*thickness+offset-origin[1]);
  }
  ctx.closePath();
}
function background(ctx,top,bottom) {
  const g=ctx.createLinearGradient(0,0,0,1080);g.addColorStop(0,top);g.addColorStop(1,bottom);ctx.fillStyle=g;ctx.fillRect(0,0,1920,1080);
}
function hash(i) {let a=Math.imul(i^14631,1597334677);a^=a>>>13;return ((a>>>0)%100000)/100000;}
const grain=createCanvas(960,540),grainContext=grain.getContext('2d');
const grainData=grainContext.createImageData(960,540);
for(let i=0;i<960*540;i++){const v=Math.floor(hash(i)*255);grainData.data.set([v,v,v,14],i*4);}
grainContext.putImageData(grainData,0,0);
function finishTexture(ctx,t,strength=.45) {
  ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=strength;
  const frame=Math.floor(t*12),flip=(frame%2)?-1:1;
  ctx.translate(flip<0?1920:0,0);ctx.scale(flip,1);ctx.drawImage(grain,0,0,1920,1080);ctx.restore();
  const v=ctx.createRadialGradient(960,530,440,960,530,1150);
  v.addColorStop(0,'rgba(17,10,7,0)');v.addColorStop(1,'rgba(17,10,7,.10)');
  ctx.fillStyle=v;ctx.fillRect(0,0,1920,1080);
}
function clockPosition(t) {
  const state=scanState({time:t,start:0,duration:17.15,from:0,to:1});
  return .06+.88*ease(state.progress);
}
function bead(ctx,t,{color='#a64b22',light=false,opacity=1}={}) {
  const u=clockPosition(t),p=sample(u);
  ctx.save();ctx.globalAlpha*=opacity;
  if(light){ctx.shadowColor=color;ctx.shadowBlur=28;}
  else {ctx.fillStyle='rgba(41,21,12,.18)';ctx.beginPath();ctx.ellipse(p.x+3,p.y+11,14,5,0,0,TAU);ctx.fill();}
  const g=ctx.createRadialGradient(p.x-4,p.y-5,1,p.x,p.y,12);
  g.addColorStop(0,'#fff5da');g.addColorStop(.26,color);g.addColorStop(1,light?color:'#4b2515');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,10,0,TAU);ctx.fill();
  ctx.shadowBlur=0;ctx.fillStyle='#fff7e9';ctx.beginPath();ctx.arc(p.x-3,p.y-4,2.5,0,TAU);ctx.fill();ctx.restore();
}
async function material(ctx,t,name) {
  ctx.drawImage(await plate(name),0,0,1920,1080);
  if(name==='paper'){
    ctx.save();ctx.globalAlpha=.32+.25*Math.sin(t*.48);ctx.drawImage(await plate('paper-light'),0,0,1920,1080);ctx.restore();
  }
  const bright=name!=='paper';
  if(bright){
    const p=sample(.15+.7*(.5+.5*Math.sin(t*.75)));
    ctx.save();ribbonPath(ctx);ctx.clip();ctx.globalCompositeOperation='screen';
    const light=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,260);
    light.addColorStop(0,name==='glass'?'rgba(255,173,87,.23)':'rgba(222,236,255,.18)');
    light.addColorStop(1,'rgba(255,230,205,0)');ctx.fillStyle=light;ctx.fillRect(0,0,1920,1080);ctx.restore();
  }
  contour(ctx,{end:clockPosition(t),width:bright?1.65:1.35,color:bright?'#ffe8b6':'#975b36',alpha:bright?.32:.35});
  bead(ctx,t,{color:bright?'#eec787':'#c07949',light:bright});
}
function construction(ctx,t) {
  background(ctx,'#f0ead9','#e5dfcc');
  ctx.lineWidth=.7;ctx.strokeStyle='rgba(36,70,93,.09)';
  for(let x=-40;x<2000;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1080);ctx.stroke();}
  for(let y=0;y<1080;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1920,y);ctx.stroke();}
  for(let i=0;i<22;i++) {
    const points=[];for(let j=0;j<=200;j++)points.push(surface(j/200,i/21));
    stroke(ctx,points,{color:i===0||i===21?'#193f71':'#60859d',width:i===0||i===21?2:1.05,alpha:.84});
  }
  const trace=traceUntil(geometry.center.map(p=>({x:p.u,y:p.y})),clockPosition(t));
  stroke(ctx,trace.map(p=>({x:sample(p.x).x,y:p.y})),{color:'#dc6c35',width:3.5});
  for(const u of [.13,.30,.50,.70,.87]) {
    const p=sample(u),d=tangent(u),len=135;
    stroke(ctx,[{x:p.x-d.x*len,y:p.y-d.y*len},{x:p.x+d.x*len,y:p.y+d.y*len}],{color:'#4089a9',width:1.1});
    ctx.fillStyle='#f0ead9';ctx.strokeStyle='#2d6892';ctx.lineWidth=2;
    for(const sign of [-1,0,1]){const q={x:p.x+d.x*len*sign,y:p.y+d.y*len*sign};ctx.beginPath();ctx.arc(q.x,q.y,sign===0?6:3,0,TAU);ctx.fill();ctx.stroke();}
  }
  bead(ctx,t,{color:'#d8753a'});
}
function typeWeave(ctx,t) {
  background(ctx,'#e7a987','#f4cfb2');
  ctx.save();ribbonPath(ctx,{thickness:1.12});ctx.clip();
  const phrase='MOTION SKILLS '; const columns=52,rows=13;
  for(let row=0;row<rows;row++) {
    for(let j=0;j<columns;j++){
      const u=(j+.5+(row%2)*.35)/columns,p=surface(u,(row-.7)/(rows-2)),tan=tangent(u);
      const character=phrase[(j+row*3)%phrase.length];
      const lift=Math.sin(u*18+t*2.1+row*.22)*2.4;
      ctx.save();ctx.translate(p.x,p.y+lift);ctx.rotate(Math.atan2(tan.y,tan.x));
      ctx.font=`${row%3===0?'italic ':''}${row%2===0?'600 ':'400 '}35px "DejaVu Serif"`;
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=row%4===0?'#8f362d':'#3e2c2b';
      ctx.fillText(character,0,0);ctx.restore();
    }
  }
  ctx.restore();
  contour(ctx,{edge:'back',color:'#6e3528',width:1,alpha:.45});
  bead(ctx,t,{color:'#702e28'});
}
const pointShape=(u,v,time)=>{
  const p=surface(u,v),z=.88*Math.sin(Math.PI*v)*(.7+.3*Math.sin(u*TAU));
  const correction=1-z/4.6, ripple=2.5*Math.sin(u*37+time*1.9)*Math.sin(v*Math.PI);
  return [(p.x-960)/900*correction,(630-p.y+ripple)/900*correction,z];
};
function points(ctx,t) {
  background(ctx,'#061c29','#050b13');
  const glow=ctx.createRadialGradient(1100,690,5,1100,690,710);
  glow.addColorStop(0,'rgba(29,132,134,.18)');glow.addColorStop(1,'rgba(29,132,134,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,1920,1080);
  drawPointCloud(ctx,lattice,{time:t,from:pointShape,to:pointShape,progress:0,x:960,y:630,radius:900,yaw:0,pitch:0,roll:0,mesh:.1,pointSize:1.65,accent:.9,turbulence:0,streaks:0});
  bead(ctx,t,{color:'#d5e8d9',light:true});
}
function layers(ctx,t) {
  background(ctx,'#e0e5e0','#c9d1cc');
  const colors=['#374c57','#72908f','#c19f7a','#e2d6ba','#f5eddb'];
  for(let i=12;i>=0;i--) {
    const separation=12+1.4*Math.sin(t*2.5),offset=(i-6)*separation;
    drawPlane(ctx,{x:960,y:730+offset,scale:1,tilt:.14,roll:0},c=>{
      c.shadowColor='rgba(17,32,36,.12)';c.shadowBlur=16;c.shadowOffsetY=7;
      ribbonPath(c,{thickness:.45,origin:[960,730]});c.fillStyle=colors[i%colors.length];c.fill();
      c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle='rgba(255,255,255,.46)';c.lineWidth=1;c.stroke();
      if(i===0){c.save();ribbonPath(c,{thickness:.45,origin:[960,730]});c.clip();
        c.strokeStyle='rgba(66,82,83,.27)';
        for(let j=0;j<=60;j++){const p=sample(j/60);c.beginPath();c.moveTo(p.x-960,p.y-730-22);c.lineTo(p.x-960+16,p.y-730+22);c.stroke();}c.restore();}
    });
  }
  bead(ctx,t,{color:'#b26338'});
}
function relations(ctx,t) {
  background(ctx,'#f0e5b8','#e3d7a3');
  const cam=cameraAt(t,{start:10.92,duration:1.16,from:steadyCamera,to:steadyCamera});
  const nodes=[],columns=64,rows=12;
  for(let row=0;row<rows;row++)for(let j=0;j<columns;j++){
    const u=(j+(row%2)*.42)/(columns-1),v=row/(rows-1),p=surface(clamp(u),v);
    const bend=3*Math.sin(u*19+t+row);nodes.push({...projectPoint({x:p.x,y:p.y+bend},cam,viewport),u,v,row,col:j});
  }
  for(const p of nodes){
    for(const step of [1,columns,columns+1]){
      const q=nodes[p.row*columns+p.col+step];if(!q||Math.abs(q.col-p.col)>1)continue;
      stroke(ctx,[p,q],{color:'#5b5a34',width:.85,alpha:.38});
    }
  }
  nodes.forEach((p,i)=>{ctx.fillStyle=i%29===0?'#a04b27':'#55452a';ctx.globalAlpha=.65+hash(i)*.35;ctx.beginPath();ctx.arc(p.x,p.y,i%29===0?4.4:1.9,0,TAU);ctx.fill();});ctx.globalAlpha=1;
  contour(ctx,{color:'#9a5336',width:1.2,alpha:.6});
  bead(ctx,t,{color:'#a4532e'});
}
function feedback(ctx,t) {
  background(ctx,'#d7ddd0','#9bb19f');
  const origin=sample(clockPosition(12.08));
  ctx.save();ribbonPath(ctx);ctx.fillStyle='rgba(122,146,112,.18)';ctx.fill();ctx.restore();
  for(let row=0;row<39;row++)for(let j=0;j<192;j++){
    const u=j/191,v=row/38,p=surface(u,v),d=tangent(u);
    const wave=waveAt(p,t,{origin,eventTime:12.08,speed:1500,attack:.06,decay:.55,amplitude:.8});
    const n=-22*wave,sz=2+3.5*wave;
    ctx.strokeStyle=wave>.18?`rgba(217,135,66,${.55+wave*.4})`:'rgba(33,66,49,.52)';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(p.x-d.x*sz,p.y-d.y*sz+n);ctx.lineTo(p.x+d.x*sz,p.y+d.y*sz+n);ctx.stroke();
  }
  bead(ctx,t,{color:'#d78542'});
}
function light(ctx,t) {
  background(ctx,'#080e17','#131228');
  const time=t-13.2;
  ctx.save();ctx.globalCompositeOperation='screen';
  for(let j=0;j<85;j++){
    const v=j/84,pts=[];
    for(let k=0;k<=260;k++){
      const u=k/260,p=surface(u,v);
      const wave=Math.sin(u*42-time*3.7+v*9)*9*Math.sin(v*Math.PI);
      pts.push({x:p.x,y:p.y+wave});
    }
    const hue=170+v*100,bright=58+Math.pow(1-v,6)*32;
    const color=`hsla(${hue},78%,${bright}%,${.19+.35*Math.sin(v*Math.PI)})`;
    stroke(ctx,pts,{color,width:1.3});
  }
  ctx.shadowColor='#73edc3';ctx.shadowBlur=30;
  contour(ctx,{edge:'back',color:'#b6efcf',width:3.2,alpha:.78});
  ctx.shadowBlur=0;ctx.restore();
  for(let i=0;i<270;i++){
    const u=hash(i*7),v=hash(i*7+1),p=surface(u,v),life=(hash(i*7+2)+time*.25)%1;
    ctx.fillStyle=`rgba(191,225,222,${(1-life)*.45})`;ctx.beginPath();ctx.arc(p.x,p.y-life*100,1+hash(i),0,TAU);ctx.fill();
  }
  bead(ctx,t,{color:'#b9f0db',light:true});
}
async function signature(ctx,t) {
  ctx.drawImage(await plate('paper'),0,0,1920,1080);
  ctx.save();ctx.globalAlpha=.32+.25*Math.sin(t*.48);ctx.drawImage(await plate('paper-light'),0,0,1920,1080);ctx.restore();
  contour(ctx,{end:clockPosition(t),width:1.4,color:'#9a603e',alpha:.34});
  bead(ctx,t,{color:'#bb7b4b',opacity:1-ease((t-17.2)/1)});
  drawText(ctx,'Motion Skills',960,355,t,{start:14.4,end:Infinity,enter:.18,size:83,weight:400,family:'"DejaVu Serif", serif',color:'#342b25',offset:2,blur:0});
  drawText(ctx,'Open skills. Original motion.',960,439,t,{start:15.1,end:Infinity,enter:.38,size:29,weight:400,color:'#50473e',offset:5,blur:2.5,letterSpacing:.25});
  drawText(ctx,'github.com/LIghtJUNction/motion-skills',960,508,t,{start:16.7,end:Infinity,enter:.35,size:23,weight:400,family:'"DejaVu Sans Mono", monospace',color:'#66564a',offset:3,blur:1.2});
}

/** Renderer contract: absolute seconds, deterministic state, scalable canvas. */
export async function render(ctx,time,width,height) {
  const t=clamp(time,0,DURATION-1e-6),current=shotAt(t,SHOTS);
  ctx.save();ctx.scale(width/1920,height/1080);ctx.lineJoin='round';ctx.lineCap='round';
  switch(current.shot.id){
    case 'paper': await material(ctx,t,'paper');break;
    case 'chrome': await material(ctx,t,'chrome');break;
    case 'glass': await material(ctx,t,'glass');break;
    case 'construction': construction(ctx,t);break;
    case 'type': typeWeave(ctx,t);break;
    case 'points': points(ctx,t);break;
    case 'layers': layers(ctx,t);break;
    case 'relations': relations(ctx,t);break;
    case 'feedback': feedback(ctx,t);break;
    case 'light': light(ctx,t);break;
    case 'signature': await signature(ctx,t);break;
  }
  finishTexture(ctx,t,(current.index<3||current.index===10) ? .22 : .6);
  ctx.restore();
}
