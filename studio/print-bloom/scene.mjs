import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canopyGeometry, phaseState } from '../../skills/parametric-curve-anatomy/scripts/folded-swarm.mjs';

const require = createRequire(import.meta.url);
let canvasLib;
try { canvasLib = require('@napi-rs/canvas'); }
catch { canvasLib = require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas')); }
const { createCanvas, loadImage } = canvasLib;
const here = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(await readFile(join(here, 'catalog.json'), 'utf8'));
const high = catalog.entries.filter(e => e.family === 'high-level');
const assembly = ['asm-x86-64','asm-aarch64','asm-riscv','asm-armv7','asm-x86-32','asm-mips-spim']
  .map(id => catalog.entries.find(e => e.id === id));
const wat = catalog.entries.find(e => e.id === 'wasm-wat');
const math = Object.fromEntries(await Promise.all(
  ['circle','euler','series','bezier'].map(async n => {
    let svg = await readFile(join(here, 'assets', `${n}.svg`), 'utf8');
    svg = svg.replace(/width="([\d.]+)pt"/, (_, x) => `width="${Number(x)*2}px"`)
      .replace(/height="([\d.]+)pt"/, (_, x) => `height="${Number(x)*2}px"`);
    return [n, await loadImage(Buffer.from(svg))];
  })
));
const W = 1080, H = 1440;
const WHITE = '#f7fbff', MONO = 'DejaVu Sans Mono', SANS = 'DejaVu Sans', SERIF = 'Latin Modern Roman';
const clamp = (x, a=0, b=1) => Math.max(a, Math.min(b,x));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
const ease = x => 1-Math.pow(1-clamp(x),3);
const fract = x => x-Math.floor(x);
const rnd = x => fract(Math.sin(x*127.1+311.7)*43758.5453123);
const TAU = Math.PI*2;

function text(ctx, value, x,y,size=60, opt={}) {
  ctx.save();
  ctx.globalAlpha *= opt.alpha ?? 1;
  ctx.font = `${opt.italic?'italic ':''}${opt.weight??500} ${size}px "${opt.family??MONO}"`;
  ctx.textAlign = opt.align??'center'; ctx.textBaseline = opt.baseline??'middle';
  ctx.fillStyle=opt.color??WHITE;
  if(opt.maxWidth){const width=ctx.measureText(value).width;if(width>opt.maxWidth){ctx.translate(x,y);ctx.scale(opt.maxWidth/width,1);x=0;y=0;}}
  if(opt.stroke){ctx.strokeStyle=opt.color??WHITE;ctx.lineWidth=opt.stroke;ctx.strokeText(value,x,y);}
  else ctx.fillText(value,x,y);
  ctx.restore();
}

function line(ctx, points, color=WHITE, width=1.2, alpha=1) {
  if(!points.length)return;
  ctx.save();ctx.globalAlpha*=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.stroke();ctx.restore();
}

function formula(ctx, id, x,y,width,alpha=1) {
  const im=math[id];const height=width*im.height/im.width;
  ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(im,x-width/2,y-height/2,width,height);ctx.restore();
}

function background(ctx,t) {
  const gradient=ctx.createLinearGradient(0,0,230*Math.sin(t*.23),H);
  gradient.addColorStop(0,'#1234de');gradient.addColorStop(.5,'#2045ed');gradient.addColorStop(1,'#5479ff');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
  const gl=ctx.createRadialGradient(720+120*Math.sin(t*.3),880,40,540,740,1250);
  gl.addColorStop(0,'rgba(112,155,255,.13)');gl.addColorStop(1,'rgba(2,16,130,.21)');
  ctx.fillStyle=gl;ctx.fillRect(0,0,W,H);
}

function project(p,x,y,r,rx,ry,rz) {
  let [a,b,c]=p;
  [b,c]=[b*Math.cos(rx)-c*Math.sin(rx),b*Math.sin(rx)+c*Math.cos(rx)];
  [a,c]=[a*Math.cos(ry)+c*Math.sin(ry),-a*Math.sin(ry)+c*Math.cos(ry)];
  const scale=1/(1+c*.24);
  return [x+r*scale*(a*Math.cos(rz)-b*Math.sin(rz)),y+r*scale*(a*Math.sin(rz)+b*Math.cos(rz))];
}

function fan(ctx,x,y,r,open,t,seed=0,alpha=1,tether=true) {
  const geo=canopyGeometry(clamp(open),{radius:1,ribs:10,sweep:Math.PI*1.08,depth:.33});
  const rx=.30+.25*Math.sin(t*.65+seed),ry=.34*Math.sin(t*.42+seed*2),rz=-.64+.15*Math.sin(t*.38+seed);
  const pr=p=>project(p,x,y,r,rx,ry,rz);
  const hub=pr(geo.hub);
  ctx.save();ctx.globalAlpha*=alpha;
  if(tether){
    const sw=70*Math.sin(t*.42+seed*.2);
    ctx.strokeStyle='rgba(236,247,255,.40)';ctx.lineWidth=.95;
    ctx.beginPath();ctx.moveTo(hub[0],hub[1]);ctx.bezierCurveTo(hub[0]+70,hub[1]-100,hub[0]+170+sw,hub[1]-400,hub[0]+740+sw,hub[1]-1600);ctx.stroke();
  }
  const rim=geo.points.map(pr);
  if(open<.06){
    line(ctx,[hub,pr([0,1.05,0])],WHITE,mix(5,2,open/.06),1);
  }
  ctx.beginPath();ctx.moveTo(...hub);for(const p of rim)ctx.lineTo(...p);ctx.closePath();
  const gr=ctx.createLinearGradient(x-r,y-r,x+r,y+r);
  gr.addColorStop(0,'#ffffff');gr.addColorStop(.5,'#eef8ff');gr.addColorStop(1,'#b9d0ff');
  ctx.fillStyle=gr;ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=1.7;ctx.stroke();
  for(let i=0;i<geo.ribs.length;i++) line(ctx,geo.ribs[i].map(pr),'#4265dc',.9,.34);
  ctx.restore();
}

function swarm(ctx,t,amount=16,alpha=.65,spread=1) {
  for(let i=0;i<amount;i++) {
    const depth=.35+rnd(i+51)*.8;
    const phase=rnd(i+8)*TAU;
    const x=mix(70,1030,rnd(i+1))+Math.sin(t*.32+phase)*190*spread;
    const y=mix(-60,1480,rnd(i+22))+Math.cos(t*.38+phase)*145*spread;
    const o=phaseState(t,{delay:i*.27,openAt:.2,openFor:1.1,holdFor:1.6,closeFor:1.2,cycle:5.3}).open;
    fan(ctx,x,y,56+80*depth,o,t,i*.6,alpha*depth);
  }
}

function brackets(ctx,x,y,r,open,alpha=1) {
  ctx.save();ctx.globalAlpha*=alpha;ctx.strokeStyle=WHITE;ctx.lineWidth=7;
  const wide=mix(12,r,open);
  for(const dir of [-1,1]) {
    ctx.beginPath();ctx.moveTo(x+dir*wide*.55,y-r*.58);
    ctx.bezierCurveTo(x+dir*wide*1.12,y-r*.30,x+dir*wide*1.12,y+r*.30,x+dir*wide*.55,y+r*.58);ctx.stroke();
  }
  ctx.restore();
}

function word(ctx,t,x=540,y=700,size=270,alpha=1,mode='bold') {
  ctx.save();ctx.globalAlpha*=alpha;
  if(mode==='fold'){
    const p=ease(t);
    const chars='print';
    for(let i=0;i<chars.length;i++){
      const q=ease((p-i*.055)/.78),tx=x+(i-2)*size*.5;
      ctx.save();ctx.translate(mix(x,tx,q),y+Math.sin(i*.7)*40*(1-q));ctx.rotate((1-q)*(i-2)*.6);ctx.scale(mix(.08,1,q),mix(1.4,1,q));
      text(ctx,chars[i],0,0,size,{family:SANS,weight:800,alpha:clamp(q*3)});ctx.restore();
    }
  }else text(ctx,'print',x,y,size,{family:mode==='serif'?SERIF:SANS,weight:mode==='serif'?500:800,italic:mode==='serif'});
  ctx.restore();
}

function codeLine(ctx,value,x,y,size,maxWidth=920,alpha=1) {
  text(ctx,value,x,y,size,{family:MONO,weight:600,maxWidth,alpha});
}

const codeTextures=new Map();
function foldedCode(ctx,value,x,y,size,maxWidth,u,alpha=1) {
  const key=value;
  if(!codeTextures.has(key)){
    const c=createCanvas(2100,320),cc=c.getContext('2d');
    cc.font=`600 150px "${MONO}"`;cc.fillStyle=WHITE;cc.textAlign='center';cc.textBaseline='middle';
    const actual=cc.measureText(value).width;
    const fit=Math.min(1,1960/actual);cc.translate(1050,160);cc.scale(fit,fit);cc.fillText(value,0,0);
    codeTextures.set(key,{c,actual:actual*fit});
  }
  const {c,actual}=codeTextures.get(key);
  const scale=Math.min(size/150,maxWidth/actual),dw=c.width*scale,dh=c.height*scale;
  const unfold=ease(u/.18),close=smooth((u-.88)/.12),fold=Math.max(1-unfold,close);
  const n=48,sw=c.width/n;
  ctx.save();ctx.globalAlpha*=alpha;
  for(let i=0;i<n;i++){
    const f=(i+.5)/n-.5;
    const px=x+f*dw*(1-.78*fold),py=y+fold*160*(f*f*4-.3);
    ctx.save();ctx.translate(px,py);ctx.rotate(f*fold*1.15);
    ctx.drawImage(c,i*sw,0,sw,c.height,-sw*scale/2,-dh/2,sw*scale+1,dh);ctx.restore();
  }
  ctx.restore();
}

const languageDurations=[.74,.6,.52,.48,.44,.40,.36,.34,.32,.30,.28,.27,.26,.25,.24,.23,.22,.22,.22,.22,.22,.22,.22,.22,.22,.22,.22,.22];
const durationScale=9/languageDurations.reduce((a,b)=>a+b,0);
const languageTimes=[4];for(const d of languageDurations)languageTimes.push(languageTimes.at(-1)+d*durationScale);

function languageAt(t) {
  let index=languageTimes.findIndex((v,i)=>i<28&&t>=v&&t<languageTimes[i+1]);
  index=clamp(index<0?27:index,0,27);return {entry:high[index],index,local:(t-languageTimes[index])/(languageTimes[index+1]-languageTimes[index])};
}

function intro(ctx,t) {
  const open=ease((t-.7)/2.25);
  swarm(ctx,t+1.8,7,.30*smooth(t/2),.6);
  const fade=smooth((t-.1)/.7);
  ctx.save();ctx.globalAlpha=fade;
  const p=ease((t-.2)/1.1);
  ctx.strokeStyle=WHITE;ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(540,700);ctx.bezierCurveTo(620,530,620,290,900,-200);ctx.stroke();
  fan(ctx,540,740,330,open,t,1,.92,false);
  ctx.restore();
  const peel=smooth((t-1.7)/1.1);
  ctx.save();ctx.globalAlpha=peel;
  ctx.fillStyle='#254aeb';ctx.beginPath();ctx.ellipse(540,740,460*peel,190,0,0,TAU);ctx.fill();
  word(ctx,(t-1.75)/1.35,540,728,264,1,'fold');
  ctx.restore();
  if(t>2.5)brackets(ctx,540,734,480,ease((t-2.5)/.9),smooth((t-2.5)/.5)*.8);
  if(t>3.5){const p=smooth((t-3.5)/.5);codeLine(ctx,'("print")',540,962,68,800,p);}
}

function polyglot(ctx,t) {
  const {entry,index,local}=languageAt(t);
  if(!entry)throw new Error('High-level catalog is missing');
  const enter=ease(local/.18),exit=smooth((local-.86)/.14);
  const q=Math.max(.78,enter*(1-exit));
  swarm(ctx,t,12,.19,.7);
  const off=90*(1-enter)-70*exit;
  const layout=index%4;
  if(layout===0){
    word(ctx,0,540,550+off,290,.16);
    for(let n=3;n>0;n--)codeLine(ctx,entry.hero,540,720+off+n*44,76,950,.065*n*(1-enter+exit));
    foldedCode(ctx,entry.hero,540,720+off,86,950,local,q);
    text(ctx,entry.label,540,910+off,31,{family:SANS,weight:600,alpha:q*.82});
    brackets(ctx,540,723,515,ease(local/.3),.35*q);
  } else if(layout===1){
    ctx.save();ctx.translate(540,700+off);ctx.rotate(-.065*(1-smooth(local/.65)));
    text(ctx,entry.label,-405,-170,31,{family:SANS,align:'left',alpha:q*.75});
    foldedCode(ctx,entry.hero,0,0,92,940,local,q);
    const length=900*smooth(local/.35);line(ctx,[[-450,100],[-450+length,100]],WHITE,2,.45*q);
    ctx.restore();
    fan(ctx,835,1080,210,ease(local/.35),t,2,.64*q);
  } else if(layout===2){
    for(let j=0;j<4;j++){
      const a=j===1?1:.12;
      foldedCode(ctx,entry.hero,540+Math.sin(t+j)*15,540+j*128+off,78,940,local,q*a);
    }
    text(ctx,entry.label,540,1115,30,{family:SANS,alpha:q*.82});
    fan(ctx,170,240,150,ease(local/.4),t,4,.6*q);
  } else {
    const rx=520+45*Math.sin(t);
    fan(ctx,rx,1020,330,ease(local/.4),t,6,.65*q);
    word(ctx,0,540,550+off,294,.18,'serif');
    foldedCode(ctx,entry.hero,540,740+off,88,960,local,q);
    text(ctx,entry.label,540,895+off,30,{family:SANS,alpha:q*.82});
  }
}

function mathCircle(ctx,t) {
  const u=(t-13)/2;
  const theta=Math.PI*clamp(u/.76);
  swarm(ctx,t,8,.16,.7);
  const cx=540,cy=800,r=315;
  line(ctx,[[140,cy],[940,cy]],WHITE,1.2,.25);
  line(ctx,[[cx,400],[cx,1200]],WHITE,1.2,.25);
  const path=[];for(let i=0;i<=140;i++){const a=i/140*TAU;path.push([cx+r*Math.cos(a),cy-r*Math.sin(a)]);}line(ctx,path,WHITE,2,.42);
  const trace=[];for(let i=0;i<=100;i++){const a=i/100*theta;trace.push([cx+r*Math.cos(a),cy-r*Math.sin(a)]);}line(ctx,trace,WHITE,7,.95);
  const p=[cx+r*Math.cos(theta),cy-r*Math.sin(theta)];
  line(ctx,[[cx,cy],p],WHITE,2.3,.8);
  ctx.fillStyle=WHITE;ctx.beginPath();ctx.arc(...p,10,0,TAU);ctx.fill();
  text(ctx,'1',890,850,27,{alpha:.7});text(ctx,'−1',175,850,27,{alpha:.7});text(ctx,'i',580,450,30,{alpha:.7});
  formula(ctx,u<.76?'circle':'euler',540,265,u<.76?940:650,1);
  word(ctx,0,540,800,122,.17,'serif');
}

function mathSeries(ctx,t) {
  const u=(t-15)/2;
  const x=.9;
  formula(ctx,'series',540,270,750,1);
  const steps=8;
  let fac=1;
  for(let k=0;k<steps;k++){
    if(k>0)fac*=k;
    const term=Math.pow(x,k)/fac;
    const a=-Math.PI*.84+k*.23;
    const opened=ease((u-k*.045)/.4);
    const len=210+term*260;
    const ex=540+Math.cos(a)*len,ey=1040+Math.sin(a)*len;
    line(ctx,[[540,1040],[mix(540,ex,opened),mix(1040,ey,opened)]],WHITE,2,1-k*.075);
    fan(ctx,mix(540,ex,opened),mix(1040,ey,opened),110,opened,t,k*.4,.85-k*.075,false);
    text(ctx,String(k),mix(540,ex,opened),mix(1040,ey,opened)+155,24,{alpha:opened*.7});
  }
  codeLine(ctx,'exp(x)',540,1215,92,700,.9);
}

const bezier=(p,t)=>{const s=1-t;return [s*s*s*p[0][0]+3*s*s*t*p[1][0]+3*s*t*t*p[2][0]+t*t*t*p[3][0],s*s*s*p[0][1]+3*s*s*t*p[1][1]+3*s*t*t*p[2][1]+t*t*t*p[3][1]];};
function mathBezier(ctx,t) {
  const u=(t-17)/2;
  formula(ctx,'bezier',540,280,960);
  const p=[[120,1040],[280,480+130*Math.sin(u*2)],[820,1140-160*Math.sin(u*2)],[970,560]];
  line(ctx,p,WHITE,1.4,.23);
  for(let i=0;i<4;i++){ctx.fillStyle=WHITE;ctx.beginPath();ctx.arc(...p[i],5,0,TAU);ctx.fill();}
  const path=[];for(let i=0;i<=140;i++)path.push(bezier(p,i/140));line(ctx,path,WHITE,4.5,.88);
  'print'.split('').forEach((ch,i)=>{
    const a=clamp(i*.18+.1+.055*Math.sin(u*2));const pos=bezier(p,a),next=bezier(p,a+.005);
    ctx.save();ctx.translate(...pos);ctx.rotate(Math.atan2(next[1]-pos[1],next[0]-pos[0]));
    text(ctx,ch,0,-37,132,{family:SANS,weight:800});ctx.restore();
  });
  fan(ctx,...bezier(p,clamp(u)),140,ease(u/.45),t,2,.7);
  text(ctx,'t ∈ [0, 1]',540,1240,36,{alpha:.8});
}

const assemblyTimes=[19,20.8,22.45,24.05,25.65,27.25,29];
function architecture(ctx,t) {
  let i=assemblyTimes.findIndex((v,j)=>j<6&&t>=v&&t<assemblyTimes[j+1]);i=clamp(i,0,5);
  const e=assembly[i],u=(t-assemblyTimes[i])/(assemblyTimes[i+1]-assemblyTimes[i]);
  const en=ease(u/.14),ex=smooth((u-.93)/.07),alpha=en*(1-ex);
  swarm(ctx,t,5,.12,.5);
  const style=i%3;
  const labelX=style===1?540:95;
  text(ctx,e.label,labelX,style===2?1130:205,style===1?66:56,{family:SANS,weight:700,align:style===1?'center':'left',alpha});
  text(ctx,i===5?'SPIM SIMULATOR':'LINUX',labelX,style===2?1205:286,30,{family:SANS,align:style===1?'center':'left',alpha:alpha*.75});
  const lines=e.supporting;
  const x=style===1?115:95;
  const top=style===0?420:style===1?720:260;
  const lineGap=style===1?61:66;
  ctx.save();
  if(style===1){ctx.translate(540,850);ctx.rotate(-.10*(1-smooth(u/.8)));ctx.translate(-540,-850);}
  for(let n=0;n<lines.length;n++){
    const a=alpha*ease((u-n*.022)/.10);
    const travel=fract(u*1.7-n*.13);
    text(ctx,lines[n],x+90*(1-a),top+n*lineGap,43,{align:'left',maxWidth:890,alpha:a});
    if(style===2)line(ctx,[[x,top+n*lineGap+32],[900,top+n*lineGap+32]],WHITE,1,a*.12);
    ctx.fillStyle=WHITE;ctx.globalAlpha=alpha*.4*Math.sin(travel*Math.PI);
    ctx.beginPath();ctx.arc(mix(780,910,travel),mix(top+n*lineGap,1080,travel),3,0,TAU);ctx.fill();ctx.globalAlpha=1;
  }
  ctx.restore();
  const heroY=style===0?1030:style===1?470:890;
  ctx.save();ctx.translate(540,heroY);ctx.rotate((style===1?-.08:.045)*(1-smooth(u/.6)));
  for(let j=4;j>0;j--)text(ctx,e.hero,0,j*18,135,{weight:700,alpha:.04*j*alpha*(1-en+ex)});
  text(ctx,e.hero,0,0,style===1?158:135,{weight:700,maxWidth:950,alpha});ctx.restore();
  const out=smooth((u-.47)/.22);
  const outputY=style===0?1250:style===1?1230:1270;
  const bytes='70 72 69 6e 74 0a';
  text(ctx,bytes,540,outputY,39,{alpha:alpha*(1-out)*.65});
  word(ctx,0,540,outputY,style===2?112:124,alpha*out,'serif');
  fan(ctx,style===1?900:820,style===1?585:415,style===1?170:115,ease(u/.3),t,i,.45*alpha,false);
}

function watScene(ctx,t) {
  const u=(t-29)/6;
  swarm(ctx,t,5,.10,.4);
  const o=ease(u/.22),focus=smooth((u-.60)/.16);
  brackets(ctx,540,735,520+focus*450,o,.28*(1-focus));
  text(ctx,'WASM / WAT',98,focus>0?190:337,30,{family:SANS,align:'left',alpha:o*.8});
  ctx.save();ctx.globalAlpha=1-focus;
  text(ctx,'(module',95,225,88,{align:'left',weight:700,alpha:o});
  const ls=wat.code.trim().split('\n');
  for(let i=1;i<ls.length;i++){
    const q=ease((u-i*.018)/.12);
    text(ctx,ls[i],95+38*(1-q),465+(i-1)*62,32,{align:'left',alpha:q,maxWidth:885});
  }
  ctx.restore();
  if(focus>0){
    text(ctx,'(import "env" "print"',540,400,47,{alpha:focus,maxWidth:940});
    text(ctx,'(func $print (param i32 i32)))',540,470,36,{alpha:focus*.8,maxWidth:940});
    text(ctx,'call $print',540,740,132,{weight:700,alpha:focus,maxWidth:950});
    line(ctx,[[540,540],[540,640]],WHITE,2,focus*.55);
    text(ctx,'0',440,905,55,{alpha:focus});text(ctx,'6',640,905,55,{alpha:focus});
    line(ctx,[[440,870],[510,815]],WHITE,2,focus*.55);line(ctx,[[640,870],[570,815]],WHITE,2,focus*.55);
  }
  const p=ease((u-.35)/.25);
  const bytes=['70','72','69','6e','74','0a'];
  for(let i=0;i<6;i++){
    const yy=1110+35*Math.sin(i*.75+u*3)*(1-p),xx=170+i*148;
    text(ctx,bytes[i],xx,yy,46,{alpha:p});
    line(ctx,[[xx,yy+40],[mix(xx,540,p),1230]],WHITE,1,.35*p);
  }
  text(ctx,'env.print',540,1260,72,{weight:600,alpha:p*(1-focus)});
  word(ctx,0,540,1285,126,focus,'serif');
}

const mask=createCanvas(1000,390),mc=mask.getContext('2d');
mc.font='800 310px "DejaVu Sans"';mc.fillStyle='#fff';mc.textAlign='center';mc.textBaseline='middle';mc.fillText('print',500,190);
const pixels=mc.getImageData(0,0,1000,390).data,targets=[];
for(let y=30;y<370;y+=10)for(let x=40;x<960;x+=10)if(pixels[(y*1000+x)*4+3]>160)targets.push([x-500,y-190]);

function converge(ctx,t) {
  const u=(t-35)/4;
  const gather=smooth((u-.22)/.57);
  for(let i=0;i<20;i++){
    const a=i/20*TAU+t*.15;
    const r=530-320*gather;
    const x=540+Math.cos(a)*r,y=740+Math.sin(a)*r*.8;
    const e=high[i%high.length];
    ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);
    codeLine(ctx,e.hero,0,0,25,390,(1-gather)*.65);ctx.restore();
  }
  for(let i=0;i<targets.length;i++){
    const [tx,ty]=targets[i],a=rnd(i+91)*TAU+t*.35;
    const rr=320+rnd(i+731)*650;
    const x=mix(540+Math.cos(a)*rr,540+tx,gather),y=mix(750+Math.sin(a)*rr,750+ty,gather);
    const sz=mix(2.5+rnd(i+32)*3,5,gather);
    ctx.globalAlpha=.5+.5*gather;ctx.fillStyle=WHITE;ctx.fillRect(x-sz/2,y-sz/2,sz,sz);
  }
  ctx.globalAlpha=1;
  const crisp=smooth((u-.78)/.16);
  word(ctx,0,540,745,310,crisp);
  if(u>.46){
    codeLine(ctx,'70 72 69 6e 74 0a',540,1100,45,850,smooth((u-.58)/.17));
  }
}

function resolveScene(ctx,t) {
  const u=(t-39)/3;
  const leave=smooth(u/.75);
  for(let i=0;i<7;i++){
    const x=130+i*150+leave*360,y=1100+Math.sin(i*.9)*150-leave*1500;
    fan(ctx,x,y,80+(i%3)*25,1-smooth(u/.5),t,i,.65*(1-leave));
  }
  const size=mix(310,260,smooth(u/.65));
  word(ctx,0,540,745,size,1);
  const open=1-smooth((u-.28)/.45);
  brackets(ctx,540,750,480,open,open*.45);
  if(u<.55)codeLine(ctx,'70 72 69 6e 74 0a',540,1100,45,850,1-smooth(u/.55));
  if(u>.7){const a=smooth((u-.7)/.15);line(ctx,[[887,650],[887,820]],WHITE,5,a*.8);}
}

export const duration=42;
export const timeline={languageTimes,assemblyTimes};
export async function render(ctx,t,width,height) {
  ctx.save();ctx.scale(width/W,height/H);
  background(ctx,t);
  if(t<4)intro(ctx,t);
  else if(t<13)polyglot(ctx,t);
  else if(t<15)mathCircle(ctx,t);
  else if(t<17)mathSeries(ctx,t);
  else if(t<19)mathBezier(ctx,t);
  else if(t<29)architecture(ctx,t);
  else if(t<35)watScene(ctx,t);
  else if(t<39)converge(ctx,t);
  else resolveScene(ctx,t);
  ctx.restore();
}
