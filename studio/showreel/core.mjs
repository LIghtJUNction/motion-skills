/** Shared registration geometry. Every look interprets this same abstract loop. */
export const W=1600,H=900,CX=800,CY=450,TAU=Math.PI*2;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export const hash=(n,seed=0)=>{const x=Math.sin(n*127.1+seed*311.7)*43758.5453123;return x-Math.floor(x);};
export function random(seed=1){let s=seed>>>0;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
export function radius(a){return 238+27*Math.cos(3*a-.35)+11*Math.sin(2*a+.4);}
export function loopPoint(a,v=0){const r=radius(a)+v*66;return[CX+Math.cos(a)*r*1.08,CY+Math.sin(a)*r];}
export function loopContour(v=1,n=180){return Array.from({length:n},(_,i)=>loopPoint(i/n*TAU,v));}
export function loopPath(ctx,{outer=1,inner=-1,start=0,end=TAU,steps=180}={}){
  ctx.beginPath();for(let i=0;i<=steps;i++){const p=loopPoint(mix(start,end,i/steps),outer);i?ctx.lineTo(...p):ctx.moveTo(...p);}for(let i=steps;i>=0;i--)ctx.lineTo(...loopPoint(mix(start,end,i/steps),inner));ctx.closePath();
}
export function insideLoop(x,y,margin=0){const dx=(x-CX)/1.08,dy=y-CY;return Math.abs(Math.hypot(dx,dy)-radius(Math.atan2(dy,dx)))<=66+margin;}
export function fillLoop(ctx,fill,stroke=null,width=1){loopPath(ctx);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
export function line(ctx,points,color,width=1,close=false){if(!points.length)return;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));if(close)ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
export function poly(ctx,points,fill,stroke=null,width=1){if(!points.length)return;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
export function circle(ctx,x,y,r,fill,stroke=null,width=1){ctx.beginPath();ctx.arc(x,y,Math.max(.01,r),0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
export function background(ctx,color='#202a30'){ctx.fillStyle=color;ctx.fillRect(0,0,W,H);}
export function shade(hex,factor=1,alpha=1){const h=parseInt(hex.replace('#',''),16);return`rgba(${Math.round(clamp((h>>16&255)*factor,0,255))},${Math.round(clamp((h>>8&255)*factor,0,255))},${Math.round(clamp((h&255)*factor,0,255))},${alpha})`;}
export function backdrop(ctx,{top='#28383f',bottom='#152129',glow='#466572',grain=0,seed=1}={}){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,top);g.addColorStop(1,bottom);background(ctx,g);if(glow){const r=ctx.createRadialGradient(CX,CY,50,CX,CY,700);r.addColorStop(0,shade(glow,1,.26));r.addColorStop(1,shade(glow,1,0));ctx.fillStyle=r;ctx.fillRect(0,0,W,H);}if(grain){ctx.save();ctx.globalAlpha=grain;for(let i=0;i<1300;i++){ctx.fillStyle=i%2?'#fff':'#000';ctx.fillRect(hash(i,seed)*W,hash(i+2000,seed)*H,1.5,1.5);}ctx.restore();}}
export function shadow(ctx,{y=768,width=300,opacity=.3}={}){ctx.save();ctx.translate(CX,y);ctx.scale(width,27);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(0,0,0,${opacity})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}
export function strokeLoop(ctx,color,width=2,v=0,start=0,end=TAU){line(ctx,Array.from({length:181},(_,i)=>loopPoint(mix(start,end,i/180),v)),color,width);}
export function ringPatch(ctx,a0,a1,v0=-1,v1=1,fill,stroke=null,width=1){const points=[];for(let i=0;i<=10;i++)points.push(loopPoint(mix(a0,a1,i/10),v1));for(let i=10;i>=0;i--)points.push(loopPoint(mix(a0,a1,i/10),v0));poly(ctx,points,fill,stroke,width);}
export function tube(ctx,{color='#89c5b4',segments=144,bands=16,time=0,roughness=0,metal=false}={}){for(let j=0;j<bands;j++){const v0=-1+2*j/bands,v1=-1+2*(j+1)/bands,v=(v0+v1)/2;for(let i=0;i<segments;i++){const a=(i+.5)/segments*TAU;const n=Math.sqrt(Math.max(0,1-v*v));let light=.40+.55*n+.18*(-Math.cos(a)*.65-Math.sin(a)*.7)*v;if(metal)light+=Math.pow(Math.max(0,n*.85-v*Math.sin(a+.4)*.5),22)*.55;light+=roughness*(hash(i+j*segments,19)-.5);ringPatch(ctx,i/segments*TAU,(i+1.015)/segments*TAU,v0,v1,shade(color,light));}}}
export const registrationLandmarks=[0,TAU/3,TAU*2/3].map(a=>loopPoint(a,1));
