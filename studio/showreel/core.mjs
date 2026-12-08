export const W=1600,H=900,TAU=Math.PI*2;
export const C={paper:'#f3f0e8',ink:'#171819',blue:'#2146eb',red:'#ef4c2d',pale:'#d7def7'};
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,u)=>a+(b-a)*u;
export const ease=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10);};
export const ramp=(t,a,b)=>ease((t-a)/(b-a));
export function bg(ctx,color=C.paper){ctx.fillStyle=color;ctx.fillRect(0,0,W,H);}
export function line(ctx,p,color=C.ink,width=2,close=false){if(!p.length)return;ctx.beginPath();for(let i=0;i<p.length;i++)i?ctx.lineTo(...p[i]):ctx.moveTo(...p[i]);if(close)ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='butt';ctx.lineJoin='round';ctx.stroke();}
export function poly(ctx,p,color){ctx.beginPath();for(let i=0;i<p.length;i++)i?ctx.lineTo(...p[i]):ctx.moveTo(...p[i]);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
export function circle(ctx,x,y,r,color){ctx.beginPath();ctx.arc(x,y,Math.max(.01,r),0,TAU);ctx.fillStyle=color;ctx.fill();}
export const length=p=>p.slice(1).reduce((s,b,i)=>s+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
export function trim(p,u){let left=length(p)*clamp(u);const out=[p[0]];for(let i=1;i<p.length;i++){const d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(left>=d){out.push(p[i]);left-=d;}else{out.push([mix(p[i-1][0],p[i][0],left/d),mix(p[i-1][1],p[i][1],left/d)]);break;}}return out;}
export function strokeReveal(ctx,p,u,color,width){line(ctx,trim(p,u),color,width);}
export function withClip(ctx,x,y,w,h,fn){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();fn();ctx.restore();}
export function bandPath({bend=1,cx=800,cy=450,rx=310,ry=235,phase=-Math.PI*.7,n=240}={}){
 // Integrate a gradually turning tangent. A linear point morph would pinch the counter.
 const b=clamp(bend),theta=TAU*b,L=mix(900,TAU*rx,b),r=theta<1e-5?0:L/theta;
 const average=theta<1e-5?1:Math.sin(theta/2)/(theta/2),rot=(phase+Math.PI/2)*b;
 return Array.from({length:n+1},(_,i)=>{const s=i/n;let x,y;if(theta<1e-5){x=900*(s-.5);y=0;}else{x=r*Math.sin((s-.5)*theta);y=(ry/rx)*r*(Math.cos((s-.5)*theta)-average);}return[cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)];});
}
export function serpentine({u=1,cx=800,cy=450,width=1000,height=230,n=220,phase=0}={}){return Array.from({length:n+1},(_,i)=>{const s=i/n;return[cx+(s-.5)*width,cy+Math.sin((s*2-1)*Math.PI+phase)*height*u];});}
