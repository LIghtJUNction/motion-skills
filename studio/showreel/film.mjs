/** Open Frame: an original 72-second film about composing editable motion methods.
 * Design space: 1600 x 900. All scenes are authored illustrations, not product UI.
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { compilePlan } from '../../skills/motion-skills/scripts/production-plan.mjs';
import { shotAt } from '../../skills/fable-promo/scripts/match-cut.mjs';
import { rotatePoint, makeLattice } from '../../skills/cinematic-point-cloud/scripts/point-cloud.mjs';
import { drawText } from '../../skills/soft-type-reveals/scripts/type-motion.mjs';
import { drawPlane, planePoint } from '../../skills/spatial-interface-motion/scripts/spatial-motion.mjs';
import { fitBounds, cameraAt, projectPoint } from '../../skills/semantic-atlas-camera/scripts/atlas-camera.mjs';
import { sharedEvidenceTime } from '../../skills/synchronized-comparison/scripts/comparison.mjs';
import { scanState, probeX } from '../../skills/causal-scan-trace/scripts/scan-trace.mjs';
import { polarityCoverage } from '../../skills/figure-ground-inversion/scripts/polarity.mjs';
import { drawMaterial, MATERIALS } from './materials.mjs';

export const sourcePlan = JSON.parse(readFileSync(new URL('./plan.json', import.meta.url)));
export const defaultPlan = compilePlan(sourcePlan);
const fontFile = fileURLToPath(new URL('../../dist/showreel/fonts/SpaceGrotesk.ttf', import.meta.url));
if (existsSync(fontFile)) GlobalFonts.registerFromPath(fontFile, 'Showreel Sans');
const FONT = existsSync(fontFile) ? '"Showreel Sans"' : '"DejaVu Sans"';
const MONO = '"DejaVu Sans Mono", monospace';
const P = { paper:'#f5f2e9', ink:'#172126', blue:'#254edb', coral:'#ef5939', lemon:'#e8ef71', pale:'#e3e9ee' };
const TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=v=>{v=clamp(v);return v*v*v*(v*(v*6-15)+10);};
const out=v=>1-Math.pow(1-clamp(v),3);
const LEFT=[[510,240],[660,240],[660,302],[572,302],[572,598],[660,598],[660,660],[510,660]];
const BEAMS=[
  {id:'left-spine',x:510,y:240,w:62,h:420,axis:[-1,0],c:P.blue},
  {id:'left-top',x:572,y:240,w:88,h:62,axis:[0,-1],c:P.coral},
  {id:'left-bottom',x:572,y:598,w:88,h:62,axis:[0,1],c:P.lemon},
  {id:'right-spine',x:1028,y:240,w:62,h:420,axis:[1,0],c:P.blue},
  {id:'right-top',x:940,y:240,w:88,h:62,axis:[0,-1],c:P.lemon},
  {id:'right-bottom',x:940,y:598,w:88,h:62,axis:[0,1],c:P.coral},
];
export const cutLandmarks = [[510,240],[1090,240],[510,660],[1090,660],[800,450]]
  .map(([x,y])=>[800+(x-800)*1.32,450+(y-450)*1.32]);

function bg(ctx,color=P.paper){ctx.fillStyle=color;ctx.fillRect(0,0,1600,900);}
function polygon(ctx,points,fill,stroke,width=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function line(ctx,points,color,width=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function circle(ctx,x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=color;ctx.fill();}
function label(ctx,text,x,y,size=30,color=P.ink,{weight=500,align='center',mono=false}={}){ctx.font=`${weight} ${size}px ${mono?MONO:FONT}`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(text,x,y);}
function title(ctx,text,x,y,size,t,{start=0,end=Infinity,color=P.ink,align='center',enter=.6,blur=3}={}){drawText(ctx,text,x,y,t,{start,end,enter,exit:.18,offset:12,blur,size,weight:600,color,align,family:FONT});}
function bracketPath(ctx){ctx.beginPath();for(let side=0;side<2;side++){LEFT.forEach(([x,y],i)=>{x=side?1600-x:x;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();}}
function bracket(ctx,color=P.blue,stroke=null,width=1){bracketPath(ctx);if(color){ctx.fillStyle=color;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function shadow(ctx,x=800,y=722,rx=400,ry=35,opacity=.16){ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,.1,0,0,1);g.addColorStop(0,`rgba(30,40,50,${opacity})`);g.addColorStop(1,'rgba(30,40,50,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}
function color(hex,amount=1){const x=parseInt(hex.slice(1),16);return `rgb(${clamp(((x>>16)&255)*amount,0,255)},${clamp(((x>>8)&255)*amount,0,255)},${clamp((x&255)*amount,0,255)})`;}
function project3(p,angles){const v=rotatePoint(p,...angles);const z=1500/(1500-v[2]);return [800+v[0]*z,450+v[1]*z,v[2]];}

// Six persistent modules share fixed interface endpoints. The entrance paths stay outside the assembly.
function frame3D(ctx,{time=0,depth=1,assembled=1,angles=[0,0,0],palette=false,wire=false}={}){
  const faces=[];
  BEAMS.forEach((beam,index)=>{
    const settled=ease(clamp((assembled-index*.04)/(1-index*.04)));
    const d=(1-settled)*200;
    const x=beam.x+beam.axis[0]*d,y=beam.y+beam.axis[1]*d,z=-84*depth;
    const vertices=[[x,y,0],[x+beam.w,y,0],[x+beam.w,y+beam.h,0],[x,y+beam.h,0],[x,y,z],[x+beam.w,y,z],[x+beam.w,y+beam.h,z],[x,y+beam.h,z]].map(([a,b,c])=>project3([a-800,b-450,c],angles));
    const rgb=palette?beam.c:P.blue;
    const defs=[[[4,5,6,7],[0,0,-1]],[[0,4,7,3],[-1,0,0]],[[1,2,6,5],[1,0,0]],[[0,1,5,4],[0,-1,0]],[[3,7,6,2],[0,1,0]],[[0,3,2,1],[0,0,1]]];
    defs.forEach(([ids,normal])=>{const n=rotatePoint(normal,...angles);const light=.57+.34*Math.max(0,n[0]*-.35+n[1]*-.55+n[2]*.76);faces.push({points:ids.map(i=>vertices[i].slice(0,2)),z:ids.reduce((s,i)=>s+vertices[i][2],0)/4,fill:color(rgb,light),front:normal[2]===1});});
  });
  faces.sort((a,b)=>a.z-b.z);
  for(const f of faces)polygon(ctx,f.points,wire?'rgba(37,78,219,.025)':f.fill,wire?'rgba(37,78,219,.65)':f.front?'rgba(255,255,255,.24)':'rgba(22,40,90,.17)',wire?1.5:.8);
}

function assembly(ctx,t,shot,plan){
  bg(ctx);const opening=shot.id==='open';
  const contactId=opening?'open-contact':shot.id==='interfaces'?'interfaces-close':'assembly-fit';
  const contact=plan.events.find(e=>e.id===contactId).at-shot.start;
  let amount=clamp(t/contact);
  const angle=(1-ease(amount))*.28;
  ctx.save();ctx.translate(800,450);ctx.scale(opening?1.18:1.32,opening?1.18:1.32);ctx.translate(-800,-450);
  shadow(ctx,800,720,340,30,.13);
  frame3D(ctx,{assembled:amount,depth:.8,angles:[angle,-angle*.35,0],palette:opening||shot.id==='all-fit',wire:shot.id==='interfaces'&&t<.7});
  ctx.restore();
  if(opening){title(ctx,'Make room.',800,128,108,t,{start:0,end:4.2});label(ctx,'AN OPEN FRAME FOR EVERY IDEA',800,804,22,'#747971',{weight:400});}
  if(shot.id==='interfaces'){
    ctx.save();ctx.globalAlpha=.7*(1-ease((t-1.3)/.7));
    ctx.translate(800,450);ctx.scale(1.32,1.32);ctx.translate(-800,-450);
    for(const [x,y] of [[572,302],[572,598],[1028,302],[1028,598]]){circle(ctx,x,y,5,P.coral);line(ctx,[[x,y],[x<800?360:1240,y]],'#a4aca9',1.2);}
    label(ctx,'ATTACHED EDGES',800,760,23,'#6d776f');ctx.restore();
  }
}

function invocation(ctx,t){
  bg(ctx,P.lemon);
  const e=ease(t/.85);
  ctx.save();ctx.translate(800,450);ctx.scale(mix(.9,1.8,e),.64);ctx.translate(-800,-450);bracket(ctx,P.ink);ctx.restore();
  title(ctx,'$motion-skills',800,410,98,t,{start:.1,enter:.85,blur:0});
  title(ctx,'A longer film. In the Fable style.',800,650,43,t,{start:.35,enter:.7,blur:0});
  label(ctx,'CALL THE DIRECTOR. DESCRIBE THE FILM.',800,775,22,'#626a38',{weight:400});
}

// An authored height field on the frame. The field is dimensionless; it is not a fluid simulation.
const fieldCanvas=createCanvas(1000,563),fieldContext=fieldCanvas.getContext('2d');
const fieldImage=fieldContext.createImageData(1000,563);
function sdfRect(x,y,cx,cy,hx,hy){const qx=Math.abs(x-cx)-hx,qy=Math.abs(y-cy)-hy;return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0);}
function sdfFrame(x,y){let d=1e6;for(const b of BEAMS)d=Math.min(d,sdfRect(x,y,b.x+b.w/2,b.y+b.h/2,b.w/2-6,b.h/2-6)-6);return d;}
const fieldSamples=[];
for(let y=125;y<430;y++)for(let x=295;x<705;x++){
  const X=x*1.6,Y=y*1.6,d=sdfFrame(X,Y);
  if(d<2){const h=q=>q>=0?0:Math.sqrt(Math.max(0,1-Math.pow(1-clamp(-q/31),2)))*30;
    fieldSamples.push({index:(y*1000+x)*4,x:X,y:Y,d,nx:h(sdfFrame(X+1,Y))-h(sdfFrame(X-1,Y)),ny:h(sdfFrame(X,Y+1))-h(sdfFrame(X,Y-1))});}
}
function sculpture(ctx,t){
  bg(ctx,'#dfe7e8');
  const data=fieldImage.data;data.fill(0);
  for(const s of fieldSamples){
    const swell=Math.sin(s.y*.013-t*.6)*.12;
    let nx=-s.nx*.6+swell,ny=-s.ny*.6,nz=1;const n=Math.hypot(nx,ny,nz);nx/=n;ny/=n;nz/=n;
    const diffuse=Math.max(0,nx*-.44+ny*-.51+nz*.75);
    const spec=Math.pow(Math.max(0,nx*-.3+ny*-.34+nz*.89),26);
    const band=.5+.5*Math.sin(s.y*.022+nx*4+t*.25);
    const brightness=.38+.59*diffuse;
    const i=s.index;data[i]=clamp(225*brightness+spec*54+band*12,0,255);data[i+1]=clamp(232*brightness+spec*43,0,255);data[i+2]=clamp(92*brightness+spec*78+band*16,0,255);data[i+3]=Math.round(clamp(1-s.d/1.8)*255);
  }
  fieldContext.putImageData(fieldImage,0,0);
  const move=ease(t/.9),size=mix(1.32,1.12,move),x=mix(800,1150,move);
  ctx.save();ctx.translate(x,450);ctx.scale(size,size);ctx.translate(-800,-450);
  shadow(ctx,800,719,385,26,.15);ctx.drawImage(fieldCanvas,0,0,1600,900);ctx.restore();
  title(ctx,'One frame.',130,325,80,t,{start:.6,enter:.5,blur:0,align:'left'});
  title(ctx,'Every',130,437,80,t,{start:.7,enter:.5,blur:0,align:'left'});
  title(ctx,'possibility.',130,535,80,t,{start:.8,enter:.5,blur:0,align:'left'});
}

function spatial(ctx,t,composition=false,closure=.6){
  bg(ctx,composition?P.paper:'#e8edf6');
  const tilt=composition?.84:.84*ease(t/.7), spread=composition?66*(1-ease(t/closure)):62*Math.sin(Math.PI*clamp(t/2.4));
  const matrices=[];
  for(let k=2;k>=0;k--){
    const matrix=drawPlane(ctx,{x:800,y:465+(k-1)*spread,tilt,roll:-.12*ease(t/.7),scale:1.04},c=>{
      c.translate(-800,-450);c.globalAlpha=k===0?1:.58;
      bracket(c,k===0?P.blue:k===1?P.coral:P.lemon,'rgba(25,40,72,.15)');
      if(k===0){for(let i=0;i<9;i++)line(c,[[532,275+i*42],[550,275+i*42]],'rgba(255,255,255,.45)',2);}
    });matrices.push(matrix);
  }
  if(!composition)for(let k=0;k<3;k++){const p=planePoint(matrices[k],290,-170);line(ctx,[[p[0],p[1]],[1270,p[1]]],'#abb4c4',1);label(ctx,['TIMING','MATERIAL','FORM'][k],1290,p[1],19,'#5c6680',{align:'left'});}
}

function inversion(ctx,t){
  const c=[P.ink,P.lemon];bg(ctx,c[0]);
  const x=mix(220,1180,ease(t/1.2));
  const region=[[x-360,0],[1600,0],[1600,900],[x+360,900]];
  polygon(ctx,region,c[1]);bracket(ctx,c[polarityCoverage(1,0)]);
  ctx.save();polygon(ctx,region);ctx.clip();bracket(ctx,c[polarityCoverage(1,1)]);ctx.restore();
}

const lattice=makeLattice(52,84);
const beamArea=BEAMS.reduce((sum,b)=>sum+b.w*b.h,0);
const pointSamples=lattice.map((s,i)=>{let q=i/lattice.length*beamArea;let b=BEAMS.at(-1);for(const candidate of BEAMS){q-=candidate.w*candidate.h;if(q<0){b=candidate;break;}}const u=(i*.61803398875)%1,v=(i*.7548776662)%1;return {id:s.id,seed:s.seed,p:[b.x+u*b.w-800,b.y+v*b.h-450,Math.sin(s.seed*TAU)*18]};});
function points(ctx,t){
  bg(ctx,'#172126');
  const travel=(1-ease(t/1.2));
  const ps=pointSamples.map(s=>{const p=rotatePoint([s.p[0]+Math.sin(s.seed*37)*travel*65,s.p[1]+Math.cos(s.seed*21)*travel*45,s.p[2]],travel*.22,travel*-.11,0);return {...s,p};}).sort((a,b)=>a.p[2]-b.p[2]||a.id-b.id);
  for(const s of ps){const [x,y,z]=s.p;const a=.48+.52*(z+18)/36;circle(ctx,800+x,450+y,1.65+1.1*s.seed,s.id%7===0?`rgba(232,239,113,${a})`:`rgba(219,230,239,${a})`);}
}

function masks(ctx,t){
  bg(ctx,P.coral);bracket(ctx,P.paper);
  ctx.save();ctx.beginPath();ctx.rect(572,302,456,296);ctx.clip();
  const open=ease(t/1.2);
  ctx.beginPath();ctx.rect(572,302,456,296*open);ctx.clip();
  ctx.fillStyle=P.ink;ctx.fillRect(572,302,456,296);
  for(let n=7;n>=0;n--){ctx.save();ctx.translate(800,450);const sc=.22+n*.095;ctx.rotate(Math.sin(t*.9+n*.2)*.07);ctx.scale(sc,sc);ctx.translate(-800,-450);bracket(ctx,[P.blue,P.lemon,P.paper,P.coral][n%4]);ctx.restore();}
  ctx.restore();
  const edge=302+296*open;line(ctx,[[572,edge],[1028,edge]],P.ink,4);
}

const nodes=[
  {id:'fable-promo',role:'EDIT',x:390,y:425,color:P.blue},
  {id:'soft-type-reveals',role:'READ',x:1210,y:425,color:P.blue},
  {id:'paper-fold-engineering',role:'STRUCTURE',x:390,y:565,color:P.coral},
  {id:'clay-stop-motion',role:'POSE',x:1210,y:565,color:P.coral},
  {id:'fiber-macro-worlds',role:'SURFACE',x:390,y:705,color:'#788b3c'},
  {id:'pixel-world-cinema',role:'GRID',x:1210,y:705,color:'#788b3c'},
];
function routing(ctx,t,shot,plan){
  bg(ctx);title(ctx,'One call. The right methods.',800,125,64,t,{enter:.6,blur:0});
  const view={x:90,y:210,width:1420,height:560};
  const target=fitBounds({x:90,y:220,width:1420,height:560},view,{padding:0,maxScale:1,focusId:'selected-methods'});
  const camera=cameraAt(t,{start:0,duration:.8,from:{x:800,y:430,scale:1.12,focusId:'director'},to:target});
  const p=(x,y)=>projectPoint({x,y},camera,view);
  const master=p(800,285);
  ctx.save();ctx.globalAlpha=ease(t/.65);
  label(ctx,'[ motion-skills ]',master.x,master.y,48,P.ink,{mono:true,weight:500});
  const selection=plan.events.find(e=>e.id==='route-selected').at-shot.start;
  for(const n of nodes){
    const end=p(n.x,n.y);const branch=p(800,n.y-32);
    const active=ease((t-(selection-.65))/.65);
    line(ctx,[[master.x,master.y+36],[branch.x,branch.y]],'#c9cec3',1.2);
    line(ctx,[[branch.x,branch.y],[end.x,end.y-44]],'#d5d7cd',1.2);
    ctx.save();ctx.globalAlpha=active;line(ctx,[[branch.x,branch.y],[end.x,end.y-44]],n.color,1.8);ctx.restore();
    circle(ctx,end.x,end.y-43,4,n.color);
    label(ctx,n.role,end.x,end.y-14,22,'#7a817a');
    label(ctx,n.id,end.x,end.y+19,32,P.ink,{mono:true,weight:400});
  }
  ctx.restore();label(ctx,'ACTUAL SKILL IDS · ILLUSTRATED ROUTING',800,836,20,'#7a817a',{weight:400});
}

function composition(ctx,t,shot,plan){
  const cue=plan.events.find(e=>e.id==='compose-shared').at;
  spatial(ctx,t,true,cue-shot.start);title(ctx,'One shared timeline.',800,125,65,t,{enter:.35,blur:0});
  const state=scanState({time:shot.start+t,start:shot.start,duration:shot.end-shot.start,from:shot.start,to:shot.end});
  const map={position:state.position,anchor:800,scale:160};
  ctx.save();ctx.beginPath();ctx.rect(250,690,1100,145);ctx.clip();
  for(let row=0;row<3;row++){
    const y=706+row*44;line(ctx,[[250,y+19],[1350,y+19]],'#d7dbd4',1);
    const clips=row===2?plan.sound_cues.map(c=>({start:c.at,end:c.at+c.duration})):plan.shots;
    for(const clip of clips){const x=probeX(clip.start,map),w=(clip.end-clip.start)*map.scale;if(x+w<250||x>1350)continue;ctx.fillStyle=[P.blue,P.coral,'#93a047'][row];ctx.fillRect(x+2,y,Math.max(3,w-4),20);}
    if(row<2)circle(ctx,probeX(cue,map),y+10,7,P.ink);
  }ctx.restore();
  line(ctx,[[800,685],[800,838]],P.ink,2.4);
  for(let row=0;row<3;row++)label(ctx,['FORM','MATERIAL','SOUND'][row],215,716+row*44,16,'#69746f',{align:'right'});
}

function comparison(ctx,t,shot,plan){
  bg(ctx);title(ctx,'Change a parameter. Keep the composition.',800,125,56,t,{enter:.5,blur:0});
  const domain=sharedEvidenceTime(shot.start+t,{clipStart:shot.start,evidenceStart:0,rate:1});
  const changed=plan.events.find(e=>e.id==='depth-change').at-shot.start;
  const values=sourcePlan.creative.comparison.values;
  const depth=[values[0],mix(values[0],values[1],ease((t-changed)/.45))];
  line(ctx,[[800,240],[800,680]],'#d4d9d2',1);
  for(let i=0;i<2;i++){
    ctx.save();ctx.translate(i?1190:410,460);ctx.scale(.88,.88);ctx.translate(-800,-450);
    shadow(ctx,800,735,350,25,.12);frame3D(ctx,{depth:depth[i],angles:[.38+Math.sin(domain*.9)*.13,-.12,0],assembled:1});ctx.restore();
    label(ctx,`depth = ${depth[i].toFixed(2)}`,i?1190:410,723,33,P.ink,{mono:true,weight:400});
  }
  label(ctx,'ILLUSTRATED SCENE PARAMETERS · SAME CLOCK',800,817,20,'#798179',{weight:400});
}

function resolution(ctx,t){bg(ctx,P.paper);const s=1-ease(t/1.2)*.76;ctx.save();ctx.translate(800,mix(450,181,ease(t/1.2)));ctx.scale(s,s);ctx.translate(-800,-450);bracket(ctx,P.blue);ctx.restore();}
function ending(ctx,t){
  bg(ctx,P.paper);ctx.save();ctx.translate(800,181);ctx.scale(.24,.24);ctx.translate(-800,-450);bracket(ctx,P.blue);ctx.restore();
  title(ctx,'Motion Skills',800,361,154,t,{enter:.6,blur:0});
  title(ctx,'$motion-skills',800,548,52,t,{enter:.6,blur:0});
  title(ctx,'Describe your film. Let the skills compose.',800,665,37,t,{enter:.6,blur:0});
  label(ctx,'github.com/LIghtJUNction/motion-skills',800,818,22,'#788079',{weight:400});
}

export function render(ctx,seconds,width,height,plan=defaultPlan){
  const time=clamp(seconds,0,plan.video.duration-1/plan.video.fps);
  const current=shotAt(time,plan.shots);if(!current)throw new Error(`No shot at ${time}`);
  const {shot,localTime:t}=current;
  ctx.save();ctx.scale(width/1600,height/900);
  ctx.lineJoin='round';ctx.lineCap='round';
  if(MATERIALS.includes(shot.style)){
    // Very short editorial reprises enter at a resolved pose; no false re-construction.
    const duration=shot.end-shot.start;
    const eventId={paper:'paper-fold',clay:'clay-contact',fiber:'fiber-join',ink:'ink-settle'}[shot.style];
    const event=plan.events.find(e=>e.id===eventId);
    const reaches={paper:1.85,clay:1.4,fiber:1.95,ink:1.7};
    const rate=event&&event.at>shot.start&&event.at<shot.end?reaches[shot.style]/(event.at-shot.start):1;
    const reprise=shot.id.includes('return')||shot.id.includes('reprise');
    const firstShort={pixel:.3+1.6*t,schematic:.5+1.05*t,paint:.8+t};
    const local=duration<2?(reprise?2.2+t:(firstShort[shot.style]??2.2+t)):t*rate;
    let scale=1.32,cx=800;
    if(shot.id==='fiber-return'){
      const macro=t<.65?ease(t/.65):1-ease((t-(duration-.6))/.3);
      scale+=1.45*macro;cx+=(800-541)*scale*macro;
    }
    ctx.save();ctx.translate(cx,450);ctx.scale(scale,scale);ctx.translate(-800,-450);
    drawMaterial(ctx,shot.style,local,{settle:reprise?true:undefined,variant:shot.id.includes('return')?1:0});ctx.restore();
  }else if(shot.style==='assembly')assembly(ctx,t,shot,plan);
  else if(shot.style==='invocation')invocation(ctx,t);
  else if(shot.style==='sculpture')sculpture(ctx,t);
  else if(['spatial','inversion','points','masks'].includes(shot.style)){
    ctx.save();ctx.translate(800,450);ctx.scale(1.32,1.32);ctx.translate(-800,-450);
    if(shot.style==='spatial')spatial(ctx,t);
    if(shot.style==='inversion')inversion(ctx,t);
    if(shot.style==='points')points(ctx,t);
    if(shot.style==='masks')masks(ctx,t);
    ctx.restore();
  }
  else if(shot.style==='routing')routing(ctx,t,shot,plan);
  else if(shot.style==='composition')composition(ctx,t,shot,plan);
  else if(shot.style==='comparison')comparison(ctx,t,shot,plan);
  else if(shot.style==='resolution')resolution(ctx,t);
  else if(shot.style==='end')ending(ctx,t);
  else throw new Error(`Unimplemented scene: ${shot.style}`);
  ctx.restore();
}

// The README preview is a separate, deliberately edited trailer; it is never labelled as the full film.
export const heroDuration=12;
export function renderHero(ctx,seconds,width,height){
  const samples=[{start:0,end:2.4,at:12.4},{start:2.4,end:4.8,at:15.8},{start:4.8,end:7.2,at:21},{start:7.2,end:9.6,at:26.4},{start:9.6,end:12,at:66.8}];
  const s=samples.find(s=>seconds>=s.start&&seconds<s.end)??samples.at(-1);
  render(ctx,s.at+clamp(seconds-s.start,0,s.end-s.start),width,height,defaultPlan);
  ctx.save();ctx.scale(width/1600,height/900);
  ctx.fillStyle='rgba(245,242,233,.96)';ctx.fillRect(0,0,1600,78);ctx.fillRect(0,846,1600,54);
  label(ctx,'MOTION SKILLS',58,40,26,P.ink,{align:'left'});
  label(ctx,'OPEN FRAME / 01',1542,40,21,'#6e776d',{align:'right',weight:400});
  label(ctx,'WATCH THE 72-SECOND FILM  ↗',800,873,24,P.ink,{weight:500});ctx.restore();
}
