/**
 * 最后一处 — a restrained, asset-based anime conversation.
 * Logical stage: 1280 × 720. All portrait expressions are authored raster art.
 * Real photographic inserts carry the work / night / dawn progression.
 * No generated mouth shapes, perpetual character bounce, or scene-label UI.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let canvas;
try { canvas = require('@napi-rs/canvas'); }
catch (error) {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw new Error('Run npm install before rendering.', {cause:error});
  canvas = require(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas'));
}
const { createCanvas, loadImage, GlobalFonts } = canvas;
const root = path.dirname(fileURLToPath(import.meta.url));
const W = 1280, H = 720;
const assets = {};
let timeline, ready = false;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x*x*(3-2*x); };
const mix = (a,b,t) => a+(b-a)*t;

function surface(w = W, h = H) { return createCanvas(w,h); }
function fill(ctx, color, x = 0, y = 0, w = W, h = H) { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); }

// Photographic crops retain their natural proportions; fx/fy locate the crop.
function cover(ctx, im, x=0, y=0, w=W, h=H, zoom=1, fx=.5, fy=.5) {
  const s=Math.max(w/im.width,h/im.height)*zoom;
  const dw=im.width*s, dh=im.height*s;
  ctx.drawImage(im,x-(dw-w)*fx,y-(dh-h)*fy,dw,dh);
}

function radial(ctx,x,y,r,color) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}

function photoCache(im, {zoom=1, fx=.5, fy=.5, darkness=0, blue=0, blur=0}={}) {
  const c=surface(),x=c.getContext('2d');
  if(blur) x.filter=`blur(${blur}px)`;
  cover(x,im,-15,-15,W+30,H+30,zoom,fx,fy);
  x.filter='none';
  if(darkness) fill(x,`rgba(3,7,15,${darkness})`);
  if(blue) fill(x,`rgba(16,29,60,${blue})`);
  return c;
}

function makeNightRoom() {
  const c=surface(),x=c.getContext('2d');
  const wall=x.createLinearGradient(0,0,W,H);
  wall.addColorStop(0,'#201b20');wall.addColorStop(.45,'#141923');wall.addColorStop(1,'#090f1a');
  x.fillStyle=wall;x.fillRect(0,0,W,H);
  // A large, shallow-focus city window behind the actors. The photograph is
  // kept photographic; only the plausible dark frame and room light are drawn.
  x.save();x.beginPath();x.rect(430,76,734,500);x.clip();
  x.filter='blur(8px)';cover(x,assets.city,414,60,770,535,1.14,.5,.48);x.filter='none';
  fill(x,'rgba(6,16,33,.51)',430,76,734,500);
  const glass=x.createLinearGradient(430,100,1100,580);
  glass.addColorStop(0,'rgba(34,56,87,.18)');glass.addColorStop(1,'rgba(8,12,27,.34)');
  x.fillStyle=glass;x.fillRect(430,76,734,500);
  x.restore();
  fill(x,'#10151d',416,64,15,525);fill(x,'#0b1019',1159,64,22,525);
  fill(x,'#111722',430,64,740,12);fill(x,'#0b1017',430,568,740,22);
  fill(x,'#0c1420',790,76,15,500);fill(x,'rgba(8,14,23,.85)',430,385,734,10);
  fill(x,'rgba(87,109,140,.15)',805,77,2,491);
  // The wall catches the off-screen table lamp. No cartoon prop drawing.
  radial(x,92,305,520,'rgba(168,105,60,.25)');
  radial(x,1020,300,560,'rgba(63,87,138,.12)');
  x.globalAlpha=.035;x.globalCompositeOperation='soft-light';
  cover(x,assets.paper);x.globalAlpha=1;x.globalCompositeOperation='source-over';
  const floor=x.createLinearGradient(0,480,0,720);
  floor.addColorStop(0,'rgba(5,9,15,0)');floor.addColorStop(1,'rgba(4,7,13,.8)');
  x.fillStyle=floor;x.fillRect(0,470,W,250);
  return c;
}

function portraitCell(atlas,n,style='normal') {
  const c=surface(512,1024),x=c.getContext('2d');
  x.drawImage(atlas,n*512,0,512,1024,0,0,512,1024);
  if(style==='dim') {
    x.globalCompositeOperation='source-atop';fill(x,'rgba(8,14,26,.46)',0,0,512,1024);
    x.globalCompositeOperation='source-over';
  }
  return c;
}

export async function loadAssets() {
  if(ready) return;
  const specs={
    a:'assets/character-a.png', b:'assets/character-b.png',
    city:'assets/researched/tokyo-rain.jpg',
    coffee:'assets/researched/coffee-desk.jpg',
    keyboard:'assets/researched/keyboard-macro-led.jpg',
    morning:'assets/researched/morning-window-gold.jpg',
    paper:'assets/researched/Paper001_1K-JPG_Color.jpg'
  };
  const loaded=await Promise.all(Object.entries(specs).map(async([key,file])=>[key,await loadImage(path.join(root,file))]));
  for(const [key,im] of loaded) assets[key]=im;
  timeline=JSON.parse(await fs.readFile(path.join(root,'timeline.json'),'utf8'));
  GlobalFonts.registerFromPath(process.env.CJK_FONT_PATH || '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','Film Sans');
  GlobalFonts.registerFromPath(process.env.CJK_BOLD_FONT_PATH || '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','Film Sans Bold');
  GlobalFonts.registerFromPath(process.env.CJK_SERIF_FONT_PATH || '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc','Film Serif');
  assets.portraits={A:[],B:[]};assets.dim={A:[],B:[]};
  for(const [who,atlas] of [['A',assets.a],['B',assets.b]])for(let n=0;n<3;n++){
    assets.portraits[who][n]=portraitCell(atlas,n);
    assets.dim[who][n]=portraitCell(atlas,n,'dim');
  }
  assets.room=makeNightRoom();
  assets.keys=photoCache(assets.keyboard,{darkness:.24,blue:.12});
  assets.coffeeNight=photoCache(assets.coffee,{darkness:.44,blue:.15,zoom:1.13,fx:.7,fy:.42});
  assets.dawn=photoCache(assets.morning,{darkness:.035,zoom:1,fx:.5,fy:.48,blur:1.2});
  assets.vignette=surface();const vg=assets.vignette.getContext('2d');
  const grad=vg.createRadialGradient(640,310,190,640,310,800);
  grad.addColorStop(0,'rgba(0,0,0,0)');grad.addColorStop(.6,'rgba(0,0,0,.06)');grad.addColorStop(1,'rgba(0,0,0,.4)');
  vg.fillStyle=grad;vg.fillRect(0,0,W,H);
  ready=true;
}

function activeLine(t) {return timeline.lines.find(l=>t>=l.start && t<l.end);}

function actor(ctx, who, expression, x, y, height, t, {dim=false, tilt=0, opacity=1, still=false}={}) {
  // Breathing stays below one logical pixel; camera movement carries the scene.
  const b=still?0:Math.sin(t*1.18+(who==='A'?0:1.1))*.65;
  const w=height/2;
  ctx.save();ctx.globalAlpha*=opacity;
  ctx.translate(x+w/2,y+height*.53+b);ctx.rotate(tilt);
  ctx.drawImage((dim?assets.dim:assets.portraits)[who][expression],-w/2,-height*.53,w,height);
  ctx.restore();
}

function room(ctx, t, zoom=1, cx=640, cy=330) {
  ctx.save();ctx.translate(cx,cy);ctx.scale(zoom,zoom);ctx.translate(-cx,-cy);
  ctx.drawImage(assets.room,0,0);ctx.restore();
  // Restrained screen reflection: a soft variation in illumination, not a UI.
  radial(ctx,280,565,460,`rgba(98,141,188,${.035+.007*Math.sin(t*.77)})`);
}

function foreground(ctx, mode='left', amount=1) {
  // A cropped, near-black laptop edge grounds waist-up art in the shared room.
  ctx.save();ctx.globalAlpha*=amount;
  ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=30;
  ctx.beginPath();
  if(mode==='left') {ctx.moveTo(-40,577);ctx.lineTo(485,600);ctx.lineTo(536,720);ctx.lineTo(-40,720);}
  else {ctx.moveTo(825,614);ctx.lineTo(1310,578);ctx.lineTo(1310,720);ctx.lineTo(791,720);}
  ctx.closePath();const g=ctx.createLinearGradient(0,570,0,720);g.addColorStop(0,'#1d232a');g.addColorStop(1,'#070a0f');ctx.fillStyle=g;ctx.fill();
  ctx.shadowBlur=0;ctx.strokeStyle='rgba(111,136,156,.16)';ctx.lineWidth=1;ctx.stroke();
  ctx.restore();
}

function closeA(ctx,t,start,end,{caught=false,closer=false}={}) {
  const q=ease((t-start)/(end-start));
  room(ctx,t,1.035+.012*q,450,330);
  // Let the reverse angle establish the listener; no partial face at the edge.
  const h=(closer?984:918)+8*q;
  let expr=caught?1:0;
  if(!caught && t>9.05)expr=1;
  if(!activeLine(t)&&t>start+.7) expr=1;
  actor(ctx,'A',expr,175-7*q,45-4*q,h,t,{tilt:caught?-.006:0});
  foreground(ctx,'left');
}

function closeB(ctx,t,start,end,{realising=false}={}) {
  const q=ease((t-start)/(end-start));
  room(ctx,t,1.055+.012*q,850,310);
  let expression=0;
  if(realising) expression=t>=22.35?2:0;
  else if(activeLine(t)?.speaker==='B') expression=1;
  // Initial deadpan is retained for the dry “two hours” beat.
  if(t>=4&&t<4.6)expression=0;
  actor(ctx,'B',expression,648-6*q,36-4*q,938+8*q,t,{tilt:realising?-.006:0});
  foreground(ctx,'right',.9);
}

function twoShot(ctx,t) {
  const q=ease((t-15.55)/4.38);room(ctx,t,1.0+.012*q);
  let a=1,b=0;
  const line=activeLine(t);if(line?.speaker==='B')b=1;if(line?.speaker==='A')a=0;
  actor(ctx,'A',a,78-3*q,103,802+4*q,t);
  actor(ctx,'B',b,788+2*q,88,820+4*q,t);
  foreground(ctx,'left',.65);
  // A real wood edge from the photographed desk, only at the bottom foreground.
  ctx.save();ctx.globalAlpha=.22;ctx.drawImage(assets.coffee,0,790,1920,180,0,689,1280,120);ctx.restore();
}

function photoInsert(ctx,which,t,start,end) {
  const q=ease((t-start)/(end-start));
  const im=which==='keys'?assets.keys:assets.coffeeNight;
  const zoom=which==='keys'?1.035+q*.025:1.015+q*.03;
  ctx.save();ctx.translate(640,360);ctx.scale(zoom,zoom);ctx.translate(-640+q*(which==='keys'?-9:6),-360);
  ctx.drawImage(im,0,0);ctx.restore();
  // A slightly colder second cup insert reads as elapsed time without a clock UI.
  if(which==='coffee'&&start>18) fill(ctx,'rgba(11,26,45,.15)');
}

function openingTitle(ctx,t) {
  const a=ease((t-.18)/.36)*(1-ease((t-3.15)/.45));if(a<=0)return;
  ctx.save();ctx.globalAlpha=a;
  if(t<1.0) {
    const shade=ctx.createLinearGradient(0,0,720,0);shade.addColorStop(0,'rgba(3,7,14,.55)');shade.addColorStop(1,'rgba(3,7,14,0)');ctx.fillStyle=shade;ctx.fillRect(0,0,780,H);
    ctx.fillStyle='#e8e3de';ctx.font='400 58px "Film Serif"';ctx.textBaseline='middle';ctx.fillText(timeline.title,83,226);
    ctx.fillStyle='rgba(224,218,209,.6)';ctx.font='400 12px "Film Sans"';ctx.fillText('一段深夜对话',88,280);
  } else {
    ctx.fillStyle='rgba(237,233,227,.83)';ctx.font='400 27px "Film Serif"';ctx.textBaseline='middle';ctx.fillText(timeline.title,795,150);
  }
  ctx.restore();
}

function dawnTableau(ctx,t) {
  const q=ease((t-22.9)/4.7);
  // The actual dawn photograph appears for the first time on this exact cut.
  ctx.save();ctx.translate(640,360);ctx.scale(1.04-.018*q,1.04-.018*q);ctx.translate(-640,-360);ctx.drawImage(assets.dawn,0,0);ctx.restore();
  radial(ctx,690,310,520,'rgba(254,188,108,.095)');
  actor(ctx,'A',2,-50-3*q,168,782,t,{still:true,tilt:-.008});
  actor(ctx,'B',2,940+3*q,155,794,t,{still:true,tilt:-.008});
  const floor=ctx.createLinearGradient(0,560,0,720);floor.addColorStop(0,'rgba(7,10,15,0)');floor.addColorStop(1,'rgba(5,7,10,.78)');ctx.fillStyle=floor;ctx.fillRect(0,560,W,160);
  // Let the expression + real window be the ending. A discreet title returns
  // after the spoken punchline, never replacing the scene with an end card.
  const a=ease((t-25.05)/.65);
  if(a>0){ctx.save();ctx.globalAlpha=a*.78;ctx.fillStyle='#eee7dc';ctx.font='400 29px "Film Serif"';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(timeline.title,642,113);ctx.restore();}
}

function captions(ctx,t) {
  const c=timeline.captions.find(c=>t>=c.start&&t<c.end);if(!c)return;
  const alpha=Math.min(ease((t-c.start)/.07),ease((c.end-t)/.10));
  ctx.save();ctx.globalAlpha=alpha;
  const shade=ctx.createLinearGradient(0,548,0,720);shade.addColorStop(0,'rgba(3,5,10,0)');shade.addColorStop(.62,'rgba(3,5,10,.58)');shade.addColorStop(1,'rgba(3,5,10,.72)');ctx.fillStyle=shade;ctx.fillRect(0,548,W,172);
  ctx.font='400 28px "Film Sans"';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.shadowColor='rgba(0,0,0,.92)';ctx.shadowBlur=8;ctx.shadowOffsetY=2;
  ctx.fillStyle='#f4f1eb';ctx.fillText(c.text,640,655);
  ctx.restore();
}

export function render(ctx,t,width=W,height=H) {
  if(!ready)throw new Error('Call and await loadAssets() before render().');
  ctx.save();ctx.scale(width/W,height/H);fill(ctx,'#070b12');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(t<1.0)photoInsert(ctx,'keys',t,0,1.0);
  else if(t<3.7)closeA(ctx,t,1.0,3.7);
  else if(t<6.52)closeB(ctx,t,3.7,6.52);
  else if(t<7.0)photoInsert(ctx,'coffee',t,6.52,7.0);
  else if(t<10.20)closeA(ctx,t,7.0,10.20);
  else if(t<12.12)closeB(ctx,t,10.20,12.12);
  else if(t<14.58)closeA(ctx,t,12.12,14.58,{caught:true,closer:true});
  else if(t<15.55)photoInsert(ctx,'keys',t,14.58,15.55);
  else if(t<19.94)twoShot(ctx,t);
  else if(t<21.98)photoInsert(ctx,'coffee',t,19.94,21.98);
  else if(t<22.9)closeB(ctx,t,21.98,22.9,{realising:true});
  else dawnTableau(ctx,t);
  ctx.drawImage(assets.vignette,0,0);
  // Thin cinema margins give the typography a calm edge without a UI panel.
  fill(ctx,'#05080d',0,0,W,24);fill(ctx,'#05080d',0,696,W,24);
  openingTitle(ctx,t);captions(ctx,t);
  const opening=1-ease(t/.18),ending=ease((t-27.05)/.55);
  if(opening>0||ending>0)fill(ctx,`rgba(3,5,9,${Math.max(opening,ending)})`);
  ctx.restore();
}

export const sceneInfo={duration:27.6,fps:30,logicalWidth:W,logicalHeight:H,dawnReveal:22.9,method:'authored-expression raster cutouts + real photographic still inserts'};
