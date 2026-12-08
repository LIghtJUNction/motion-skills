import {readFileSync} from 'node:fs';
import {C,W,H,TAU,clamp,mix,ease,ramp,bg,line,poly,circle,trim,strokeReveal,withClip,bandPath,serpentine} from './core.mjs';
import {plan,shotAt,sectionAt,eventTime} from './plan.mjs';
import {drawFold,drawRibbon,ribbonProjection} from './sculpture.mjs';
export const defaultPlan=plan;

function leadingEdge(ctx,p,width=100,color=C.red){if(p.length<2)return;const a=p.at(-2),b=p.at(-1),n=Math.hypot(b[0]-a[0],b[1]-a[1])||1;const nx=-(b[1]-a[1])/n,ny=(b[0]-a[0])/n;line(ctx,[[b[0]-nx*width/2,b[1]-ny*width/2],[b[0]+nx*width/2,b[1]+ny*width/2]],color,10);}
function trace(ctx,t){bg(ctx);const u=ramp(t,eventTime('draw'),2),x=mix(350,1250,u);const h=mix(3,160,ramp(t,2.15,3.65));ctx.fillStyle=C.blue;ctx.fillRect(350,450-h/2,Math.max(2,x-350),h);ctx.fillStyle=C.red;ctx.fillRect(x-6,450-h/2-2,12,h+4);}
const ribbonEnd=ribbonProjection(1,240);
function closeBand(ctx,u){
 if(u<=0){drawRibbon(ctx,1);return;}
 bg(ctx);const p=bandPath({bend:ramp(u,.18,.90),n:240}),left=[],right=[],blend=ramp(u,0,.29);
 for(let i=0;i<ribbonEnd.center.length;i++){
  const s=ribbonEnd.parameters[i],j=Math.min(239,Math.floor(s*240)),f=s*240-j;
  const center=[mix(p[j][0],p[j+1][0],f),mix(p[j][1],p[j+1][1],f)];
  const a=p[Math.max(0,j-1)],b=p[Math.min(240,j+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;
  left.push([mix(ribbonEnd.left[i][0],center[0]-nx*64,blend),mix(ribbonEnd.left[i][1],center[1]-ny*64,blend)]);
  right.push([mix(ribbonEnd.right[i][0],center[0]+nx*64,blend),mix(ribbonEnd.right[i][1],center[1]+ny*64,blend)]);
 }
 poly(ctx,[...left,...right.slice().reverse()],C.blue);const at=ribbonEnd.parameters.findIndex(v=>v>=.88);
 poly(ctx,[...left.slice(at),...right.slice(at).reverse()],C.red);
}
function polarity(ctx,u){
 bg(ctx);const split=mix(1600,-80,ease(clamp(u/.8)));ctx.fillStyle=C.ink;ctx.fillRect(split,0,1600-split,900);
 const p=bandPath({rx:310,ry:235,phase:-Math.PI*.7});
 withClip(ctx,0,0,Math.max(0,split),900,()=>line(ctx,p,C.ink,128));
 withClip(ctx,split,0,1600-split,900,()=>line(ctx,p,C.paper,128));
 // Only the small contact edge retains color across the inversion.
 line(ctx,p.slice(Math.floor(p.length*.88)),C.red,128);
}
function slice(ctx,u,{background=C.paper,color=C.blue,collapsed=false}={}){
 bg(ctx,background);const part=ease(clamp(u/.72));
 // Slice the same continuous S-band into face-registered laminae.
 const p=serpentine({u:.85,width:920,height:175});
 for(let i=0;i<7;i++){
  const d=(i-3)*mix(17,40,collapsed?0:part);const q=p.map(([x,y])=>[x,y+d]);line(ctx,q,i===6?C.red:color,collapsed?15:12);
 }
}
function weave(ctx,u,{background=C.paper,flat=false}={}){
 bg(ctx,background);const enter=ease(clamp(u/.65)),breathe=flat?0:Math.sin(clamp(u)*Math.PI)*22;
 const xs=[470,580,690,800,910,1020,1130],ys=[282,338,394,450,506,562,618];
 // Stable warp strips. The diagonal cross-thread enters from left to right.
 for(let j=0;j<7;j++){const x=xs[j];ctx.fillStyle=j===6?C.red:C.blue;ctx.fillRect(x-22,210+breathe,44,480-breathe*2);}
 for(let i=0;i<7;i++){
  const y=ys[i],e=ease(clamp(enter*1.4-i*.055)),end=mix(408,1192,e);
  ctx.fillStyle=C.ink;ctx.fillRect(408,y-16,Math.max(0,end-408),32);
  // Repaint alternate crossing squares to make actual over/under order visible.
  for(let j=0;j<7;j++)if((i+j)%2===0&&end>xs[j]-22){ctx.fillStyle=j===6?C.red:C.blue;ctx.fillRect(xs[j]-22,y-20,Math.min(44,end-(xs[j]-22)),40);}
 }
}
function threads(ctx,u,{background=C.ink,color=C.paper}={}){
 bg(ctx,background);const k=ease(clamp(u/.8));
 for(let i=0;i<13;i++){
  const p=Array.from({length:181},(_,j)=>{const s=j/180;return[330+940*s,450+(i-6)*19+Math.sin(s*Math.PI*2-.8)*mix(0,135,k)+Math.sin(s*Math.PI)*Math.sin(i*.5)*25*k];});
  line(ctx,p,i===12?C.red:color,6);
 }
}
function triptych(ctx,u,view=0){
 bg(ctx);
 const states=[[.24,.72],[.38,.79],[.14,.60],[.42,.66],[.25,.84],[.51,.79],[.33,.66]];
 const [a,b]=states[view%states.length],boundaries=[0,a*1600,b*1600,1600];
 const p=serpentine({u:.95,width:1300,height:160,phase:u*.45});
 for(let i=0;i<3;i++)withClip(ctx,boundaries[i],0,boundaries[i+1]-boundaries[i],900,()=>{
  bg(ctx,[C.paper,C.blue,C.ink][i]);
  if(i===0){line(ctx,p,C.blue,125);leadingEdge(ctx,p,125);}
  if(i===1){
   line(ctx,p,C.paper,125);
   for(let j=2;j<p.length-2;j+=6){const [x,y]=p[j],q=p[j+1],angle=Math.atan2(q[1]-y,q[0]-x)+Math.PI/2;
    line(ctx,[[x-Math.cos(angle)*62,y-Math.sin(angle)*62],[x+Math.cos(angle)*62,y+Math.sin(angle)*62]],C.blue,2.4);}
  }
  if(i===2){for(let j=0;j<9;j++)line(ctx,p.map(([x,y])=>[x,y+(j-4)*15]),j===8?C.red:C.paper,4);}
 });
}
function reunion(ctx,u){
 bg(ctx);const merge=ramp(u,.06,.72),p=bandPath({rx:310,ry:235,phase:-Math.PI*.7});
 for(let i=0;i<9;i++){
  const offset=(i-4)*mix(26,14.2,merge),q=p.map(([x,y],j)=>{const a=p[(j+239)%240],b=p[(j+1)%240],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[x-(b[1]-a[1])*offset/d,y+(b[0]-a[0])*offset/d];});
  line(ctx,q,i===8?C.red:C.blue,mix(5,14.4,merge));
 }
}
function release(ctx,u){
 bg(ctx);const p=bandPath({bend:1-ease(clamp(u/.82)),rx:310,ry:235,phase:-Math.PI*.7});
 const width=mix(128,10,ease(clamp(u/.86)));line(ctx,p,C.blue,width);leadingEdge(ctx,p,width);
}
const word=JSON.parse(readFileSync(new URL('./wordmark.json',import.meta.url),'utf8'));
function wordmark(ctx,t){
 bg(ctx);const local=t-eventTime('title')+1.2,move=ramp(local,0,.6),baseline=510,scale=1090/word.advance;
 const y=mix(450,584,move),a=mix(350,255,move),b=mix(1250,1345,move);line(ctx,[[a,y],[b,y]],C.blue,10);leadingEdge(ctx,[[a,y],[b,y]],10);
 const reveal=ramp(local,.15,1.42);
 withClip(ctx,230,280,1140*reveal,340,()=>{
  ctx.save();ctx.translate(255,baseline);ctx.scale(scale,-scale);ctx.beginPath();
  for(const [op,...v]of word.commands){if(op==='M')ctx.moveTo(...v);if(op==='L')ctx.lineTo(...v);if(op==='C')ctx.bezierCurveTo(...v);if(op==='Z')ctx.closePath();}
  ctx.fillStyle=C.ink;ctx.fill();ctx.restore();
 });
}
export function render(ctx,seconds,width,height){
 const t=clamp(seconds,0,plan.duration-1/30),s=sectionAt(t),u=(t-s.start)/(s.end-s.start);ctx.save();ctx.scale(width/W,height/H);
 switch(s.id){
  case 'trace':trace(ctx,t);break;
  case 'fold':drawFold(ctx,u);break;
  case 'ribbon':drawRibbon(ctx,u);break;
  case 'close':closeBand(ctx,u);break;
  case 'polarity':polarity(ctx,u);break;
  case 'slice':slice(ctx,u);break;
  case 'weave':weave(ctx,u);break;
  case 'threads':threads(ctx,u);break;
  case 'triptych':triptych(ctx,u,shotAt(t).view);break;
  case 'reunion':reunion(ctx,u);break;
  case 'release':release(ctx,u);break;
  case 'signature':wordmark(ctx,t);break;
 }
 ctx.restore();
}
// A short ordered trailer; every excerpt retains the direction of its source action.
export const heroSegments=[{start:0,end:2,source:1.4,speed:1},{start:2,end:4,source:4.5,speed:1.4},{start:4,end:6,source:8.6,speed:1.25},{start:6,end:7.6,source:12.5,speed:1.5},{start:7.6,end:9,source:22.8,speed:1.1},{start:9,end:10.6,source:28.8,speed:1},{start:10.6,end:12,source:36.4,speed:1.4},{start:12,end:16,source:40,speed:1}];
export function renderHero(ctx,seconds,width,height){const t=((seconds%16)+16)%16,s=heroSegments.find(s=>t>=s.start&&t<s.end)||heroSegments.at(-1);render(ctx,s.source+(t-s.start)*s.speed,width,height);}
