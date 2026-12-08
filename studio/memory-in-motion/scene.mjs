import {createCanvas,GlobalFonts} from '@napi-rs/canvas';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {drawSlab} from './visuals/solid.mjs';
import {drawGpu,drawFramebuffer} from './visuals/gpu.mjs';

const asset=n=>fileURLToPath(new URL('./assets/'+n,import.meta.url));
GlobalFonts.registerFromPath(asset('SpaceGrotesk-Bold.ttf'),'Space');
GlobalFonts.registerFromPath(asset('NotoSansSC-subset.otf'),'Chinese');
export const rawPlan=JSON.parse(readFileSync(new URL('./plan.json',import.meta.url),'utf8'));
const P={paper:'#edece4',ink:'#161917',blue:'#2949d7',electric:'#244cef',lime:'#d7ef4d',orange:'#f36543',lavender:'#b5aac8',light:'#fcfbf4',gray:'#9b9f9c'};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>1-Math.pow(1-clamp(x),3);
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const TAU=Math.PI*2;
const cache=new Map();

function bg(c,color){c.fillStyle=color;c.fillRect(0,0,1920,1080);}
function page(c,x,y,w,h,fill,angle=0,stroke=null){
 c.save();c.translate(x,y);c.rotate(angle);c.beginPath();
 c.moveTo(-w/2,-h/2);c.lineTo(w*.31,-h/2);c.lineTo(w/2,-h*.26);c.lineTo(w/2,h/2);c.lineTo(-w/2,h/2);c.closePath();
 if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke();}c.restore();
}
function pageClip(c,x,y,w,h){c.beginPath();c.moveTo(x-w/2,y-h/2);c.lineTo(x+w*.31,y-h/2);c.lineTo(x+w/2,y-h*.26);c.lineTo(x+w/2,y+h/2);c.lineTo(x-w/2,y+h/2);c.closePath();c.clip();}
function typeCanvas(word,color='black',family='Space'){
 const key=word+color+family;
 if(cache.has(key))return cache.get(key);
 const cn=createCanvas(1800,700),q=cn.getContext('2d');q.fillStyle=color;q.font=`700 600px ${family}`;q.textAlign='center';q.textBaseline='alphabetic';
 const m=q.measureText(word);const s=1660/m.width;q.translate(900,540);q.scale(s,1);q.fillText(word,0,0);cache.set(key,cn);return cn;
}
function type(c,word,{x=960,y=540,w=1500,h=660,color=P.ink,progress=1,mode='bands',family='Space'}={}){
 const im=typeCanvas(word,color,family),n=28,p=ease(progress);c.save();
 for(let i=0;i<n;i++){
  const sy=i*im.height/n,sh=im.height/n+1,dy=y-h/2+i*h/n;
  let dx=0,dh=h/n+1;
  if(mode==='bands')dx=Math.sin(i*.52)*260*Math.pow(1-p,1.2);
  if(mode==='parallel')dx=(i%3-1)*560*(1-p);
  if(mode==='delay')dx=(1-p)*Math.sin(i*.28-1.8)*660;
  c.drawImage(im,0,sy,im.width,sh,x-w/2+dx,dy,w,dh);
 }c.restore();
}
function tiny(c,word,x,y,size=42,color=P.ink,align='center'){
 c.save();c.font=`500 ${size}px Chinese`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(word,x,y);c.restore();
}
function studio(c,color,spot='#ffffff',x=1000,y=300){
 bg(c,color);const g=c.createRadialGradient(x,y,10,x,y,1100);g.addColorStop(0,spot);g.addColorStop(1,color);c.fillStyle=g;c.fillRect(0,0,1920,1080);
}
function ovalShadow(c,x,y,w,alpha=.16){c.save();c.translate(x,y);c.scale(1,.22);const g=c.createRadialGradient(0,0,0,0,0,w/2);g.addColorStop(0,`rgba(0,0,0,${alpha})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-w/2,-w/2,w,w);c.restore();}

function hero(c,t,variant='hero',s=1){
 if(variant==='paper'){
  bg(c,P.orange);c.save();c.translate(960,540);c.rotate(-.1+t*.07);page(c,0,0,1040,710,P.ink);c.fillStyle=P.orange;c.fillRect(-620,-10,1240,17);c.restore();return;
 }
 if(variant==='pixel'){
  bg(c,P.ink);c.save();pageClip(c,960,540,1040,710);
  for(let y=0;y<12;y++)for(let x=0;x<18;x++){const z=Math.sin(x*.6+y*.2+t*5);c.fillStyle=z>.25?P.lime:P.paper;c.fillRect(435+x*60,180+y*60,54,54);}c.restore();return;
 }
 studio(c,variant==='metal'?'#b1b2ac':P.paper,variant==='metal'?'#f9f9ed':'#fbfaf4',1120,240);
 const phase=variant==='hero'?smooth(t/1.4):.7;
 const rx=mix(-1.18,-.32,phase),ry=mix(-.30,.20,phase)+Math.sin(t*1.8)*.06;
 ovalShadow(c,960,860,760,.16);
 drawSlab(c,{x:960,y:505,size:1050*s,aspect:1.38,rx,ry,rz:-.12,depth:27,material:variant==='metal'?'metal':'ceramic',color:variant==='metal'?'#cbd0c7':P.blue,accent:P.lime,time:t});
}

function ramGrid(c,t,{zoom=1,bgColor=P.paper,light=false}={}){
 bg(c,bgColor);c.save();c.translate(960,540);c.scale(zoom,zoom);c.rotate(-.10);
 const cols=9,rows=5,cw=181,ch=142;
 const p=ease(t/1.4),hot=21,next=25;
 for(let k=0;k<cols*rows;k++){
  let col=k%cols,row=Math.floor(k/cols),x=(col-(cols-1)/2)*cw,y=(row-(rows-1)/2)*ch;
  if(k===hot){const nc=next%cols,nr=Math.floor(next/cols);x=mix(x,(nc-4)*cw,p);y=mix(y,(nr-2)*ch,p)-Math.sin(p*Math.PI)*54;}
  if(k===next){const hc=hot%cols,hr=Math.floor(hot/cols);x=mix(x,(hc-4)*cw,p);y=mix(y,(hr-2)*ch,p)+Math.sin(p*Math.PI)*54;}
  const wave=Math.sin(col*.8+t*4+row*.5);let color=light?(k===hot?P.orange:P.paper):(k===hot?P.orange:k===next?P.lime:(k%7===0?P.blue:P.ink));
  if(k===hot||k===next){c.save();c.shadowColor='rgba(0,0,0,.16)';c.shadowBlur=18;c.shadowOffsetY=12;page(c,x,y-12,156,116,color,-.02);c.restore();}
  else page(c,x,y+wave*4,156,116,color);
 }
 c.restore();
}
function ramWeave(c,t){
 bg(c,P.blue);c.save();c.translate(960,510);c.rotate(-.18);
 const rows=8,cols=10;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const u=(x-4.5)*169,v=(y-3.5)*124;
  const d=Math.sin(x*.45+y*.62-t*2.7);const bulge=Math.exp(-Math.pow((x-4.5-t*.8),2)/4)*Math.cos(y*.8-t*3);
  const yy=v+bulge*75,xx=u+Math.sin(y*.6-t*2.4)*22;
  page(c,xx,yy,145,95,d>.55?P.lime:d<-.55?'#182b82':P.paper,bulge*.10);
 }
 c.restore();
}
function ramSpace(c,t){
 bg(c,P.paper);c.save();c.translate(960,540);c.rotate(-.13);
 const p=smooth(t/1.35),gap=140*Math.sin(p*Math.PI);
 for(let i=2;i>=0;i--){
  page(c,-670-gap+i*23,-70+i*25,720,920,i===0?P.ink:'#aaa99f');
  page(c,670+gap-i*23,70-i*25,720,920,i===0?P.blue:'#8a97bc');
 }
 const yy=mix(600,-610,p);page(c,0,yy,475,355,P.orange,-.04+Math.sin(p*Math.PI)*.12);
 c.restore();
}
function ramRelease(c,t){
 bg(c,P.paper);const p=ease(t/.8);
 for(let i=0;i<7;i++){
  const d=i-3,x=960+d*214*(1+.55*p),y=540+Math.sin(d*.8)*84*(1-p);c.save();c.globalAlpha=clamp(1-Math.abs(d)*.09-p*.3);
  page(c,x,y,188,250,d===0?P.blue:P.ink,-.12*(1-p));c.restore();
 }
 const size=mix(210,920,p);drawSlab(c,{x:960,y:540,size,aspect:1.4,rx:-.22,ry:.16,rz:-.1,depth:14,color:P.blue,material:'ceramic',time:t});
}

function gpu(c,t,kind='gpu-surface',p=1){
 if(kind==='gpu-raster'||kind==='gpu-return'||kind==='gpu-fold'){
  bg(c,'#121510');
  const progress=kind==='gpu-raster'?smooth(t/.75)*.83:kind==='gpu-return'?smooth(t/1.1):smooth(.15+t/1.25);
  drawFramebuffer(c,{x:960,y:540,size:kind==='gpu-raster'?1350:1280,time:t+(kind==='gpu-return'?1.4:0),progress,mode:'chrome'});
  return;
 }
 if(kind==='gpu-macro'){
  studio(c,'#b8cfcd','#fafff2',1200,170);
  for(let i=2;i>=0;i--)drawSlab(c,{x:960+i*19,y:540+i*10,size:1370,aspect:1.40,rx:-.30,ry:.14+t*.12,rz:-.18,depth:19,color:[P.blue,P.orange,P.lime][i],material:i===0?'metal':'ceramic',accent:[P.orange,P.lime,P.blue][i],time:t});return;
 }
 let back=P.ink,mode='surface',scale=850;
 if(kind==='gpu-raster'){back=P.paper;mode='raster';scale=950;}
 if(kind==='gpu-color'){back=P.blue;mode='raster';scale=1000;}
 if(kind==='gpu-wire'){back=P.blue;mode='wire';scale=980;}
 if(kind==='gpu-fold'){back=P.paper;scale=880;}
 if(kind==='gpu-return'){back='#e6e2d8';mode=t>1.1?'surface':'raster';scale=880;}
 bg(c,back);
 if(kind==='gpu-partition'){
  c.save();c.beginPath();c.rect(0,0,960,1080);c.clip();bg(c,P.blue);drawGpu(c,{x:960,y:540,size:900,time:t+4,progress:1,mode:'wire',accent:P.paper});c.restore();
  c.save();c.beginPath();c.rect(960,0,960,1080);c.clip();bg(c,P.paper);drawGpu(c,{x:960,y:540,size:900,time:t+4,progress:1,mode:'surface'});c.restore();return;
 }
 if(kind==='gpu-surface')ovalShadow(c,960,900,1000,.20);
 drawGpu(c,{x:960,y:510,size:scale,time:t+(kind==='gpu-raster'?3:0),progress:kind==='gpu-surface'?smooth(t/1.05):kind==='gpu-fold'?smooth(.25+t/.8):1,mode,accent:back===P.ink?P.lime:P.blue});
}

function swapStack(c,t,{retrieve=false,fan=false}={}){
 studio(c,fan?'#242827':'#c7c3cf',fan?'#49504a':'#f0ebe9',1200,280);
 const baseX=975,baseY=fan?540:580;
 ovalShadow(c,1000,900,940,.25);
 for(let i=25;i>=0;i--){
  const depth=i/25,tt=clamp(t/1.3),a=fan?Math.sin(depth*2.8+t*1.4)*.24:0;
  const x=baseX+depth*310+(fan?Math.sin(i*.1+t)*160:0),y=baseY-depth*330;
  const lift=i===0?(retrieve?ease(t/.7):!fan?1-ease(t/1.2):0):0;
  drawSlab(c,{x:x-lift*180,y:y-lift*150,size:780*(1-depth*.28)+lift*140,aspect:1.45,rx:-.55+lift*.25,ry:-.28+lift*.36,rz:-.13+a,depth:4,color:i===0?P.orange:(i%5===0?'#a6aba4':P.paper),material:'ceramic',time:t,alpha:1,shadow:false});
 }
}
function swapDelay(c,t){
 bg(c,P.orange);
 const pose=q=>{
  const p=smooth((q-.1)/1.15);return {x:mix(420,1380,p),y:540-Math.sin(p*Math.PI)*180,r:mix(-.26,.15,p)};
 };
 for(let i=14;i>=0;i--){const s=pose(t-i*.055);c.save();c.globalAlpha=i===0?1:Math.pow(.80,i)*.65;page(c,s.x,s.y,650,460,i===0?P.ink:null,s.r,i===0?null:P.ink);c.restore();}
 const current=pose(t);page(c,current.x,current.y,650,460,P.ink,current.r);
}

function pressure(c,t){
 bg(c,P.lime);c.save();c.translate(960,540);c.rotate(-.10);
 const cols=15,rows=8,cell=132,p=smooth(t/1.4);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  let xx=(x-7)*cell,yy=(y-3.5)*cell;
  xx*=mix(1.13,.96,p);yy*=mix(1.14,.97,p);
  const selected=x===7&&y===4;
  if(selected){xx+=ease((t-.45)/.7)*1000;yy-=Math.sin(clamp((t-.45)/.7)*Math.PI)*160;}
  page(c,xx,yy,112,100,selected?P.orange:P.ink,selected?-.1:0);
 }c.restore();
}
function triptych(c,t){
 const widths=[650,620,650],offsets=[0,650,1270];
 for(let i=0;i<3;i++){
  c.save();c.beginPath();c.rect(offsets[i],0,widths[i],1080);c.clip();
  if(i===0){c.translate(-500,0);ramWeave(c,t+1);}
  if(i===1){bg(c,P.paper);drawGpu(c,{x:960,y:520,size:710,time:t+1,progress:1,mode:'surface'});}
  if(i===2){c.translate(620,0);swapStack(c,t+.3,{retrieve:true});}
  c.restore();
 }
}
function projectPage([px,py,pz],x,y,size,rx=-.26,ry=.20,rz=-.10){
 const yy=py*Math.cos(rx)-pz*Math.sin(rx),zz=py*Math.sin(rx)+pz*Math.cos(rx);
 const xx=px*Math.cos(ry)+zz*Math.sin(ry),z=-px*Math.sin(ry)+zz*Math.cos(ry);
 const X=xx*Math.cos(rz)-yy*Math.sin(rz),Y=xx*Math.sin(rz)+yy*Math.cos(rz),f=Math.max(2400,size*4.8),s=f/(f-z);
 return [x+X*s,y+Y*s];
}
function triplePage(c,{x=960,y=530,size=1120,gap=0,time=0}={}){
 const cfg=[{color:P.lime,material:'ceramic'},{color:'#d1d6cb',material:'metal'},{color:P.orange,material:'ceramic'}];
 const h=size/1.5,bands=[-h*3,-h/6,h/6,h*3];
 for(let i=0;i<3;i++){
  const dx=(i-1)*gap,dy=(1-i)*gap*.25;
  c.save();c.translate(dx,dy);
  const corners=[[-size*2,bands[i],17.6],[size*2,bands[i],17.6],[size*2,bands[i+1],17.6],[-size*2,bands[i+1],17.6]].map(p=>projectPage(p,x,y,size));
  c.beginPath();c.moveTo(...corners[0]);for(const p of corners.slice(1))c.lineTo(...p);c.closePath();c.clip();
  drawSlab(c,{x,y,size,aspect:1.5,rx:-.26,ry:.20,rz:-.10,depth:35,...cfg[i],time,shadow:false});c.restore();
 }
}
function interleave(c,t){
 // One enlarged page is reconstructed by three broad, registered bands.
 bg(c,P.ink);const p=smooth(t/1.25),gap=150*(1-p);
 triplePage(c,{size:1360,gap,time:t});
}
function accordion(c,t){
 studio(c,'#18271f','#425e45',980,270);ovalShadow(c,1050,860,1500,.35);
 const n=35;
 for(let i=n-1;i>=0;i--){
  const a=i/(n-1),wave=Math.sin(a*Math.PI*2-t*1.7);
  drawSlab(c,{x:330+a*1280,y:540+wave*130,size:475,aspect:1.35,rx:-.25,ry:1.08+wave*.12,rz:-.10,depth:4,color:i===10?P.orange:i%7===0?P.lime:P.paper,material:'ceramic',shadow:false,time:t});
 }
}
function resolve(c,t,final=false){
 studio(c,P.paper,'#fbfaf4',1120,220);ovalShadow(c,990,858,1000,.18);
 const p=final?1:smooth(t/1.0),gap=130*(1-p),y=530-(final?30*ease(t/.22):0);
 triplePage(c,{y,size:1120,gap,time:t});
 if(final){
  c.save();c.globalAlpha=ease(t/.22);c.font='700 73px Space';c.fillStyle=P.ink;c.textAlign='center';c.textBaseline='middle';c.fillText('RAM  /  VRAM  /  swap',960,944);c.restore();
 }
}

export function render(c,seconds,width,height,compiled){
 const plan=compiled??rawPlan,t=clamp(seconds,0,39.999999);
 const shots=plan.shots??rawPlan.shots;
 const shot=shots.find(s=>t>=s.start&&t<s.end)??shots.at(-1),kind=shot.scene??rawPlan.shots.find(s=>s.id===shot.id).scene;
 const u=t-shot.start;
 c.save();c.scale(width/1920,height/1080);
 switch(kind){
  case 'hero':hero(c,u);break;
  case 'paper':case 'metal':case 'pixel':hero(c,u,kind);break;
  case 'ram-flash':bg(c,P.lime);type(c,'RAM',{w:1600,h:900,color:P.ink,progress:.8+u});break;
  case 'ram-type':{
   bg(c,P.lime);type(c,'RAM',{w:1500,h:770,color:P.ink,progress:u/.35});
   if(u>.4)tiny(c,'内存',960,872,43,P.ink);
   break;
  }
  case 'ram-grid':ramGrid(c,u);break;
  case 'ram-weave':ramSpace(c,u);break;
  case 'ram-detail':ramGrid(c,u+.6,{zoom:1.65,bgColor:P.ink,light:true});break;
  case 'ram-release':ramRelease(c,u);break;
  case 'vram-type':{
   bg(c,P.blue);const ps=ease(u/.3);
   if(ps<1){for(let i=0;i<3;i++){c.save();c.globalAlpha=.45;type(c,'VRAM',{x:960+(i-1)*80*(1-ps),y:530+(i-1)*24*(1-ps),w:1640,h:680,color:[P.orange,P.lime,P.paper][i],progress:ps,mode:'parallel'});c.restore();}}
   type(c,'VRAM',{y:530,w:1640,h:680,color:P.paper,progress:u/.3,mode:'parallel'});if(u>.35)tiny(c,'显存',960,862,43,P.paper);break;
  }
  case 'gpu-surface':case 'gpu-raster':case 'gpu-macro':case 'gpu-fold':case 'gpu-color':case 'gpu-wire':case 'gpu-partition':case 'gpu-return':gpu(c,u,kind);break;
  case 'swap-type':bg(c,P.orange);type(c,'swap',{w:1540,h:720,color:P.ink,progress:u/.38,mode:'delay'});if(u>.4)tiny(c,'交换空间',960,868,43,P.ink);break;
  case 'swap-stack':swapStack(c,u);break;
  case 'swap-retrieve':swapStack(c,u,{retrieve:true});break;
  case 'swap-delay':swapDelay(c,u);break;
  case 'swap-fan':accordion(c,u);break;
  case 'pressure':pressure(c,u);break;
  case 'triptych':triptych(c,u);break;
  case 'interleave':interleave(c,u);break;
  case 'accelerando':{
   const seg=Math.floor(u/(60/144/2)),v=u%(60/144/2);
   bg(c,P.ink);
   if(seg%4===0){c.save();pageClip(c,960,540,1100,750);ramWeave(c,v+.3);c.restore();}
   else if(seg%4===1)drawGpu(c,{x:960,y:520,size:940,time:seg*.2,progress:1,mode:'raster'});
   else if(seg%4===2){for(let i=9;i>=0;i--)page(c,960+i*18,630-i*38,850,550,i===0?P.lime:P.paper,-.11);}
   else drawSlab(c,{x:960,y:540,size:1100,aspect:1.4,rx:-.36,ry:.18,rz:-.10,depth:27,color:P.paper,material:'metal',accent:P.lime,time:u});
   break;
  }
  case 'resolution':resolve(c,u);break;
  case 'final':resolve(c,u,true);break;
  default:bg(c,P.paper);
 }
 c.restore();
}
