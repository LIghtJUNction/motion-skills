/** Forty-five authored digital interpretations of the registered loop.
 * All fields and controls are dimensionless visual studies, not measured data.
 * Identity, masks and detail noise are evaluated from absolute/local time.
 */
import {createCanvas} from '@napi-rs/canvas';
import {W,H,CX,CY,TAU,clamp,mix,smooth,hash,radius,loopPoint,loopContour,loopPath,insideLoop,fillLoop,line,poly,circle,background,shade,backdrop,shadow,strokeLoop,ringPatch} from './core.mjs';

const groups=[
 ['cinematic-point-cloud',[
  ['pearl-samples','Pearl constellation','Persistent pearl instances sample the loop with spherical diffuse and moving specular light.'],
  ['prismatic-chips','Prismatic chips','Individually oriented triangular glass chips reveal the contour through finite mesh samples.'],
  ['survey-net','Survey constellation','A sparse connected sample net retains its rest geometry while a scan lights nodes in order.'],
  ['combed-streaks','Combed light','Persistent elongated splats follow the local tangent, with bounded coherent orientation travel.'],
  ['velvet-density','Velvet density','Layered translucent elliptical splats accumulate into a soft density volume.']]],
 ['spatial-interface-motion',[
  ['acetate-laminae','Acetate laminae','Transparent contour planes separate in depth around a registered front face.'],
  ['hinged-glass','Hinged glass','Radial interface sectors hinge locally while their attachment edges stay registered.'],
  ['tile-cascade','Tile cascade','Clipped content tiles rise and settle in a coherent depth wave, maintaining logical membership.'],
  ['copper-strata','Copper strata','A dense stack of engraved contour slices exposes front-to-back hierarchy.'],
  ['prism-cross-sections','Prism cross sections','Translucent radial sections turn through a bounded local orientation in a common group.']]],
 ['abstract-field-sculpture',[
  ['mercury-shell','Mercury shell','An analytic continuous tube surface carries a changing reflection environment, with fixed contour.'],
  ['isoline-fan','Isoline fan','Nested field level sets create a continuous striated sculpture without implying transport.'],
  ['prismatic-gel','Prismatic gel','An opaque authored optical treatment combines transmitted-looking bands and a continuous specular shell.'],
  ['cellular-foam','Cellular foam','Coherent dimensional cells overlap within the fixed loop boundary as a density construction.'],
  ['interference-ribbon','Interference ribbon','Two analytic wave families shape a braided continuous interference relief.']]],
 ['pixel-world-cinema',[
  ['voxel-foundry','Voxel foundry','Integer-grid blocks have independently shaded top and side faces and stepped depth motion.'],
  ['four-tone-dither','Four-tone dither','A fixed logical raster builds the loop from a deliberate four-color Bayer pattern.'],
  ['isometric-cubes','Isometric cubes','A discrete population of raised isometric cells preserves the screen-space loop silhouette.'],
  ['diode-matrix','Diode matrix','A stable screen grid of circular light cells reacts in quantized bands.'],
  ['circuit-sprite','Circuit sprite','A compact sprite grid contains connected pixel routes and a stepped moving activation head.']]],
 ['retro-broadcast-design',[
  ['riso-sunprint','Riso sunprint','Offset ink plates, radial studio rays and stable paper grain form a print-era broadcast image.'],
  ['airbrush-studio','Airbrush studio','A clean airbrushed shell sits over an animated pastel studio burst with bounded sparkle.'],
  ['phosphor-signal','Phosphor signal','A clean loop is sampled into three-channel phosphor columns with restrained scan structure.'],
  ['halftone-cutout','Halftone cutout','Hard-edged cutout registration, halftone coverage and a moving accent ray create a graphic collage.'],
  ['vector-broadcast','Vector broadcast','A scanning vector contour retains ordered phosphor persistence inside a rounded display aperture.']]],
 ['reactive-icon-field',[
  ['domino-acknowledgement','Domino acknowledgement','A local origin triggers a bounded directed sequence of hinged modules around the loop.'],
  ['pinfield-response','Pinfield response','A stable pin population responds after distance-based delay from one visible trigger.'],
  ['flip-tile-wave','Flip tile wave','A coherent event crosses a tile field, changing orientation as well as fill while retaining position.'],
  ['boundary-pulse','Boundary pulse','A selected contour carries finite traveling edge feedback while its logical silhouette stays fixed.'],
  ['chevron-relay','Chevron relay','A single activation advances through original directional symbols on a defined closed route.']]],
 ['figure-ground-inversion',[
  ['diagonal-complement','Diagonal complement','One moving diagonal field region and the loop mask share coordinates with complementary polarity.'],
  ['ribbon-complement','Ribbon complement','Broad parallel field ribbons move behind and through a complementary subject mask.'],
  ['orbital-complement','Orbital complement','Offset circular fields cross the loop and invert only the intersecting subject area.'],
  ['checker-complement','Checker complement','A coarse geometric field shifts continuously while the registered loop holds complementary coverage.'],
  ['tidal-complement','Tidal complement','A small number of continuous curved regions pass through a fixed two-tone silhouette.']]],
 ['layered-mask-reveal',[
  ['radial-shutters','Radial shutters','Independent opaque radial shutters reveal an attached engraved underlayer through the loop aperture.'],
  ['venetian-aperture','Venetian aperture','A row of moving backing strips reveals a coherent prismatic underlayer without moving the aperture.'],
  ['foil-peel','Foil peel','One separation edge controls both exposed core coverage and a curled reflective foreground.'],
  ['deep-cutaway','Deep cutaway','Nested apertures expose depth-separated interiors with one moving outer gate.'],
  ['mosaic-mattes','Mosaic mattes','Staggered geometric coverage opens cells onto a shared continuous underlayer.']]],
 ['field-flow-overlay',[
  ['tangent-streams','Tangent streams','Persistent analytic tracers advect along a bounded ring domain with visible tangent direction.'],
  ['scalar-terraces','Scalar terraces','A fixed-range analytic scalar is shown as stepped color terraces on a registered surface.'],
  ['wavefront-basin','Wavefront basin','Coherent scalar wavefront contours move through a clipped ring domain.'],
  ['needle-domain','Needle domain','A stable vector sampling lattice turns according to one dimensionless analytic vector field.'],
  ['charged-orbits','Charged orbits','Deterministic particles follow prescribed annular orbits with histories sampled from the same clock.']]],
];
export const LOOKS=groups.flatMap(([family,looks])=>looks.map(([id,label,construction],variant)=>({id:`digital-${id}`,family,variant,label,construction,skills:[family]})));

const dark={top:'#27353c',bottom:'#172329',glow:'#37636b'};
const cache=new Map();
function cached(key,fn){if(!cache.has(key))cache.set(key,fn());return cache.get(key);}
function gradient(ctx,x0,y0,x1,y1,stops){const g=ctx.createLinearGradient(x0,y0,x1,y1);stops.forEach(([at,c])=>g.addColorStop(at,c));return g;}
function rounded(ctx,x,y,w,h,r,fill,stroke=null,lw=1){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
function clipped(ctx,fn){ctx.save();loopPath(ctx);ctx.clip();fn();ctx.restore();}
function grain(ctx,seed=22,opacity=.12,count=1800){ctx.save();ctx.globalAlpha=opacity;for(let i=0;i<count;i++){ctx.fillStyle=i%3?'#e7e3cc':'#10181d';ctx.fillRect(hash(i,seed)*W,hash(i+2000,seed)*H,1.4,1.4);}ctx.restore();}
function star(ctx,x,y,r,color,angle=0){const p=[];for(let i=0;i<8;i++){const a=angle+i*TAU/8,rr=i%2?r*.16:r;p.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr]);}poly(ctx,p,color);}
function bead(ctx,x,y,r,color,shine=.8){const g=ctx.createRadialGradient(x-r*.35,y-r*.42,.2,x,y,r);g.addColorStop(0,shade(color,1.38));g.addColorStop(.35,shade(color,1.05));g.addColorStop(1,shade(color,.32));circle(ctx,x,y,r,g);if(r>4)circle(ctx,x-r*.25,y-r*.3,r*.15,`rgba(255,255,255,${shine})`);}
function ringGrid(step=17){return cached(`grid:${step}`,()=>{const a=[];for(let y=100;y<800;y+=step)for(let x=400;x<1200;x+=step)if(insideLoop(x,y,-1)){const angle=Math.atan2(y-CY,(x-CX)/1.08);a.push({x,y,a:angle,id:a.length,v:(Math.hypot((x-CX)/1.08,y-CY)-radius(angle))/66});}return a;});}
function sampleSet(n=1800){return cached(`samples:${n}`,()=>Array.from({length:n},(_,i)=>{const a=hash(i,21)*TAU,v=hash(i,44)*1.94-.97;return{id:i,a,v,p:loopPoint(a,v),z:hash(i,76)*2-1,r:hash(i,19)};}));}
function surface(ctx,mode,time){
 const size=480,x0=385,y0=35,span=830;
 const data=cached('surface-data',()=>{const s=createCanvas(size,size),c=s.getContext('2d'),im=c.createImageData(size,size),samples=[];for(let y=0;y<size;y++)for(let x=0;x<size;x++){const X=x0+(x+.5)/size*span,Y=y0+(y+.5)/size*span;const dx=(X-CX)/1.08,dy=Y-CY,a=Math.atan2(dy,dx),v=(Math.hypot(dx,dy)-radius(a))/66;if(Math.abs(v)<=1){const n=Math.sqrt(Math.max(0,1-v*v));samples.push({i:(y*size+x)*4,a,v,n,x:X,y:Y});}}return{s,c,im,samples};});
 const d=data.im.data;d.fill(0);
 for(const p of data.samples){let r,g,b;const nx=Math.cos(p.a)*p.v,ny=Math.sin(p.a)*p.v,nz=p.n;
  if(mode===0){const env=.5+.5*Math.sin(ny*5+nx*2.5+time*.55);const strip=Math.pow(Math.max(0,Math.cos(ny*2.1+nx*.5+time*.3)),18);const val=.12+.58*env+.52*strip;const cool=.5+.5*Math.sin(p.a+time*.3);r=191*val+21*cool;g=216*val+17;b=227*val+23;}
  else if(mode===1){const wave=Math.sin(p.a*5+p.v*8-time*.9);const rim=Math.pow(1-p.n,2);const env=.5+.5*Math.sin(p.v*3.4+Math.sin(p.a*2+time*.3));const spec=Math.pow(Math.max(0,nz*.8-nx*.35-ny*.35),22);r=35+env*80+spec*100+rim*30;g=66+(1-env)*125+spec*96;b=151+wave*42+spec*84;}
  else if(mode===3){const light=.45+.48*Math.max(0,nz*.77-nx*.35-ny*.45);const spec=Math.pow(Math.max(0,nz*.8-nx*.3-ny*.4),8);const wash=.5+.5*Math.sin(p.a+time*.5);r=216*light+42*spec;g=128*light+48*spec+12*wash;b=140*light+55*spec+17*(1-wash);}
  else {const wave=Math.sin(p.a*12+p.v*8+time*1.6)*Math.cos(p.a*7-p.v*10-time*.4);const val=.45+.4*p.n+wave*.14;const spec=Math.pow(Math.max(0,nz*.82-nx*.3-ny*.3),12);r=210*val+spec*26;g=121*val+spec*32;b=72*val+spec*22;}
  d[p.i]=clamp(r,0,255);d[p.i+1]=clamp(g,0,255);d[p.i+2]=clamp(b,0,255);d[p.i+3]=Math.round(clamp((1-Math.abs(p.v))*20)*255);
 }
 data.c.putImageData(data.im,0,0);ctx.drawImage(data.s,x0,y0,span,span);
}

function pointCloud(ctx,v,t,u){
 if(v===0){backdrop(ctx,{top:'#3d343d',bottom:'#29222f',glow:'#806779'});shadow(ctx,{opacity:.3});clipped(ctx,()=>{for(const s of sampleSet(850)){const move=Math.sin(s.a*3+t*.9)*s.z*2.8,p=s.p;const r=5.5+s.r*7.5;bead(ctx,p[0]+move,p[1]+s.z*2,r,s.id%8===0?'#cc8f9e':'#c4d2d4',.55);}}) }
 if(v===1){backdrop(ctx,{top:'#455057',bottom:'#2c353d',glow:'#b68e72'});shadow(ctx);for(const s of sampleSet(680)){const p=s.p,a=s.a*.3+s.r*TAU+Math.sin(t*.8+s.a)*.12,r=5+s.r*8;const pts=[0,1,2].map(k=>[p[0]+Math.cos(a+k*TAU/3)*r,p[1]+Math.sin(a+k*TAU/3)*r*.85]);poly(ctx,pts,['#ffac78','#f0cf9c','#7a969e','#c9e0dc'][s.id%4],shade('#f0e4d5',1,.5),.7);}}
 if(v===2){backdrop(ctx,{top:'#1e3440',bottom:'#13232e',glow:'#2b5967'});const samples=sampleSet(600),edges=cached('net-edges',()=>samples.flatMap((s,i)=>samples.slice(i+1).map((q,j)=>({q,i:i+1+j,d:Math.hypot(s.p[0]-q.p[0],s.p[1]-q.p[1])})).filter(e=>e.d<51).sort((a,b)=>a.d-b.d).slice(0,3).map(e=>[s.p,e.q.p])));for(const e of edges)line(ctx,e,'rgba(126,174,185,.5)',1.15);for(let i=0;i<samples.length;i++){const s=samples[i],p=s.p;const active=Math.exp(-Math.pow((s.a/TAU-u)*8,2));circle(ctx,p[0],p[1],2.2+active*2.1,active>.35?'#efc78e':'#a1d0d9');}strokeLoop(ctx,'rgba(154,202,205,.25)',.7,1);strokeLoop(ctx,'rgba(154,202,205,.25)',.7,-1);}
 if(v===3){backdrop(ctx,{top:'#173844',bottom:'#14252e',glow:'#2c6776'});for(const s of sampleSet(1900)){const a=s.a+Math.sin(s.v*5+t)*.02,p=s.p,len=3+s.r*9;line(ctx,[[p[0]-Math.sin(a)*len,p[1]+Math.cos(a)*len],[p[0]+Math.sin(a)*len,p[1]-Math.cos(a)*len]],s.id%6===0?'#d1e1c4':shade('#71c1cd',.65+.5*s.r,.7),1.3+s.r);}}
 if(v===4){backdrop(ctx,{top:'#3f263c',bottom:'#211f31',glow:'#785271'});const ss=[...sampleSet(2300)].sort((a,b)=>a.z-b.z);ctx.save();ctx.globalCompositeOperation='screen';for(const s of ss){const p=s.p,r=3+s.r*7;ctx.save();ctx.translate(p[0]+Math.sin(s.a*4+t*.7)*2,p[1]);ctx.rotate(s.a+Math.PI/2);ctx.scale(1.8,.8);circle(ctx,0,0,r,shade(s.id%5?'#9a71b1':'#cb9c9d',.8+s.z*.15,.12));ctx.restore();}ctx.restore();}
}
function spatial(ctx,v,t,u){
 if(v===0){backdrop(ctx,{top:'#274247',bottom:'#152d35',glow:'#4b807c'});shadow(ctx);for(let k=5;k>=0;k--){const shift=k*(7+3*Math.sin(t*.8));ctx.save();ctx.translate(-shift,shift*.8);fillLoop(ctx,shade(['#8ed6c8','#80bed8','#e7e2be'][k%3],1,k===0?.22:.1),'rgba(188,229,224,.62)',1.3);strokeLoop(ctx,'rgba(205,240,236,.23)',.7,.3);ctx.restore();}for(let k=0;k<16;k++){const a=k/16*TAU,p=loopPoint(a,-.8),q=loopPoint(a,.8);line(ctx,[p,q],'rgba(219,247,230,.25)',1);}}
 if(v===1){backdrop(ctx,{top:'#313746',bottom:'#202735',glow:'#5d6c91'});shadow(ctx);fillLoop(ctx,'#273b50');for(let k=0;k<18;k++){const a=k/18*TAU,tilt=Math.sin(a*2-t*1.2)*.3;const ps=[loopPoint(a+.025,-1),loopPoint(a+.025,1),loopPoint(a+TAU/18-.025,1),loopPoint(a+TAU/18-.025,-1)];const anchor=loopPoint(a,0);const points=ps.map(([x,y])=>[x+(y-anchor[1])*tilt*.15,y-(x-anchor[0])*tilt*.55]);poly(ctx,points,gradient(ctx,anchor[0]-40,anchor[1]-70,anchor[0]+50,anchor[1]+70,[[0,'#b0c6d8'],[.45,'#506c8b'],[1,'#d8e6e0']]),'#d2e3e3',1);}}
 if(v===2){backdrop(ctx,{top:'#374644',bottom:'#263633',glow:'#7a9b7f'});for(const p of ringGrid(24)){const lift=6+10*(.5+.5*Math.sin(p.a*3-t*1.5));poly(ctx,[[p.x-10,p.y-10],[p.x+10,p.y-10],[p.x+10,p.y+10],[p.x-10,p.y+10]],'#284b49');poly(ctx,[[p.x+10,p.y-10-lift],[p.x+10,p.y+10-lift],[p.x+10,p.y+10],[p.x+10,p.y-10]],'#527e77');rounded(ctx,p.x-10,p.y-10-lift,20,20,2,gradient(ctx,p.x,p.y-12-lift,p.x+16,p.y+12-lift,[[0,'#d1d9bc'],[1,'#81a498']]),'#bdcdbb',.7);}}
 if(v===3){backdrop(ctx,{top:'#3e3935',bottom:'#282a2a',glow:'#877055'});shadow(ctx);for(let k=10;k>=0;k--){ctx.save();ctx.translate(-k*2.2,k*(2.1+Math.sin(t*.8)*.7));fillLoop(ctx,k===0?'#b59a6f':'#3e403d',k===0?'#e4c79e':'#917859',1.1);ctx.restore();}for(let k=0;k<38;k++)ringPatch(ctx,k/38*TAU,k/38*TAU+.012,-.85,.86,'#5f5746');}
 if(v===4){backdrop(ctx,{top:'#253b43',bottom:'#202331',glow:'#5e7693'});shadow(ctx);for(let k=0;k<72;k++){const a=k/72*TAU;const z=Math.sin(a*3+t*.7)*18,p=loopPoint(a,-.95),q=loopPoint(a,.95);poly(ctx,[[p[0],p[1]],[q[0],q[1]],[q[0]-14,q[1]+z+16],[p[0]-14,p[1]+z+16]],shade(['#d3c4ee','#9bc6c4','#efc78e'][k%3],.95+.2*Math.sin(a),.55),'rgba(207,230,234,.38)',.8);}strokeLoop(ctx,'#a7b8cd',1,-1);strokeLoop(ctx,'#b7d0d4',1,1);}
}
function abstract(ctx,v,t,u){
 if(v===0){backdrop(ctx,{top:'#33424a',bottom:'#202b30',glow:'#7c8b8b'});shadow(ctx,{opacity:.5});surface(ctx,0,t);}
 if(v===1){backdrop(ctx,{top:'#2d343c',bottom:'#1c2730',glow:'#60645e'});for(let j=0;j<33;j++){const v0=-1+j/16;const ps=[];for(let i=0;i<=210;i++){const a=i/210*TAU,p=loopPoint(a,v0);p[0]+=Math.cos(a)*Math.sin(a*5+t*.9+v0*3)*2.2*(1-v0*v0);p[1]+=Math.sin(a)*Math.sin(a*5+t*.9+v0*3)*2.2*(1-v0*v0);ps.push(p);}line(ctx,ps,shade(j%4===0?'#edc3aa':'#bba68f',.65+.3*Math.sqrt(1-v0*v0)),j%4===0?2.2:1.05);}}
 if(v===2){backdrop(ctx,{top:'#303445',bottom:'#232837',glow:'#53687b'});shadow(ctx);surface(ctx,1,t);clipped(ctx,()=>{for(let i=0;i<9;i++)line(ctx,[[400+i*110,100],[190+i*110,800]],'rgba(183,221,222,.11)',8);});strokeLoop(ctx,'rgba(199,217,245,.5)',1,1);}
 if(v===3){backdrop(ctx,{top:'#37443d',bottom:'#25312f',glow:'#879882'});shadow(ctx);fillLoop(ctx,'#526e60');clipped(ctx,()=>{for(const s of sampleSet(350)){const p=s.p,r=8+s.r*21;bead(ctx,p[0]+Math.sin(t+s.a)*2,p[1]+Math.cos(t+s.v)*2,r,s.id%9===0?'#b5bd8b':'#88a893',.5);}});strokeLoop(ctx,'rgba(199,215,173,.35)',2,1);}
 if(v===4){backdrop(ctx,{top:'#403432',bottom:'#292c30',glow:'#8d5e4e'});shadow(ctx);surface(ctx,2,t);clipped(ctx,()=>{for(let j=0;j<20;j++){const ps=[];for(let i=0;i<=180;i++){const a=i/180*TAU,v0=-.92+j/10+.06*Math.sin(a*12+t*1.6);ps.push(loopPoint(a,v0));}line(ctx,ps,'rgba(247,199,154,.24)',.8);}});}
}
function pixels(ctx,v,t,u){
 const tick=Math.floor(t*12);
 if(v===0){backdrop(ctx,{top:'#3b4244',bottom:'#252d31',glow:'#697574'});shadow(ctx);for(const p of ringGrid(18)){const z=3+Math.round((.5+.5*Math.sin(p.a*3+tick*.14))*9);poly(ctx,[[p.x-8,p.y-8],[p.x+8,p.y-8],[p.x+8,p.y+8],[p.x-8,p.y+8]],'#44575a');poly(ctx,[[p.x+8,p.y-8-z],[p.x+8,p.y+8-z],[p.x+8,p.y+8],[p.x+8,p.y-8]],'#4d6a6b');ctx.fillStyle=p.id%12===0?'#e9b285':'#bbc9c2';ctx.fillRect(p.x-8,p.y-8-z,16,16);ctx.fillStyle='#d7ded2';ctx.fillRect(p.x-8,p.y-8-z,16,2);}}
 if(v===1){background(ctx,'#393448');const step=8,bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];for(const p of ringGrid(step)){const value=(Math.sin(p.a*3+tick*.1)+p.v+2)/4,xx=Math.floor(p.x/step),yy=Math.floor(p.y/step),threshold=bayer[(xx%4)+(yy%4)*4]/16;ctx.fillStyle=value>threshold+.2?'#dccbb1':value>threshold-.15?'#bc91a7':'#6f637e';ctx.fillRect(p.x-4,p.y-4,8,8);}for(let i=0;i<70;i++){const x=hash(i,77)*1600,y=hash(i,88)*900;if(!insideLoop(x,y,70)){ctx.fillStyle='#62546b';ctx.fillRect(Math.floor(x/8)*8,Math.floor(y/8)*8,8,8);}}}
 if(v===2){backdrop(ctx,{top:'#243b49',bottom:'#202e38',glow:'#5e7c88'});shadow(ctx);for(const p of ringGrid(22)){const y=p.y-4,z=8+Math.floor((.5+.5*Math.sin(p.a*4+tick*.18))*7),r=11;poly(ctx,[[p.x-r,y],[p.x,y-r*.5],[p.x+r,y],[p.x,y+r*.5]],p.id%8===0?'#e8bb82':'#a9d2cd');poly(ctx,[[p.x-r,y],[p.x,y+r*.5],[p.x,y+r*.5+z],[p.x-r,y+z]],'#47737d');poly(ctx,[[p.x,y+r*.5],[p.x+r,y],[p.x+r,y+z],[p.x,y+r*.5+z]],'#669e9e');}}
 if(v===3){background(ctx,'#252e32');for(let y=110;y<800;y+=15)for(let x=440;x<1180;x+=15){const inside=insideLoop(x,y),phase=Math.atan2(y-CY,x-CX),q=.5+.5*Math.sin(phase*4+tick*.2);circle(ctx,x,y,5.2,inside?shade(q>.7?'#bce3ae':'#60aaa7',.5+.55*q):'#2c3a3c');if(inside&&q>.8)circle(ctx,x-1,y-1,1.4,'#d6efd2');}}
 if(v===4){background(ctx,'#253842');const step=10;for(const p of ringGrid(step)){const x=Math.round(p.x/step)*step,y=Math.round(p.y/step)*step;ctx.fillStyle=(Math.round(x/step)+Math.round(y/step))%4===0?'#79b6b1':'#395b67';ctx.fillRect(x-5,y-5,10,10);}for(let i=0;i<18;i++){const a=i/18*TAU,pp=loopPoint(a,-.8),q=loopPoint(a,.8);line(ctx,[[Math.round(pp[0]/10)*10,Math.round(pp[1]/10)*10],[Math.round(q[0]/10)*10,Math.round(pp[1]/10)*10],[Math.round(q[0]/10)*10,Math.round(q[1]/10)*10]],'#b5d2b2',3);const p=loopPoint(a+tick*.035,0);ctx.fillStyle='#efd197';ctx.fillRect(Math.round(p[0]/10)*10-5,Math.round(p[1]/10)*10-5,10,10);}}
}
function retro(ctx,v,t,u){
 if(v===0){background(ctx,'#bca78b');for(let i=0;i<28;i++){const a=i/28*TAU+.035*Math.sin(t*.5),a1=a+.045;poly(ctx,[[CX,CY],[CX+Math.cos(a)*1000,CY+Math.sin(a)*1000],[CX+Math.cos(a1)*1000,CY+Math.sin(a1)*1000]],i%2?'#af7867':'#b68e71');}ctx.save();ctx.translate(10,9);fillLoop(ctx,'#3a4e50');ctx.restore();fillLoop(ctx,'#d9c69b');ctx.save();ctx.translate(-5,2);strokeLoop(ctx,'#4d5a50',8,0);ctx.restore();for(let i=0;i<24;i++){const a=i/24*TAU;ringPatch(ctx,a,a+.045,-1,1,'#c29278');}grain(ctx,14,.22,3600);}
 if(v===1){backdrop(ctx,{top:'#4d3c57',bottom:'#2e3249',glow:'#8a7091'});for(let i=0;i<18;i++){const a=i/18*TAU+t*.025;poly(ctx,[[CX,CY],[CX+Math.cos(a)*1000,CY+Math.sin(a)*1000],[CX+Math.cos(a+.055)*1000,CY+Math.sin(a+.055)*1000]],'rgba(164,128,155,.08)');}shadow(ctx);surface(ctx,3,t);clipped(ctx,()=>{const g=gradient(ctx,400,100,1200,800,[[0,'rgba(244,170,173,.18)'],[.5,'rgba(139,172,235,.18)'],[1,'rgba(229,184,133,.2)']]);background(ctx,g);});for(let i=0;i<5;i++){const p=loopPoint(.3+i*1.1,.2+Math.sin(i)*.5);star(ctx,p[0],p[1],6+4*(.5+.5*Math.sin(t*1.3+i)),'#e7dfcf',.1);}}
 if(v===2){background(ctx,'#202c33');fillLoop(ctx,'#73969a');clipped(ctx,()=>{for(let x=410;x<1190;x+=9){ctx.fillStyle='rgba(191,101,111,.6)';ctx.fillRect(x,80,2,740);ctx.fillStyle='rgba(110,187,140,.68)';ctx.fillRect(x+3,80,2,740);ctx.fillStyle='rgba(106,155,212,.68)';ctx.fillRect(x+6,80,2,740);}for(let y=80;y<820;y+=5){ctx.fillStyle='rgba(7,22,27,.48)';ctx.fillRect(400,y,800,2);}ctx.fillStyle='rgba(218,227,201,.13)';ctx.fillRect(390,150+((t*.7)%1)*520,820,58);});rounded(ctx,360,55,880,790,90,null,'rgba(139,174,172,.11)',2);}
 if(v===3){background(ctx,'#b7aaa0');poly(ctx,[[60,690],[1300,60],[1540,220],[330,860]],'#8e5c62');ctx.save();ctx.translate(12,13);fillLoop(ctx,'#393c41');ctx.restore();fillLoop(ctx,'#e4c99b');clipped(ctx,()=>{for(let y=100;y<800;y+=11)for(let x=420;x<1200;x+=11){const n=.5+.5*Math.sin(x*.011+y*.005+t*.4);circle(ctx,x,y,1+n*2.6,'#704e4d');}poly(ctx,[[400,200+u*130],[1220,500+u*130],[1220,530+u*130],[400,230+u*130]],'#be805f');});grain(ctx,42,.17,2200);}
 if(v===4){background(ctx,'#202e30');rounded(ctx,330,45,940,810,100,'#233735','#415550',2);for(let j=0;j<14;j++){const v0=-1+j/6.5;strokeLoop(ctx,shade('#b0d1a1',.7+.3*(j/14)),1.65,v0);}for(let j=0;j<4;j++)strokeLoop(ctx,shade('#d2d8b2',1,.5-j*.1),2.2,0,(t*.7)%TAU-j*.09,(t*.7)%TAU+.5-j*.09);for(let y=65;y<835;y+=6){ctx.fillStyle='rgba(18,35,34,.32)';ctx.fillRect(355,y,890,2);}star(ctx,loopPoint((t*.7)%TAU,0)[0],loopPoint((t*.7)%TAU,0)[1],7,'#dbe3b8');}
}
function reactive(ctx,v,t,u){
 const elapsed=.12+u*1.1;
 if(v===0){backdrop(ctx,{top:'#374742',bottom:'#233832',glow:'#738e65'});fillLoop(ctx,'#2b4d43');for(let i=0;i<54;i++){const a=i/54*TAU,p=loopPoint(a,0),age=elapsed-i/54*.9,q=clamp(age/.11),rise=Math.sin(Math.PI*q)*10;ctx.save();ctx.translate(p[0],p[1]-rise);ctx.rotate(a);rounded(ctx,-21,-8,42,16,4,age>0?'#c0cfa0':'#608a77','#bac9a1',.7);ctx.restore();}const p=loopPoint(0,0);circle(ctx,p[0],p[1],8,'#efd8a1');}
 if(v===1){backdrop(ctx,{top:'#263f44',bottom:'#1a2e36',glow:'#497e7c'});const origin=loopPoint(-.7,0);for(const p of ringGrid(19)){const d=Math.hypot(p.x-origin[0],p.y-origin[1]),age=elapsed-d/650,q=age>=0&&age<.4?Math.sin(Math.PI*age/.4):0;circle(ctx,p.x,p.y,4.2+q*3.8,q>.2?'#d4dbb1':'#619f9f');line(ctx,[[p.x,p.y+5],[p.x,p.y+10+q*7]],'#365c64',2);}circle(ctx,origin[0],origin[1],11,'#ebcb94');circle(ctx,origin[0],origin[1],4,'#324c50');}
 if(v===2){backdrop(ctx,{top:'#3b3b45',bottom:'#292d38',glow:'#80798a'});for(const p of ringGrid(25)){const age=elapsed-(p.x-440)/800*.9,flip=age<=0?0:age>=.35?Math.PI:Math.PI*smooth(age/.35);const sx=Math.max(.13,Math.abs(Math.cos(flip)));ctx.save();ctx.translate(p.x,p.y);ctx.scale(sx,1);rounded(ctx,-10,-10,20,20,2,age>.17?'#d8bf9b':'#9b8fa6','#e3d3b7',.7);if(age>.17)line(ctx,[[-4,0],[4,0]],'#7d675f',2);ctx.restore();}}
 if(v===3){backdrop(ctx,{top:'#2f3e4a',bottom:'#202c39',glow:'#486f8e'});fillLoop(ctx,'#4d718a');strokeLoop(ctx,'#accbd1',2.8,1);strokeLoop(ctx,'#90b4c7',2.3,-1);for(let j=0;j<9;j++)strokeLoop(ctx,shade('#9bbdd1',.85+j*.025),2,-1+j*.25);const head=elapsed*TAU*.85;for(let j=0;j<14;j++){const a=head-j*.035;ringPatch(ctx,a,a+.025,-.9,.9,shade('#c8dcb9',1,(1-j/14)*.7));}const p=loopPoint(0,0);circle(ctx,p[0],p[1],9,'#d7cd9e');circle(ctx,p[0],p[1],3,'#2e4860');}
 if(v===4){backdrop(ctx,{top:'#3d3932',bottom:'#2c3030',glow:'#7a7056'});for(let i=0;i<64;i++){const a=i/64*TAU,p=loopPoint(a,0),q=elapsed-i/64*.9;ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(a+Math.PI/2);const active=q>0&&q<.25;poly(ctx,[[-8,-24],[5,-24],[15,0],[5,24],[-8,24],[2,0]],active?'#f1d59e':q>0?'#b9a783':'#6e756b');ctx.restore();}strokeLoop(ctx,'#646e66',1,-1);strokeLoop(ctx,'#646e66',1,1);}
}
function fieldRegions(ctx,v,t,fill){ctx.fillStyle=fill;
 if(v===0){const shift=120*Math.sin(t*.6);poly(ctx,[[CX-200+shift,0],[W,0],[W,H],[CX+200+shift,H]],fill);}
 if(v===1){ctx.save();ctx.translate(CX,CY);ctx.rotate(-.38);for(let i=-5;i<6;i++){ctx.fillRect(-1600,i*145+24*Math.sin(t*.6),3200,65);}ctx.restore();}
 if(v===2){const x=CX-130+Math.sin(t*.5)*45,y=CY-20;for(let k=5;k>=0;k--){ctx.beginPath();ctx.arc(x,y,95+k*116,0,TAU);ctx.fillStyle=k%2?fill:'#293b3f';ctx.fill();}}
 if(v===3){const shift=Math.sin(t*.6)*36;ctx.save();ctx.translate(CX+shift,CY);ctx.rotate(.16);for(let y=-6;y<6;y++)for(let x=-7;x<7;x++)if((x+y)%2===0)ctx.fillRect(x*180,y*180,180,180);ctx.restore();}
 if(v===4){for(let k=-2;k<4;k++){ctx.beginPath();for(let x=-20;x<=1620;x+=12){const y=k*240+220+Math.sin(x*.004+t*.55+k)*92;x===-20?ctx.moveTo(x,y):ctx.lineTo(x,y);}for(let x=1620;x>=-20;x-=12){const y=k*240+340+Math.sin(x*.004+t*.55+k)*92;ctx.lineTo(x,y);}ctx.closePath();ctx.fill();}}
}
function inversion(ctx,v,t,u){
 const darkC='#293b3f',lightC=['#c7b693','#bfb4a1','#b9c7a6','#c0b29b','#bac1ac'][v];background(ctx,darkC);fieldRegions(ctx,v,t,lightC);fillLoop(ctx,lightC);ctx.save();loopPath(ctx);ctx.clip();if(v===2){const x=CX-130+Math.sin(t*.5)*45,y=CY-20;for(let k=5;k>=0;k--){circle(ctx,x,y,95+k*116,k%2?darkC:lightC);}}else fieldRegions(ctx,v,t,darkC);ctx.restore();strokeLoop(ctx,'rgba(37,49,50,.34)',1.1,1);strokeLoop(ctx,'rgba(37,49,50,.34)',1.1,-1);
}
function engravedUnderlayer(ctx,t){const g=gradient(ctx,450,150,1150,750,[[0,'#b9d4ca'],[.3,'#548b9a'],[.65,'#dcc594'],[1,'#567d87']]);fillLoop(ctx,g);clipped(ctx,()=>{for(let j=0;j<17;j++)strokeLoop(ctx,j%3?'rgba(26,63,73,.4)':'rgba(234,232,201,.55)',j%3?1:2,-.95+j*.12);for(let j=0;j<48;j++){const a=j/48*TAU;line(ctx,[loopPoint(a,-1),loopPoint(a,1)],'rgba(18,62,69,.18)',1);}const p=loopPoint(t*.5,0);circle(ctx,p[0],p[1],15,'rgba(239,222,182,.7)');});}
function masks(ctx,v,t,u){
 if(v===0){backdrop(ctx,{top:'#39423f',bottom:'#273230',glow:'#767f65'});shadow(ctx);engravedUnderlayer(ctx,t);for(let i=0;i<20;i++){const a=i/20*TAU,open=.22+.6*smooth(clamp((u-i*.012)*1.1)),delta=TAU/20*(1-open);ringPatch(ctx,a,a+delta,-1,1,'#45594e','#849982',.9);const p=loopPoint(a+delta,0);line(ctx,[loopPoint(a+delta,-1),loopPoint(a+delta,1)],'#c2c6a1',1.5);}}
 if(v===1){backdrop(ctx,{top:'#303e4b',bottom:'#222c39',glow:'#667489'});engravedUnderlayer(ctx,t);clipped(ctx,()=>{for(let y=100;y<810;y+=42){const phase=(y-100)/710,open=10+25*(.5+.5*Math.sin(phase*3+u*2));ctx.fillStyle='#2a4358';ctx.fillRect(400,y,800,42-open);ctx.fillStyle='#91a9b4';ctx.fillRect(400,y+42-open-2,800,2);}});}
 if(v===2){backdrop(ctx,{top:'#433c38',bottom:'#2c3030',glow:'#8c7761'});fillLoop(ctx,'#ad805a');clipped(ctx,()=>{for(const p of ringGrid(13))circle(ctx,p.x,p.y,2.4,'#d1aa73');});const boundary=.8+u*3.8;ringPatch(ctx,boundary,TAU,-1,1,gradient(ctx,430,170,1100,730,[[0,'#d7c8a7'],[.45,'#656d69'],[.65,'#bdbda4'],[1,'#eee0b8']]),'#bbab8b',1);const p=loopPoint(boundary,-1),q=loopPoint(boundary,1),n=[Math.sin(boundary)*31,-Math.cos(boundary)*31];poly(ctx,[p,q,[q[0]+n[0],q[1]+n[1]],[p[0]+n[0]*.7,p[1]+n[1]*.7]],gradient(ctx,p[0],p[1],q[0],q[1],[[0,'#343d3b'],[.35,'#bdb7a0'],[.7,'#eee2bf'],[1,'#817e6d']]));}
 if(v===3){backdrop(ctx,{top:'#354850',bottom:'#21343f',glow:'#557c8c'});shadow(ctx);for(let k=0;k<=8;k++){ctx.save();ctx.translate(k*1.6,k*3);loopPath(ctx,{outer:1-k*.085,inner:-1+k*.085});ctx.fillStyle=['#37596a','#4a7687','#75a2ac','#abc9c4'][Math.floor(k/3)%4];ctx.fill();ctx.strokeStyle='rgba(12,39,51,.5)';ctx.lineWidth=2;ctx.stroke();ctx.restore();}clipped(ctx,()=>{const x=480+u*510;poly(ctx,[[x-100,70],[x+140,70],[x-80,830],[x-320,830]],'#a6b2a2');line(ctx,[[x+140,70],[x-80,830]],'#d8d3b5',3);});}
 if(v===4){backdrop(ctx,{top:'#35413c',bottom:'#25332e',glow:'#6a8b74'});engravedUnderlayer(ctx,t);clipped(ctx,()=>{for(let y=100;y<800;y+=42)for(let x=420;x<1200;x+=42){const age=u*1.15-hash(x+y,77)*.7,s=42*(1-.85*smooth(age/.5));rounded(ctx,x+(42-s)/2,y+(42-s)/2,s,s,3,'#415d4c','#759b78',1);}});}
}
function flow(ctx,v,t,u){
 if(v===0){backdrop(ctx,{top:'#253d49',bottom:'#192b35',glow:'#3c7181'});fillLoop(ctx,'#244e60');for(let j=0;j<18;j++){const v0=-.94+j*.11;strokeLoop(ctx,shade('#6698a4',.65+.3*Math.sin(j)),.8,v0);}for(let i=0;i<260;i++){const v0=hash(i,33)*1.85-.925,a=(hash(i,74)*TAU+t*(.3+.2*(1-v0*v0)))%TAU;const ps=[];for(let j=0;j<7;j++)ps.push(loopPoint(a-j*.012,v0));line(ctx,ps,i%9===0?'#ddcd98':'#9ac5c2',1.5);} }
 if(v===1){backdrop(ctx,{top:'#373f3f',bottom:'#26312f',glow:'#7f8b6a'});for(let i=0;i<160;i++){const a=i/160*TAU;for(let j=0;j<14;j++){const v0=-1+j/7,s=.5+.5*Math.sin(a*3+v0*4-t*.7);const colors=['#4d6b65','#6d8a76','#92a68a','#bbc29b','#d3caa1'];ringPatch(ctx,a,a+TAU/160+.001,v0,v0+1/7,colors[Math.min(4,Math.floor(s*5))]);}}for(let j=0;j<13;j++){const ps=[];for(let i=0;i<=160;i++){const a=i/160*TAU,v0=-.9+j*.15+.035*Math.sin(a*3-t*.7);ps.push(loopPoint(a,v0));}line(ctx,ps,'rgba(34,63,55,.28)',.9);}}
 if(v===2){backdrop(ctx,{top:'#223d4d',bottom:'#172b38',glow:'#3d6d85'});fillLoop(ctx,'#264f65');clipped(ctx,()=>{for(let j=0;j<35;j++){const r=j*21+((t*22)%21);ctx.beginPath();ctx.ellipse(674,320,r,r*.87,.3,0,TAU);ctx.strokeStyle=j%4===0?'#a2c1c1':'#56849b';ctx.lineWidth=j%4===0?2.2:1.1;ctx.stroke();}});strokeLoop(ctx,'#77a4b0',1.2,-1);strokeLoop(ctx,'#77a4b0',1.2,1);}
 if(v===3){backdrop(ctx,{top:'#343c39',bottom:'#222f2f',glow:'#6e8575'});for(const p of ringGrid(19)){const a=p.a+Math.PI/2+.42*Math.sin(p.v*3+t*.7),len=7.5+2*Math.sin(p.a*3+p.v*2-t*.4),dx=Math.cos(a)*len,dy=Math.sin(a)*len;line(ctx,[[p.x-dx,p.y-dy],[p.x+dx,p.y+dy]],p.v>0?'#ded9b2':'#9acbbc',2);poly(ctx,[[p.x+dx,p.y+dy],[p.x+dx-Math.cos(a-.6)*4,p.y+dy-Math.sin(a-.6)*4],[p.x+dx-Math.cos(a+.6)*4,p.y+dy-Math.sin(a+.6)*4]],p.v>0?'#ded9b2':'#9acbbc');}}
 if(v===4){backdrop(ctx,{top:'#31394b',bottom:'#212a3c',glow:'#566b94'});fillLoop(ctx,'#345871');strokeLoop(ctx,'#80adbd',2.5,1);strokeLoop(ctx,'#91b7c3',2.1,-1);for(let j=0;j<7;j++)strokeLoop(ctx,'rgba(148,183,206,.48)',1.1,-.9+j*.3);for(let i=0;i<160;i++){const v0=hash(i,55)*1.8-.9,speed=.25+.2*(1-v0*v0),a=hash(i,42)*TAU+t*speed;const p=loopPoint(a,v0),ps=[];for(let j=0;j<9;j++)ps.push(loopPoint(a-j*.013,v0));line(ctx,ps,shade(i%7?'#bddde5':'#edccb3',1,.76),2.2);circle(ctx,p[0],p[1],3.2,i%7?'#d2e8e6':'#f2d3b1');}}
}
const dispatch={'cinematic-point-cloud':pointCloud,'spatial-interface-motion':spatial,'abstract-field-sculpture':abstract,'pixel-world-cinema':pixels,'retro-broadcast-design':retro,'reactive-icon-field':reactive,'figure-ground-inversion':inversion,'layered-mask-reveal':masks,'field-flow-overlay':flow};
export function draw(ctx,look,clock={}){const t=Number.isFinite(clock.t)?clock.t:0,u=clamp(clock.u??.5);ctx.save();ctx.lineJoin='round';ctx.lineCap='round';const render=dispatch[look.family];if(!render)throw new Error(`Unknown digital family ${look.family}`);render(ctx,look.variant,t,u);ctx.restore();}
