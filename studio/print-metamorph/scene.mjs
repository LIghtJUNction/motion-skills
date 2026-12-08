import { createRequire } from 'node:module';
import { readFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let lib;
try { lib = require('@napi-rs/canvas'); }
catch { lib = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas')); }
const { createCanvas, loadImage } = lib;
const here = dirname(fileURLToPath(import.meta.url));
const catalogue = JSON.parse(await readFile(join(here, 'catalog.json'), 'utf8'));
const high = catalogue.entries.filter(x => x.family === 'high-level');
const architectures = ['asm-x86-64','asm-x86-32','asm-aarch64','asm-armv7','asm-riscv','asm-mips-spim'].map(id=>catalogue.entries.find(x=>x.id===id));
const wat = catalogue.entries.find(x=>x.id==='wasm-wat');
const W=1080, H=1440;
const C={ink:'#111217',paper:'#f2eee5',lime:'#dfff45',coral:'#ff8173',violet:'#bba7f5',blue:'#243eea',orange:'#ff5b25'};
const SANS='DejaVu Sans', MONO='DejaVu Sans Mono';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,u)=>a+(b-a)*u;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const out=x=>1-Math.pow(1-clamp(x),4);
const TAU=Math.PI*2;
const fract=x=>x-Math.floor(x);
const rand=x=>fract(Math.sin(x*127.1+311.7)*43758.5453123);

function txt(g,s,x,y,size=80,color=C.ink,opt={}) {
  g.save(); g.font=`${opt.weight??700} ${size}px "${opt.mono?MONO:SANS}"`;
  const m=g.measureText(s); let sx=opt.max?Math.min(1,opt.max/m.width):1;
  g.translate(x,y); g.rotate(opt.rotate??0);g.scale(sx,1);
  g.textAlign=opt.align??'center'; g.textBaseline='alphabetic';
  const by=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
  g.fillStyle=color;g.strokeStyle=color;g.lineWidth=opt.stroke??1;
  if(opt.outline)g.strokeText(s,0,by);else g.fillText(s,0,by);
  g.restore();
}
function word(g,x=540,y=720,width=940,color=C.ink,opt={}){
  const size=opt.size??420;
  g.save();g.font=`700 ${size}px "${SANS}"`; const mw=g.measureText('print').width;g.restore();
  g.save();g.translate(x,y);g.rotate(opt.rotate??0);g.scale(width/mw,opt.sy??width/mw);
  txt(g,'print',0,0,size,color,opt);g.restore();
}
// Keep actual glyph advances and a shared baseline when assembling the word.
// Independent visual centres destroy the i spacing and the p descender.
function glyphLayout(g,width=940,y=720){
 g.save();g.font=`700 420px "${SANS}"`;const full=g.measureText('print');
 const scale=width/full.width,base=y+(full.actualBoundingBoxAscent-full.actualBoundingBoxDescent)*scale/2;
 const result=[];
 for(let i=0;i<5;i++){
  const advance=g.measureText('print'.slice(0,i)).width;
  result.push({x:540-width/2+advance*scale,y:base,size:420*scale});
 }
 g.restore();return result;
}
function glyph(g,s,x,baseline,size,color){g.save();g.font=`700 ${size}px "${SANS}"`;g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle=color;g.fillText(s,x,baseline);g.restore()}
function bg(g,color){g.fillStyle=color;g.fillRect(0,0,W,H)}
function path(g,points,color,width=2,close=false){g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);if(close)g.closePath();g.strokeStyle=color;g.lineWidth=width;g.stroke()}
function fillpoly(g,pts,color){g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath();g.fillStyle=color;g.fill()}
function circle(g,x,y,r,color,stroke=0){g.beginPath();g.arc(x,y,r,0,TAU);if(stroke){g.strokeStyle=color;g.lineWidth=stroke;g.stroke()}else{g.fillStyle=color;g.fill()}}
function stamp(g,s,x,y,color=C.ink,opt={}){txt(g,s.toUpperCase(),x,y,27,color,{mono:true,weight:500,...opt})}
function code(g,s,x,y,width=940,color=C.ink,size=70,opt={}){txt(g,s,x,y,size,color,{mono:true,max:width,weight:500,...opt})}
function lines(g,ls,x,y,size=52,color=C.ink,leading=1.45,opt={}){ls.forEach((s,i)=>code(g,s,x,y+i*size*leading,opt.width??940,color,size,{align:opt.align??'left'}))}

function canvas(w=W,h=H){const c=createCanvas(w,h);return [c,c.getContext('2d')]}
const [master,mg]=canvas();word(mg,540,720,940,C.paper);
const [inkmask,ig]=canvas();word(ig,540,650,990,C.paper);
const maskData=ig.getImageData(0,0,W,H).data;
const [paperTexture,pg]=canvas(540,720);
for(let i=0;i<18000;i++){const a=.016+rand(i+12)*.035;pg.fillStyle=`rgba(60,45,28,${a})`;pg.fillRect(rand(i+42)*540,rand(i+99)*720,1,1)}
const [sheet,sg]=canvas(1200,780);
bg(sg,C.paper);word(sg,600,390,1050,C.ink);code(sg,'print("print")',600,645,1040,C.ink,110);sg.fillStyle=C.ink;sg.fillRect(0,755,1200,4);
const math={};
for(const [id,color] of [['circle',C.paper],['euler',C.paper],['bezier',C.ink]]){
 let svg=await readFile(join(here,'assets',id+'.svg'),'utf8');
 svg=svg.replaceAll('#f7fbff',color).replace(/width="([\d.]+)pt"/,(_,x)=>`width="${+x*2}px"`).replace(/height="([\d.]+)pt"/,(_,x)=>`height="${+x*2}px"`);
 math[id]=await loadImage(Buffer.from(svg));
}
function formula(g,id,x,y,w){const im=math[id],h=w*im.height/im.width;g.drawImage(im,x-w/2,y-h/2,w,h)}
function paper(g,t){bg(g,C.paper);g.save();g.globalAlpha=.68;const dy=(t*9)%720;g.drawImage(paperTexture,0,-dy,1080,1440);g.drawImage(paperTexture,0,1440-dy,1080,1440);g.restore()}

// 0–2.6: type has pressure and elastic mass, no title card.
function pressure(g,u){
 bg(g,C.ink);
 const open=out((u-.07)/.72), scale=lerp(.018,1,open)*(1+.09*Math.sin(clamp((u-.8)/1.8)*Math.PI));
 g.save();g.translate(540,720);g.scale(1,scale);g.translate(-540,-720);
 const num=18,h=H/num;
 for(let i=0;i<num;i++){
   const dx=(i%2?1:-1)*120*(1-out((u-.03*i)/.65));
   g.drawImage(master,0,i*h,W,h,dx,i*h,W,h+1);
 }
 g.restore();
 if(u<.85){const yy=720-180*open;g.fillStyle=C.lime;g.fillRect(0,yy,W,3)}
 if(u>1.2){const q=smooth((u-1.2)/.3)*(1-smooth((u-2.25)/.25));g.save();g.globalAlpha=q;code(g,'print("print")',540,1130,800,C.paper,62);g.restore()}
}

// Paper stock is the full scene; code is printed on its moving surface.
function ink(g,u){
 paper(g,u);
 const k=Math.min(3,Math.floor(u/1.9*4)),q=fract(u/1.9*4);
 const e=high[k],z=1+Math.max(0,u-1.52)*3.08;
 g.save();g.translate(540,690);g.scale(z,z);g.translate(-540,-690);
 word(g,540,670,940,C.ink);
 const sweep=-300+out(q/.28)*1700;
 g.save();g.beginPath();g.rect(sweep,180,34,960);g.clip();word(g,544,671,940,C.coral);g.restore();
 g.restore();
 const py=1020+14*Math.sin(u*2.7);
 g.fillStyle=C.paper;g.fillRect(0,py-85,W,310);
 code(g,e.hero,540,py,960,C.ink,84);
 stamp(g,e.label,86,py+105,C.ink,{align:'left'});
 g.fillStyle=C.ink;g.fillRect(82,py+142,915,2);
 const fold=1295-20*Math.sin(u*2.3);fillpoly(g,[[0,fold],[W,fold+35],[W,H],[0,H]],'#e5dfd1');
 g.save();g.globalAlpha=.12;word(g,540,140,940,C.ink);g.restore();
}

const nativeCache=process.env.PRINT_3D_CACHE??join(here,'cache');
const nativeImages=new Map();
async function native(g,style,u){
 const f=Math.max(0,Math.min(47,Math.floor(u*24))),key=`${style}/${f}`;
 let im=nativeImages.get(key);
 if(!im){
  const path=join(nativeCache,style,`frame_${String(f).padStart(4,'0')}.png`);
  try{await access(path);im=await loadImage(path);nativeImages.set(key,im)}
  catch(e){
   if(process.env.PRINT_ALLOW_PROOF_PLACEHOLDER!=='1')throw new Error(`Missing native 3D cache ${path}. Run build_typography.py before final render.`);
   bg(g,style==='chrome'?C.paper:C.ink);word(g,540,720,1040,style==='chrome'?'#888d94':C.orange);stamp(g,'3D PROOF PENDING',540,1150,style==='chrome'?C.ink:C.paper);return;
  }
 }
 g.drawImage(im,0,0,W,H);
}

function lime(g,u){
 bg(g,C.lime);
 const k=Math.min(5,Math.floor(u*4)),e=high[4+k],q=fract(u*4);
 const rows=18,step=H/rows,arrival=smooth(u/.15);
 g.save();g.translate(540,600);g.rotate((-.10+Math.sin(u*3)*.04)*arrival);g.translate(-540,-600);
 for(let j=0;j<rows;j++){
  const phase=j*.32-u*5,dx=Math.sin(phase)*55*(1-.3*smooth(u/1.5))*arrival;
  g.save();g.beginPath();g.rect(0,j*step,W,step+1);g.clip();
  word(g,540+dx,lerp(720,630,arrival),lerp(940,1090,arrival),C.ink);g.restore();
 }
 g.restore();
 const band=1080+25*Math.sin(u*6);
 g.save();g.translate(540,band);g.rotate(.035*Math.sin(u*4));
 g.fillStyle=C.ink;g.fillRect(-620,-105,1240,210);code(g,e.hero,0,0,990,C.lime,88);g.restore();
 stamp(g,e.label,540,1285,C.ink);
 for(let i=0;i<3;i++){g.fillStyle=C.ink;g.fillRect(50,80+i*16,160+Math.sin(u*4+i)*70,4)}
 const dot=out(q/.2);circle(g,970,100,14+dot*12,C.ink);
}

function euler(g,u){
 bg(g,C.ink);
 const a=Math.PI*smooth(u/1.35),cx=540,cy=590,r=343;
 circle(g,cx,cy,r,C.paper,2);
 g.beginPath();g.arc(cx,cy,r,0,-a,true);g.strokeStyle=C.lime;g.lineWidth=32;g.stroke();
 const px=cx+r*Math.cos(a),py=cy-r*Math.sin(a);
 path(g,[[cx,cy],[px,py]],C.paper,5);
 g.save();g.setLineDash([8,10]);path(g,[[px,py],[px,cy],[cx,cy]],C.violet,3);g.restore();
 path(g,[[cx-r-70,cy],[cx+r+70,cy]],'#4b4c52',2);
 path(g,[[cx,cy-r-75],[cx,cy+r+55]],'#4b4c52',2);
 circle(g,px,py,22,C.lime);circle(g,cx,cy,6,C.paper);
 txt(g,'i',550,590,310,C.paper,{weight:700});
 stamp(g,'1',cx+r+42,cy+46,C.paper);stamp(g,'−1',cx-r-52,cy+46,C.paper);
 if(u<1.4)formula(g,'circle',540,1135,950);else formula(g,'euler',540,1135,720);
 const n=clamp(u/1.35);g.fillStyle=C.lime;g.fillRect(78,1297,924*n,4);
}

function coral(g,u){
 bg(g,C.coral);
 const k=Math.min(7,Math.floor(u*5)),e=high[10+k],q=fract(u*5);
 const shift=-180+u*125;
 g.save();g.translate(540,330);g.rotate(-.16);g.translate(-540,-330);
 word(g,540+shift,330,1510,C.ink);word(g,-970+shift,330,1510,C.ink);g.restore();
 fillpoly(g,[[0,930],[W,770],[W,H],[0,H]],C.ink);
 g.save();g.translate(540,1120);g.rotate(-.16);word(g,35,0,1180,C.coral);g.restore();
 const yy=706+(k%2?18:-18);
 g.save();g.translate(540,yy);g.rotate(-.045);
 g.fillStyle=C.paper;g.fillRect(-650,-132,1300,264);
 code(g,e.hero,0,4,972,C.ink,91);
 stamp(g,e.label,-450,-88,C.ink,{align:'left'});
 g.fillStyle=C.ink;g.fillRect(-470,95,940,2);
 g.restore();
}

// Affine triangles are used to texture actual projected paper facets.
function triangle(g,im,src,dst){
 const [a,b,c]=src,[p,q,r]=dst;
 const det=a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]);
 if(Math.abs(det)<.001)return;
 const calc=v=>[(v[0]*(b[1]-c[1])+v[1]*(c[1]-a[1])+v[2]*(a[1]-b[1]))/det,(v[0]*(c[0]-b[0])+v[1]*(a[0]-c[0])+v[2]*(b[0]-a[0]))/det,(v[0]*(b[0]*c[1]-c[0]*b[1])+v[1]*(c[0]*a[1]-a[0]*c[1])+v[2]*(a[0]*b[1]-b[0]*a[1]))/det];
 const xx=calc([p[0],q[0],r[0]]),yy=calc([p[1],q[1],r[1]]);
 g.save();g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineTo(...r);g.closePath();g.clip();g.transform(xx[0],yy[0],xx[1],yy[1],xx[2],yy[2]);g.drawImage(im,0,0);g.restore();
}
function fold(g,u){
 bg(g,C.blue);
 const angle=.03+1.25*Math.sin(Math.PI*clamp(u/1.48)),open=1-angle/1.3,n=10,panel=120;
 const xs=[];for(let i=0;i<=n;i++)xs.push([((i-n/2)*panel*Math.cos(angle)),(i%2?1:-1)*Math.sin(angle)*85]);
 const pr=(i,y)=>{const [x,z]=xs[i];const s=940/1050*950/(950+z);return [540+x*s,720+(y-390)*s+Math.sin(u*2)*25]};
 for(let i=0;i<n;i++){
  const a=pr(i,0),b=pr(i+1,0),c=pr(i+1,780),d=pr(i,780),x=i*panel;
  triangle(g,sheet,[[x,0],[x+panel,0],[x+panel,780]],[a,b,c]);
  triangle(g,sheet,[[x,0],[x+panel,780],[x,780]],[a,c,d]);
  g.save();g.globalAlpha=(i%2?.05:.23)*(1-open);fillpoly(g,[a,b,c,d],C.ink);g.restore();
  path(g,[a,d],i%2?'#aaa7bc':'#ffffff',1.5);
 }
}

function raster(g,u){
 bg(g,C.ink);
 const k=Math.min(9,Math.floor(u*5)),e=high[18+k];
 const seam=90+out(u/2)*820;
 g.fillStyle=C.violet;g.fillRect(seam,0,1080-seam,H);
 const cell=18,phase=u*5;
 for(let y=350;y<970;y+=cell){
  for(let x=30;x<1050;x+=cell){
   const a=maskData[(Math.floor(y)*W+Math.floor(x))*4+3];if(a<150)continue;
   const dx=Math.sin(y*.012-phase)*12;
   const col=x>seam?C.ink:C.paper;
   if(k%3===0){g.fillStyle=col;g.fillRect(x+dx,y,cell-3,cell-3)}
   else if(k%3===1){circle(g,x+dx+6,y+6,6,col)}
   else{const dense=e.hero.replace(/\s/g,'');const ch=dense[(Math.floor(x/cell)+Math.floor(y/cell))%dense.length];g.save();g.globalAlpha=.18;g.fillStyle=col;g.fillRect(x+dx,y,cell-3,cell-3);g.restore();txt(g,ch,x+dx+7,y+7,18,col,{mono:true,weight:900})}
  }
 }
 g.save();g.beginPath();g.rect(0,1040,seam,250);g.clip();code(g,e.hero,540,1150,960,C.paper,74);g.restore();
 g.save();g.beginPath();g.rect(seam,1040,1080-seam,250);g.clip();code(g,e.hero,540,1150,960,C.ink,74);g.restore();
 stamp(g,e.label,80,1270,seam<70?C.ink:C.paper,{align:'left'});
 const sy=350+fract(u*.87)*620;g.fillStyle=C.lime;g.fillRect(0,sy,W,4);
}

function pointB(p,t){const s=1-t;return [s*s*s*p[0][0]+3*s*s*t*p[1][0]+3*s*t*t*p[2][0]+t*t*t*p[3][0],s*s*s*p[0][1]+3*s*s*t*p[1][1]+3*s*t*t*p[2][1]+t*t*t*p[3][1]]}
function tangentB(p,t){const s=1-t;return [3*s*s*(p[1][0]-p[0][0])+6*s*t*(p[2][0]-p[1][0])+3*t*t*(p[3][0]-p[2][0]),3*s*s*(p[1][1]-p[0][1])+6*s*t*(p[2][1]-p[1][1])+3*t*t*(p[3][1]-p[2][1])]}
function bezier(g,u){
 paper(g,u);
 const p=[[80,1040],[60,-160+70*Math.sin(u*1.5)],[1020,1450-150*smooth(u/2)],[1030,260]],points=[];
 for(let i=0;i<=160;i++)points.push(pointB(p,i/160));
 path(g,points,C.violet,104);path(g,points,C.ink,3);
 g.save();g.globalAlpha=.25*(1-smooth((u-1.2)/.6));path(g,p,C.ink,2);for(let i=0;i<4;i++)circle(g,...p[i],7,C.ink);g.restore();
 const travel=lerp(.18,.45,smooth(u/2));
 for(let i=0;i<5;i++){const t=travel+i*.104,pos=pointB(p,t),tan=tangentB(p,t);txt(g,'print'[i],pos[0],pos[1],155,C.ink,{rotate:Math.atan2(tan[1],tan[0])})}
 const v=pointB(p,smooth(u/1.6));circle(g,...v,17,C.orange);
 g.fillStyle=C.paper;g.fillRect(0,1178,W,262);formula(g,'bezier',540,1282,988);
}

function assembly(g,index,u){
 const e=architectures[index],q=out(u/.22),ls=e.supporting.slice(0,-1);
 switch(index){
  case 0:{
   paper(g,u);g.fillStyle=C.ink;g.fillRect(0,0,W,700+40*q);
   txt(g,'syscall',540-70*(1-q),590,270,C.paper,{max:1050});
   lines(g,ls,88,880,54,C.ink,1.4);
   stamp(g,'x86-64 / Linux',85,1260,C.ink,{align:'left'});
   break;
  }
  case 1:{
   bg(g,C.coral);g.fillStyle=C.ink;g.fillRect(0,1030,1080,410);
   lines(g,ls,75,180,51,C.ink,1.4);
   txt(g,'int',100,675,190,C.ink,{align:'left'});
   txt(g,'0x80',540+38*(1-q),1000,360,C.ink,{max:1090});
   g.save();g.beginPath();g.rect(0,1030,W,410);g.clip();txt(g,'0x80',540+38*(1-q),1000,360,C.paper,{max:1090});g.restore();
   stamp(g,'x86-32 / Linux',85,1260,C.paper,{align:'left'});break;
  }
  case 2:{
   bg(g,C.orange);txt(g,'svc',355,410,360,C.ink,{max:720});txt(g,'#0',360,960,420,C.paper,{max:720});
   g.fillStyle=C.ink;g.fillRect(755-25*q,0,360,H);
   g.save();g.translate(904,720);g.rotate(Math.PI/2);code(g,ls.join('       '),0,0,1260,C.paper,43);g.restore();
   stamp(g,'AArch64 / Linux',65,1300,C.ink,{align:'left'});break;
  }
  case 3:{
   bg(g,C.ink);fillpoly(g,[[390,0],[1080,0],[1080,H],[180,H]],C.lime);
   g.save();g.translate(157,700);g.rotate(-Math.PI/2);txt(g,'svc #0',0,0,250,C.paper,{max:1250});g.restore();
   ls.forEach((s,i)=>code(g,s,650,330+i*210,650,C.ink,73));
   stamp(g,'ARMv7 / Linux',610,1270,C.ink);break;
  }
  case 4:{
   paper(g,u);lines(g,ls.slice(0,2),74,220,65,C.ink,1.4);
   const rows=10,h=60;
   for(let i=0;i<rows;i++){g.save();g.beginPath();g.rect(0,410+i*h,W,h-4);g.clip();txt(g,'ecall',540+(1-q)*(i%2?120:-120),700,340,C.blue,{max:1060});g.restore()}
   lines(g,ls.slice(2),74,1115,65,C.ink,1.4);stamp(g,'RISC-V / Linux',980,1310,C.ink,{align:'right'});break;
  }
  case 5:{
   bg(g,C.ink);const p=out(u/.4);
   code(g,ls[0],280,380+140*p,500,C.violet,70);
   code(g,ls[1],800,1060-140*p,500,C.violet,70);
   path(g,[[280,580],[280,720],[800,720],[800,860]],C.violet,3);
   txt(g,'syscall',540,720,270,C.paper,{max:1030});
   stamp(g,'MIPS / SPIM',540,1240,C.violet);break;
  }
 }
}

function wasm(g,u){
 if(u<1.18){
  paper(g,u);txt(g,'(',30,715,960,C.violet,{weight:500});txt(g,')',1050,715,960,C.violet,{weight:500});
  stamp(g,'WASM  /  WAT',95,275,C.ink,{align:'left'});
  const ls=wat.code.trimEnd().split('\n');
  ls.forEach((s,i)=>code(g,s,88,440+i*66,914,i===1||i===2?C.blue:C.ink,44,{align:'left'}));
 }else if(u<2.63){
  bg(g,C.violet);const q=clamp((u-1.18)/1.45);
  code(g,'env.print(ptr, len)',540,270,930,C.ink,72);
  txt(g,'0',280,550,300,C.ink);txt(g,'6',800,550,300,C.ink);
  code(g,'i32.const 0',280,765,450,C.ink,44);code(g,'i32.const 6',800,765,450,C.ink,44);
  const bytes=['70','72','69','6e','74','0a'];
  for(let i=0;i<6;i++){
   const x=90+i*154,yy=1010+30*Math.sin(q*5-i*.7)*(1-q);
   g.fillStyle=(i<=Math.floor(q*6))?C.ink:'#aa94e5';g.fillRect(x-59,yy-73,118,146);
   code(g,bytes[i],x,yy,105,C.paper,52);stamp(g,String(i),x,yy+111,C.ink);
  }
 }else{
  bg(g,C.ink);const q=out((u-2.63)/.86);
  code(g,'call $print',540,450-50*q,960,C.violet,128);
  const chars=['p','r','i','n','t'],target=glyphLayout(g,940,850);
  for(let i=0;i<5;i++){
   const x=lerp(65+i*154,target[i].x,q),y=lerp(1035,target[i].y,q);
   glyph(g,chars[i],x,y,lerp(64,target[i].size,q),C.paper);
  }
  if(u<3.35)code(g,'0a',860,1010,150,C.violet,52);
  else code(g,'↵',990,870,100,C.violet,80);
  stamp(g,'env.print  →  stdout',540,1220,C.paper);
 }
}

const reprise=[
 {d:.68,world:'ink',at:.65},
 {d:.54,world:'chrome',at:1.2},
 {d:.46,world:'lime',at:.42},
 {d:.40,world:'lacquer',at:1.5},
 {d:.34,world:'raster',at:1.1},
 {d:.30,world:'fold',at:1.18},
 {d:.28,world:'coral',at:.82},
 {d:.80,world:'pressure',at:1.9}
];
async function reprises(g,u){
 let base=0;
 for(const s of reprise){if(u<base+s.d){const t=s.at+(u-base)*.5;switch(s.world){case'ink':ink(g,t);break;case'chrome':await native(g,'chrome',Math.min(1.98,t));break;case'lime':lime(g,t);break;case'lacquer':await native(g,'lacquer',Math.min(1.98,t));break;case'raster':raster(g,t);break;case'fold':fold(g,t);break;case'coral':coral(g,t);break;default:pressure(g,t)}return}base+=s.d;}
 pressure(g,2.3);
}

function output(g,u){
 paper(g,Math.min(u,2.2));const q=smooth(u/1.65);
 const xs=[140,310,480,650,820],targets=glyphLayout(g,940,720);
 for(let i=0;i<5;i++){
  const delay=i*.045,k=smooth((u-delay)/1.42);
  const y=lerp(1005+(i%2?90:-90),targets[i].y,k);
  glyph(g,'print'[i],lerp(xs[i],targets[i].x,k),y,lerp(130,targets[i].size,k),C.ink);
 }
 if(u<1.25){
  g.save();g.globalAlpha=1-smooth(u/1.25);code(g,'70 72 69 6e 74 0a',540,1150,920,C.ink,63);g.restore();
 }
}

export const duration=36;
export const shots=[
 ['pressure',0,2.6],['ink',2.6,4.5],['chrome',4.5,6.5],['lime',6.5,8],['euler',8,9.8],['coral',9.8,11.4],['lacquer',11.4,13.4],['fold',13.4,15],['raster',15,17],['bezier',17,19],['x86-64',19,19.9],['x86-32',19.9,20.8],['aarch64',20.8,21.7],['armv7',21.7,22.6],['riscv',22.6,23.5],['mips-spim',23.5,24.4],['wat',24.4,28.4],['reprises',28.4,32.2],['output',32.2,36]
];
export async function render(ctx,seconds,width,height){
 const t=clamp(seconds,0,36-1/600);ctx.save();ctx.scale(width/W,height/H);
 if(t<2.6)pressure(ctx,t);
 else if(t<4.5)ink(ctx,t-2.6);
 else if(t<6.5)await native(ctx,'chrome',t-4.5);
 else if(t<8)lime(ctx,t-6.5);
 else if(t<9.8)euler(ctx,t-8);
 else if(t<11.4)coral(ctx,t-9.8);
 else if(t<13.4)await native(ctx,'lacquer',t-11.4);
 else if(t<15)fold(ctx,t-13.4);
 else if(t<17)raster(ctx,t-15);
 else if(t<19)bezier(ctx,t-17);
 else if(t<24.4){const i=Math.min(5,Math.floor((t-19+1e-8)/.9));assembly(ctx,i,t-19-i*.9)}
 else if(t<28.4)wasm(ctx,t-24.4);
 else if(t<32.2)await reprises(ctx,t-28.4);
 else output(ctx,t-32.2);
 ctx.restore();
}
