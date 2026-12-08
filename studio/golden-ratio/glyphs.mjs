// Original geometric lettering: stroke paths, not a downloaded typeface.
const P={
 A:[[0,1,.5,0,1,1],[.2,.62,.8,.62]],B:[[0,1,0,0,.65,0,1,.2,.65,.48,0,.48],[.65,.48,1,.7,.85,1,0,1]],
 C:[[1,.08,.25,0,0,.25,0,.75,.25,1,1,.92]],D:[[0,1,0,0,.6,0,1,.28,1,.72,.6,1,0,1]],E:[[1,0,0,0,0,1,1,1],[0,.48,.8,.48]],
 F:[[1,0,0,0,0,1],[0,.48,.8,.48]],G:[[1,.12,.7,0,.25,0,0,.25,0,.75,.25,1,.75,1,1,.75,1,.52,.55,.52]],H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],
 I:[[.12,0,.88,0],[.5,0,.5,1],[.12,1,.88,1]],J:[[1,0,1,.76,.75,1,.25,1,0,.75]],K:[[0,0,0,1],[1,0,0,.58,1,1]],L:[[0,0,0,1,1,1]],
 M:[[0,1,0,0,.5,.55,1,0,1,1]],N:[[0,1,0,0,1,1,1,0]],O:[[.25,0,.75,0,1,.25,1,.75,.75,1,.25,1,0,.75,0,.25,.25,0]],
 P:[[0,1,0,0,.7,0,1,.22,1,.36,.7,.56,0,.56]],Q:[[.25,0,.75,0,1,.25,1,.75,.75,1,.25,1,0,.75,0,.25,.25,0],[.58,.65,1.1,1.12]],
 R:[[0,1,0,0,.7,0,1,.2,1,.35,.7,.55,0,.55],[.5,.55,1,1]],S:[[1,.1,.7,0,.25,0,0,.25,.22,.45,.78,.55,1,.75,.75,1,.25,1,0,.9]],
 T:[[0,0,1,0],[.5,0,.5,1]],U:[[0,0,0,.75,.25,1,.75,1,1,.75,1,0]],V:[[0,0,.5,1,1,0]],W:[[0,0,.2,1,.5,.5,.8,1,1,0]],X:[[0,0,1,1],[1,0,0,1]],Y:[[0,0,.5,.5,1,0],[.5,.5,.5,1]],Z:[[0,0,1,0,0,1,1,1]],
 '0':[[.2,0,.8,0,1,.25,1,.75,.8,1,.2,1,0,.75,0,.25,.2,0]],'1':[[.2,.18,.5,0,.5,1],[.12,1,.9,1]],'2':[[0,.15,.3,0,.7,0,1,.25,.8,.5,0,1,1,1]],'3':[[0,0,1,0,.55,.45,1,.65,1,.8,.75,1,0,1]],'4':[[.8,1,.8,0,0,.65,1,.65]],'5':[[1,0,0,0,0,.45,.75,.45,1,.65,1,.8,.75,1,0,1]],'6':[[.9,0,.3,0,0,.35,0,.75,.25,1,.75,1,1,.75,1,.55,.75,.4,0,.4]],'7':[[0,0,1,0,.3,1]],'8':[[.25,.5,0,.3,0,.2,.25,0,.75,0,1,.2,1,.3,.75,.5,.25,.5,0,.7,0,.8,.25,1,.75,1,1,.8,1,.7,.75,.5]],'9':[[1,.6,.25,.6,0,.4,0,.2,.25,0,.75,0,1,.25,1,.65,.7,1,.15,1]],
 '.':[[.45,.94,.55,.94]],':':[[.5,.25,.5,.3],[.5,.72,.5,.77]],'/':[[0,1,1,0]],'=':[[0,.34,1,.34],[0,.66,1,.66]],'-':[[0,.5,1,.5]],'+':[[0,.5,1,.5],[.5,0,.5,1]],
};
export function lettering(ctx,text,x,y,height,{color='#111',weight=.055,tracking=.25,width=.62,progress=1,align='left'}={}){
 const advances=[...text].map(ch=>(ch===' '?.55:ch==='.'?.35:1)+tracking),total=(advances.reduce((a,b)=>a+b,0)-tracking)*height*width;
 let at=x-(align==='center'?total/2:align==='right'?total:0);ctx.save();ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,height*weight);ctx.lineCap='square';ctx.lineJoin='round';
 for(let n=0;n<text.length;n++){const ch=text[n],paths=P[ch.toUpperCase()]||[];let q=Math.min(1,Math.max(0,progress*text.length-n));
  for(const pts of paths){ctx.beginPath();const segments=pts.length/2-1;for(let j=0;j<=segments;j++){const xx=at+pts[j*2]*height*width,yy=y+pts[j*2+1]*height;if(j===0)ctx.moveTo(xx,yy);else {const f=Math.min(1,Math.max(0,q*segments-(j-1)));if(f>0)ctx.lineTo(at+(pts[(j-1)*2]+(pts[j*2]-pts[(j-1)*2])*f)*height*width,y+(pts[(j-1)*2+1]+(pts[j*2+1]-pts[(j-1)*2+1])*f)*height);}}
  ctx.stroke();}at+=advances[n]*height*width;
 }ctx.restore();return total;
}
export function phi(ctx,x,y,size,{color='#111',weight=.09,angle=0}={}){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.strokeStyle=color;ctx.lineWidth=size*weight;ctx.lineCap='square';ctx.beginPath();ctx.ellipse(0,0,size*.34,size*.255,0,0,Math.PI*2);ctx.moveTo(0,-size*.5);ctx.lineTo(0,size*.5);ctx.stroke();ctx.restore();}
