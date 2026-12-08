/** Forty authored illustrations: one invariant, different construction mechanisms.
 * No shot depicts captured UI, physical measurements, or biological observations.
 * Coordinates are illustrative design pixels; the master loop is the shared subject.
 */
import {createCanvas} from '@napi-rs/canvas';
import {W,H,CX,CY,TAU,clamp,mix,smooth,hash,loopPoint,loopPath,loopContour,insideLoop,
  fillLoop,line,poly,circle,background,backdrop,shade,shadow,strokeLoop,ringPatch,tube} from './core.mjs';

const definitions=[
 ['archival-schematic',[
  ['radial-truss','Radial truss','A continuous annular truss is drawn from paired rails, radial joints and diagonal load paths.'],
  ['engraved-section','Engraved section','A copperplate section uses material-bound diagonal hatching, a cut edge and moving construction dividers.'],
  ['acetate-stack','Acetate stack','Five translucent sectional plates retain registration while an active rib connects their depths.'],
  ['lathe-blueprint','Lathe blueprint','A polar wire volume is reconstructed from longitudinal rails and cross-sectional hoops.'],
  ['cam-linkage','Cam linkage','Hinged rods follow persistent pivots around the loop while paired followers traverse constrained radial slots.']]],
 ['continuous-terrain-flight',[
  ['tidal-atoll','Tidal atoll','An annular island has persistent shore terraces, reef shelves and moving shallow-water currents.'],
  ['alpine-cirque','Alpine cirque','Faceted alpine ridges and snow caps occupy fixed radial sectors while a low cloud layer moves in front.'],
  ['dune-basin','Dune basin','Sand ridges share one coherent radial terrain field; near ripples drift in parallax against stable crests.'],
  ['city-orbit','City orbit','An urban ring uses persistent extruded building cells and a travelling transit path.'],
  ['canopy-rim','Canopy rim','A forested plateau keeps trunks, layered crowns, a bridge and a foreground canopy in stable world coordinates.']]],
 ['scientific-macro-cinema',[
  ['membrane-mosaic','Membrane mosaic','A fictional cellular material uses persistent packed membrane units with a shared contractile wave.'],
  ['mineral-growth','Mineral growth','A specimen-like ring is built from faceted crystals with stable growth axes and moving highlights.'],
  ['open-cell-foam','Open-cell foam','A porous material contains fixed voids and load-bearing struts; a contact wave bends only their surfaces.'],
  ['lamellar-opal','Lamellar opal','Nested iridescent lamellae create a layered macro surface rather than a smooth colour filter.'],
  ['molecular-chain','Molecular chain','An illustrative chain lattice keeps bond topology while connected clusters gently articulate.']]],
 ['semantic-atlas-camera',[
  ['island-network','Island network','Connected subregions retain identities within the parent ring while focus travels between their centers.'],
  ['transit-atlas','Transit atlas','Persistent route branches, transfer stations and a moving route focus expose connectivity.'],
  ['inspection-lens','Inspection lens','A registered inspection aperture reveals a detailed view of the exact same underlying contour map.'],
  ['nested-blocks','Nested blocks','Nested districts use the same parent coordinates and a focus window to reveal local construction.'],
  ['orbital-relations','Orbital relations','A network of structured radial communities links ring landmarks without arbitrary cards or text.']]],
 ['causal-scan-trace',[
  ['laser-deposition','Laser deposition','A travelling probe converts the same geometric occupancy field into persistent deposited material.'],
  ['polar-printer','Polar printer','One angular process state drives the nozzle, extruded ribs and accumulated output around the invariant.'],
  ['spectral-rake','Spectral rake','A horizontal probe derives chord endpoints from the loop and passes its local shape into a trace rake.'],
  ['echo-reconstruction','Echo reconstruction','A radial interrogation point and its returned arc share one domain angle and accumulated history.'],
  ['tile-sampler','Tile sampler','A moving sample column deterministically quantizes occupied loop cells into a mosaic.']]],
 ['cursor-led-ui-demo',[
  ['bezier-workbench','Bezier workbench','An explicitly illustrative vector editor uses a cursor to select a real loop control region and expose its handles.'],
  ['paint-deposit','Paint deposit','A cursor-led brush deposits paint only along the path already travelled by the pointer.'],
  ['segment-select','Segment select','A deliberate pointer arrival activates one persistent annular plate and its attached selection contour.'],
  ['material-swipe','Material swipe','A handle-driven divider exposes two authored surface constructions on one shared model.'],
  ['depth-control','Depth control','A pointer activates a depth handle and the same state changes the ring extrusion and its connecting edges.']]],
 ['synchronized-comparison',[
  ['section-solid','Section and solid','One clock, contour and viewpoint compare the same ring as a sectional wire structure and shaded volume.'],
  ['faceted-polished','Faceted and polished','Matched halves compare a coarse faceted shell with a continuous surface without inventing a performance metric.'],
  ['sample-surface','Sample and surface','Stable surface samples and their filled surface share the same time and geometric coordinates.'],
  ['weave-shell','Weave and shell','An identical sweep crosses woven strands and a continuous shell under a shared clock.'],
  ['porous-dense','Porous and dense','Aligned halves compare a perforated lattice and a dense plate with equal framing and synchronized highlights.']]],
 ['subject-registered-overlays',[
  ['feature-inspection','Feature inspection','Attached locator corners and an inspection inset follow one explicitly identified surface feature.'],
  ['contour-treatment','Contour treatment','A decorative false-colour band is clipped to a registered subject region and carries no physical units.'],
  ['landmark-capture','Landmark capture','Persistent contour landmarks anchor an overlaid triangulation that remains attached during local deformation.'],
  ['seam-inspection','Seam inspection','Tracked seam markers and a local magnifier remain attached to their source path.'],
  ['xray-aperture','X-ray aperture','A moving registered aperture exposes the same illustrative rib structure beneath the outer shell.']]],
];

export const LOOKS=definitions.flatMap(([family,items])=>items.map(([id,label,construction],variant)=>({
 id:`world-${id}`,family,variant,label,construction,skills:[family],evidence:'Original illustrative model; no measured units or captured interface.'
})));
const pulse=u=>Math.sin(Math.PI*clamp(u));
const getU=c=>clamp(Number.isFinite(c.u)?c.u:(c.t??0));
function clipped(ctx,fn){ctx.save();loopPath(ctx);ctx.clip();fn();ctx.restore();}
function path(ctx,points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));}
function oval(ctx,x,y,rx,ry,fill,stroke=null,width=1){ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function grid(ctx,color='rgba(197,214,210,.10)',step=44){for(let x=0;x<W;x+=step)line(ctx,[[x,0],[x,H]],color,1);for(let y=0;y<H;y+=step)line(ctx,[[0,y],[W,y]],color,1);}
function paper(ctx,color='#c6c0ad',seed=13){background(ctx,color);for(let i=0;i<1800;i++){ctx.fillStyle=i%2?'rgba(64,51,37,.045)':'rgba(255,249,218,.08)';ctx.fillRect(hash(i,seed)*W,hash(i+1300,seed)*H,2+hash(i+100,seed)*4,1);}}
function arrow(ctx,x,y,angle,color='#eae9dc',size=19){ctx.save();ctx.translate(x,y);ctx.rotate(angle);poly(ctx,[[0,0],[-size,-size*.48],[-size*.72,0],[-size,size*.48]],color);ctx.restore();}
function pointer(ctx,x,y,color='#faf8ed'){poly(ctx,[[x,y],[x+5,y+34],[x+14,y+25],[x+23,y+40],[x+30,y+35],[x+20,y+20],[x+33,y+16]],color,'#222b30',2);}
function bracket(ctx,x,y,s,color='#e5e7da'){const d=s*.28;for(const [dx,dy]of[[-1,-1],[1,-1],[-1,1],[1,1]])line(ctx,[[x+dx*s,y+dy*(s-d)],[x+dx*s,y+dy*s],[x+dx*(s-d),y+dy*s]],color,2.5);}
function extrusion(ctx,color,depth=20){ctx.save();for(let d=depth;d>0;d-=3){ctx.save();ctx.translate(0,d);fillLoop(ctx,shade(color,.54));ctx.restore();}ctx.restore();}
function bars(ctx,u,color='#d7ecf2',n=42){for(let i=0;i<n;i++){const a=i/n*TAU,p=loopPoint(a,-.93),q=loopPoint(a,.93);line(ctx,[p,q],color,1.5+1.5*Math.sin(a*4+u*3)**2);}}
function terrainBase(ctx,fill='#858c64'){shadow(ctx,{opacity:.24});extrusion(ctx,fill,23);fillLoop(ctx,fill);}
function pin(ctx,p,color='#f4d98e',r=5){circle(ctx,...p,r,color);circle(ctx,...p,r+5,null,shade(color,1,.3),1);}
const specimenCache=new Map();
function porcelainSpecimen(){
 if(specimenCache.has('porcelain'))return specimenCache.get('porcelain');
 const c=createCanvas(W,H),g=c.getContext('2d');tube(g,{color:'#d0c7a8',segments:144,bands:22,metal:true});
 clipped(g,()=>{for(let i=0;i<380;i++){const a=hash(i,31)*TAU,p=loopPoint(a,(hash(i,41)-.5)*1.92),r=4+hash(i,18)*15;const pts=Array.from({length:5},(_,j)=>[p[0]+Math.cos(j*TAU/5+i)*r,p[1]+Math.sin(j*TAU/5+i)*r]);line(g,pts,'rgba(84,106,94,.25)',.8,true);if(i%4===0)circle(g,p[0]-2,p[1]-2,1.2,'rgba(245,239,207,.5)');}});
 specimenCache.set('porcelain',c);return c;
}

function archival(ctx,v,u){
 if(v===0){
  paper(ctx,'#c9c7b7');grid(ctx,'rgba(49,71,66,.11)',40);fillLoop(ctx,'#d5d2bf','#243f40',3);
  for(const z of[-.85,.85])strokeLoop(ctx,'#264446',3,z);
  for(let i=0;i<36;i++){const a=i/36*TAU,b=(i+1)/36*TAU,p=loopPoint(a,-.85),q=loopPoint(b,.85);line(ctx,[p,q],'#355b5a',2);line(ctx,[loopPoint(a,.85),loopPoint(b,-.85)],'rgba(53,91,90,.35)',1);pin(ctx,loopPoint(a,0),'#b96c42',3);}
  const a=(.12+.72*u)*TAU;line(ctx,[loopPoint(a,-1.22),loopPoint(a,1.22)],'#b34b2d',4);circle(ctx,...loopPoint(a,0),9,'#d8b284','#6d3d30',2);
 }else if(v===1){
  paper(ctx,'#aa9a81',7);fillLoop(ctx,'#c3ae86','#3c322c',4);clipped(ctx,()=>{for(let d=-900;d<1800;d+=10)line(ctx,[[d,0],[d+900,900]],'rgba(49,38,29,.48)',1);for(let x=400;x<1200;x+=32)line(ctx,[[x,120],[x,780]],'rgba(63,46,29,.15)',1);});
  for(let j=0;j<10;j++){const a=j/10*TAU,p=loopPoint(a,-1),q=loopPoint(a,1);line(ctx,[p,q],'#3f3329',2.6);}
  const a=.4+u*1.3,p=loopPoint(a,0);line(ctx,[[p[0]-65,p[1]-100],p,[p[0]+54,p[1]-110]],'#412f27',4);circle(ctx,p[0]-7,p[1]-83,8,'#9a5a37');
 }else if(v===2){
  backdrop(ctx,{top:'#334754',bottom:'#1e2c38',glow:'#72998d'});for(let z=4;z>=0;z--){const dy=z*12;ctx.save();ctx.translate(0,dy);fillLoop(ctx,`rgba(145,195,184,${.075+z*.012})`,'rgba(173,222,206,.45)',1.5);for(let i=0;i<16;i++){const p=loopPoint(i/16*TAU,.9);line(ctx,[p,[p[0],p[1]-12]],'rgba(194,230,214,.35)',1);}ctx.restore();}
  for(let i=0;i<24;i++){const a=i/24*TAU;line(ctx,[loopPoint(a,-1),loopPoint(a,1)],'rgba(187,223,216,.25)',1);}const a=.4+u*4,p=loopPoint(a,0);line(ctx,[[p[0],p[1]+48],[p[0],p[1]-30]],'#edc670',5);circle(ctx,...p,10,'#f3dca5');
 }else if(v===3){
  background(ctx,'#274659');grid(ctx,'rgba(173,208,210,.1)',34);for(let j=-5;j<=5;j++)strokeLoop(ctx,j===0?'#f3e9bd':'#91b8bd',j===0?2.6:1.2,j/5);
  for(let i=0;i<52;i++){const a=i/52*TAU,points=[];for(let j=0;j<=24;j++){const phi=j/24*TAU,p=loopPoint(a,Math.cos(phi));points.push([p[0],p[1]+Math.sin(phi)*18]);}line(ctx,points,'rgba(205,227,214,.5)',1);}
  const a=u*TAU;line(ctx,[loopPoint(a,-1.25),loopPoint(a,1.25)],'#e6ac67',3);pin(ctx,loopPoint(a,0),'#e6ac67',5);
 }else{
  paper(ctx,'#bdc0b2',19);strokeLoop(ctx,'#747e70',1.5,-1);strokeLoop(ctx,'#747e70',1.5,1);
  for(let i=0;i<28;i++){const a=i/28*TAU,b=(i+1)/28*TAU,p=loopPoint(a,Math.sin(a*3+u*TAU)*.3),q=loopPoint(b,Math.sin(b*3+u*TAU)*.3);line(ctx,[p,q],'#354d4b',19);line(ctx,[p,q],'#8e9e8d',12);circle(ctx,...p,10,'#b6a478','#364b49',2);line(ctx,[loopPoint(a,-.92),loopPoint(a,.92)],'#738176',2);}
  for(const a of[.3,2.3,4.4]){const p=loopPoint(a,Math.sin(u*TAU+a)*.72);ctx.save();ctx.translate(...p);ctx.rotate(a);ctx.fillStyle='#c96748';ctx.fillRect(-13,-20,26,40);ctx.restore();}
 }
}

function terrain(ctx,v,u){
 const travel=pulse(u);
 if(v===0){
  backdrop(ctx,{top:'#567c81',bottom:'#365b67',glow:'#82ac9b'});for(let i=0;i<16;i++)strokeLoop(ctx,`rgba(170,208,188,${.055+i*.002})`,2,1.15+i*.12);
  terrainBase(ctx,'#bdc69c');for(let k=8;k>=0;k--){const vv=-.95+k*.23;strokeLoop(ctx,['#c6cba4','#a9b892','#8caa8d','#729a7d','#517e66'][k%5],9,vv);}
  for(let i=0;i<90;i++){const a=hash(i,4)*TAU,p=loopPoint(a,(hash(i,9)-.5)*1.3);circle(ctx,p[0],p[1]-hash(i,11)*4,3+hash(i,8)*8,'#54866a');}
  for(let i=0;i<8;i++){const a=i/8*TAU+u*.16;const p=loopPoint(a,1.35);line(ctx,[[p[0]-12,p[1]+3],[p[0]+16,p[1]-3]],'rgba(217,229,202,.45)',2);}
 }else if(v===1){
  backdrop(ctx,{top:'#84949d',bottom:'#596b77',glow:'#b9c6c4'});terrainBase(ctx,'#697c84');
  clipped(ctx,()=>{for(let i=0;i<66;i++){const a=i/66*TAU,p=loopPoint(a,-.8),q=loopPoint((i+1.2)/66*TAU,.9),r=loopPoint((i+.42)/66*TAU,.05);r[1]-=18+hash(i,37)*35;poly(ctx,[p,q,r],i%3?'#a2afb0':'#758a93','#536976',.8);poly(ctx,[[r[0]-12,r[1]+10],r,[r[0]+18,r[1]+18],[r[0]+4,r[1]+13]],'#e1e6d9');}});
  ctx.save();ctx.globalAlpha=.14;for(let i=0;i<5;i++){oval(ctx,350+i*260+travel*45,650-i*35,190,35,'#e6ece8');}ctx.restore();
 }else if(v===2){
  backdrop(ctx,{top:'#ab8e71',bottom:'#776553',glow:'#c4a77e'});terrainBase(ctx,'#c1a16e');clipped(ctx,()=>{for(let k=-8;k<24;k++){const pts=[];for(let x=400;x<1200;x+=8){const y=300+k*21+Math.sin(x*.011+k*.18)*27+Math.cos(x*.022)*8;pts.push([x,y]);}line(ctx,pts,k%3?'#d0b27a':'#907047',7);line(ctx,pts,'rgba(241,219,168,.5)',1.3);}});
  for(let i=0;i<24;i++){const x=170+hash(i,45)*1260,y=100+hash(i,59)*700;if(!insideLoop(x,y,25))line(ctx,[[x+travel*15,y],[x+45+travel*15,y-2]],'rgba(215,184,133,.17)',1.5);}
 }else if(v===3){
  backdrop(ctx,{top:'#36484d',bottom:'#263238',glow:'#688b83'});terrainBase(ctx,'#586a68');
  const blocks=[];for(let x=440;x<1160;x+=31)for(let y=155;y<750;y+=29)if(insideLoop(x,y,-8))blocks.push({x,y,h:10+hash(x+y*4,44)*56});blocks.sort((a,b)=>a.y-b.y);
  for(const b of blocks){const {x,y,h}=b;poly(ctx,[[x-10,y-h],[x+10,y-h],[x+10,y],[x-10,y]],'#9eaca0');poly(ctx,[[x+10,y-h],[x+17,y-h-7],[x+17,y-7],[x+10,y]],'#586b69');poly(ctx,[[x-10,y-h],[x-3,y-h-7],[x+17,y-h-7],[x+10,y-h]],'#c6c8aa');if(h>30)line(ctx,[[x-6,y-h+10],[x+6,y-h+10]],'#f1d48b',2);}
  strokeLoop(ctx,'#c5a86d',3,-.2);const a=u*TAU;for(let k=0;k<3;k++)circle(ctx,...loopPoint(a-k*.04,-.2),3.5,'#f0d796');
 }else{
  backdrop(ctx,{top:'#53776c',bottom:'#2d4d46',glow:'#8ea47c'});terrainBase(ctx,'#71865a');
  const trees=[];for(let i=0;i<190;i++){const a=hash(i,5)*TAU,vv=(hash(i,17)-.5)*1.55,p=loopPoint(a,vv);trees.push({p,s:6+hash(i,51)*13,id:i});}trees.sort((a,b)=>a.p[1]-b.p[1]);for(const{p,s,id}of trees){line(ctx,[[p[0],p[1]],[p[0],p[1]-s*1.5]],'#3c4c37',3);poly(ctx,[[p[0]-s,p[1]-s*.2],[p[0],p[1]-s*2.5],[p[0]+s,p[1]-s*.2]],id%2?'#3b684c':'#668c56');poly(ctx,[[p[0],p[1]-s*2.5],[p[0]+s,p[1]-s*.2],[p[0]+1,p[1]-s*.65]],'#2d543f');}
  const a=.4,b=1.1;line(ctx,[loopPoint(a,0),loopPoint(b,0)],'#baa779',8);for(let i=0;i<8;i++){const p=loopPoint(mix(a,b,i/7),0);line(ctx,[[p[0],p[1]-4],[p[0],p[1]+5]],'#625d43',2);}ctx.save();ctx.globalAlpha=.12;oval(ctx,365+travel*35,720,170,70,'#152d25');oval(ctx,1300-travel*25,280,130,90,'#183e30');ctx.restore();
 }
}

function macro(ctx,v,u){
 if(v===0){
  backdrop(ctx,{top:'#263b40',bottom:'#17272e',glow:'#71867f'});fillLoop(ctx,'#678779');
  const cells=[];for(let i=0;i<220;i++){const a=hash(i,7)*TAU,p=loopPoint(a,(hash(i,18)-.5)*1.65);cells.push({p,r:8+hash(i,99)*13,i,a});}clipped(ctx,()=>{for(const{p,r,i,a}of cells){const s=1+.06*Math.sin(a*3-u*TAU),g=ctx.createRadialGradient(p[0]-r*.3,p[1]-r*.4,1,p[0],p[1],r*s);g.addColorStop(0,i%3?'#b8d6ad':'#ead7ad');g.addColorStop(.68,i%3?'#86b49b':'#bda884');g.addColorStop(1,'#3b6d62');circle(ctx,...p,r*s,g,'#b9d5b4',1.1);circle(ctx,p[0]+r*.18,p[1]-r*.06,r*.23,'#546a70');}});
 }else if(v===1){
  backdrop(ctx,{top:'#454355',bottom:'#292936',glow:'#8c879d'});fillLoop(ctx,'#555667');const gems=[];for(let i=0;i<150;i++){const p=loopPoint(hash(i,34)*TAU,(hash(i,42)-.5)*1.6);gems.push({p,s:9+hash(i,52)*26,i});}gems.sort((a,b)=>a.p[1]-b.p[1]);clipped(ctx,()=>{for(const{p,s,i}of gems){const angle=hash(i,61)*TAU,pts=Array.from({length:6},(_,j)=>[p[0]+Math.cos(angle+j*TAU/6)*s*.65,p[1]+Math.sin(angle+j*TAU/6)*s]);const c=['#b5b2d0','#8bc0b8','#d4c1a4','#8d90b2'][i%4];poly(ctx,pts,shade(c,.75));for(let j=0;j<6;j++)poly(ctx,[p,pts[j],pts[(j+1)%6]],shade(c,.5+j*.1+Math.sin(u*2+i)*.08),'rgba(231,231,231,.18)',.6);}});
 }else if(v===2){
  backdrop(ctx,{top:'#554d3f',bottom:'#302d29',glow:'#97896a'});tube(ctx,{color:'#bfab78',segments:96,bands:9,roughness:.12});clipped(ctx,()=>{for(let i=0;i<230;i++){const p=loopPoint(hash(i,72)*TAU,(hash(i,84)-.5)*1.9),r=4+hash(i,97)*11;circle(ctx,p[0]+.8*Math.sin(u*TAU+i),p[1],r,'#413d30','#d1bf8b',2);circle(ctx,p[0]-r*.15,p[1]+r*.2,r*.64,'#292c27');}});
 }else if(v===3){
  backdrop(ctx,{top:'#263e4b',bottom:'#1a2b36',glow:'#6b9b9d'});fillLoop(ctx,'#405b68');clipped(ctx,()=>{for(let j=0;j<72;j++){const vv=-1+j/36,pts=[];for(let i=0;i<=200;i++){const a=i/200*TAU,p=loopPoint(a,vv+Math.sin(a*9+j*.18+u*2)*.035);pts.push(p);}const colors=['#91a9bc','#88c5ae','#c2c59e','#c99fa6','#8d8bb6'];line(ctx,pts,colors[Math.floor(j/4)%5],2.9);if(j%4===0)line(ctx,pts,'rgba(234,231,212,.6)',.9);}});
 }else{
  backdrop(ctx,{top:'#354651',bottom:'#1b2831',glow:'#78928b'});const rows=6,n=60,nodes=[];for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const a=i/n*TAU,p=loopPoint(a,-.86+j*.344);p[0]+=Math.sin(u*TAU+a*4)*2;p[1]+=Math.cos(u*TAU+a*4)*2;nodes.push(p);}for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const p=nodes[j*n+i];line(ctx,[p,nodes[j*n+(i+1)%n]],'#6c9d9a',3);if(j<rows-1)line(ctx,[p,nodes[(j+1)*n+(i+(j%2))%n]],'#91b3a6',2.5);}for(let i=0;i<nodes.length;i++){const p=nodes[i];const g=ctx.createRadialGradient(p[0]-2,p[1]-3,0,p[0],p[1],6);g.addColorStop(0,'#f2dba8');g.addColorStop(.7,i%7?'#b7bf9c':'#da9579');g.addColorStop(1,'#496b68');circle(ctx,...p,5.5,g);}
 }
}

function atlas(ctx,v,u){
 if(v===0){
  paper(ctx,'#aab7a6');fillLoop(ctx,'#d0d0b1','#6c8071',2);for(let i=0;i<24;i++){const a=i/24*TAU;ringPatch(ctx,a+.012,a+TAU/24-.012,-.9,.9,['#d7c899','#9bb89a','#b4bba4','#a6bcaf'][i%4],'#697d70',1);const p=loopPoint(a+.13,0),q=loopPoint(a+TAU/24+.13,0);line(ctx,[p,q],'#6b7760',2.2);circle(ctx,...p,i%4?5:8,'#4a6b60');}const a=u*TAU;circle(ctx,...loopPoint(a,0),14,null,'#ece2b0',4);
 }else if(v===1){
  background(ctx,'#2b3d43');for(let j=0;j<5;j++){const col=['#8cbbb2','#dda66c','#b6c394','#b99bb6','#9ab7cc'][j];strokeLoop(ctx,col,6,-.8+j*.4);for(let i=0;i<12;i++){const a=i/12*TAU+(j%2)*.03;circle(ctx,...loopPoint(a,-.8+j*.4),4,'#2b3d43',col,2);}}for(const a of[.2,1.7,3.5,5.1])line(ctx,[loopPoint(a,-.86),loopPoint(a,.86)],'#d6dbcb',5);const a=.2+u*TAU;circle(ctx,...loopPoint(a,.4),8,'#f8e4b1');
 }else if(v===2){
  paper(ctx,'#afbaa8');for(let j=-12;j<=12;j++)strokeLoop(ctx,j%3?'#627d6b':'#426658',1+j%3*.2,j/12);
  const a=.3+u*4.7,p=loopPoint(a,.1);ctx.save();circle(ctx,...p,92);ctx.clip();ctx.fillStyle='#d0d3b7';ctx.fillRect(p[0]-100,p[1]-100,200,200);for(let j=-22;j<=22;j++)strokeLoop(ctx,'#648369',1,j/22);for(let k=0;k<18;k++){const q=loopPoint(k/18*TAU,.15);circle(ctx,...q,7,'#9a8554');}ctx.restore();circle(ctx,...p,92,null,'#e5dfbf',5);circle(ctx,...p,96,null,'#536958',1.5);line(ctx,[[p[0]+68,p[1]+68],[p[0]+112,p[1]+112]],'#485d55',9);
 }else if(v===3){
  background(ctx,'#445451');fillLoop(ctx,'#859e88');clipped(ctx,()=>{for(let x=420;x<1180;x+=38)for(let y=140;y<770;y+=34){ctx.fillStyle=hash(x+y,5)>.5?'#b6baa0':'#97b09a';ctx.fillRect(x+2,y+2,34,30);if(hash(x+y,8)>.65){ctx.fillStyle='#667f6f';ctx.fillRect(x+9,y+8,18,18);}else{line(ctx,[[x+8,y+16],[x+29,y+16]],'#637e70',2);}}});const a=.25+u*4.3,p=loopPoint(a,0);bracket(ctx,...p,56,'#f0d7a0');for(let i=0;i<4;i++)line(ctx,[[p[0]-40,p[1]-26+i*17],[p[0]+40,p[1]-26+i*17]],'rgba(239,215,160,.4)',1);
 }else{
  backdrop(ctx,{top:'#344752',bottom:'#23313e',glow:'#647c89'});for(let j=0;j<3;j++)strokeLoop(ctx,'rgba(148,175,179,.23)',1,-.85+j*.85);const nodes=Array.from({length:40},(_,i)=>loopPoint(i/40*TAU,Math.sin(i*1.6)*.65));for(let i=0;i<40;i++){line(ctx,[nodes[i],nodes[(i+1)%40]],'#a2bdaf',1.6);if(i%3===0)line(ctx,[nodes[i],nodes[(i+5)%40]],'rgba(133,169,174,.45)',1);for(let j=0;j<4;j++){const a=j/4*TAU+i,p=[nodes[i][0]+Math.cos(a)*18,nodes[i][1]+Math.sin(a)*18];line(ctx,[nodes[i],p],'#78979a',1);circle(ctx,...p,2.7,'#c0c8af');}circle(ctx,...nodes[i],i%5?5:9,i%5?'#aac3b2':'#d1b783');}const focus=Math.floor(u*39);circle(ctx,...nodes[focus],23,null,'#e6c88d',2);
 }
}

function scan(ctx,v,u){
 const q=.15+.7*u;
 if(v===0){
  backdrop(ctx,{top:'#303e46',bottom:'#1c2b33',glow:'#617a7b'});fillLoop(ctx,'#364d51','#7a9690',1);const scanX=440+720*q;clipped(ctx,()=>{ctx.fillStyle='#b4bca3';ctx.fillRect(400,120,scanX-400,650);for(let x=430;x<scanX;x+=18)for(let y=150;y<750;y+=18){ctx.fillStyle=(Math.floor(x/18)+Math.floor(y/18))%2?'#77928b':'#92a79a';ctx.fillRect(x+1,y+1,15,15);}});line(ctx,[[scanX,150],[scanX,750]],'#e9c083',3);const g=ctx.createLinearGradient(scanX-22,0,scanX+22,0);g.addColorStop(0,'rgba(241,196,135,0)');g.addColorStop(.5,'rgba(241,196,135,.2)');g.addColorStop(1,'rgba(241,196,135,0)');ctx.fillStyle=g;ctx.fillRect(scanX-22,130,44,640);
 }else if(v===1){
  background(ctx,'#494b46');fillLoop(ctx,'#5d6659','#829184',2);const angle=q*TAU;for(let i=0;i<120*q;i++){const a=i/120*TAU;ringPatch(ctx,a,a+.045,-.95,.95,i%3?'#c6b697':'#a59b83','#5d655b',.8);}const p=loopPoint(angle,0);line(ctx,[loopPoint(angle,1.7),p],'#d4cbb3',10);circle(ctx,...p,15,'#343e3e','#e5ca8c',3);circle(ctx,...p,5,'#e8c087');
 }else if(v===2){
  backdrop(ctx,{top:'#354148',bottom:'#222d35',glow:'#73857d'});fillLoop(ctx,'#3e585a');for(let y=155;y<745;y+=12){let run=[];for(let x=430;x<1170;x+=4){if(insideLoop(x,y))run.push([x,y]);else if(run.length){line(ctx,run,'rgba(141,171,162,.24)',1);run=[];}}if(run.length)line(ctx,run,'rgba(141,171,162,.24)',1);}const y=170+560*q;const crossings=[];for(let x=430;x<1170;x+=2)if(insideLoop(x,y))crossings.push(x);line(ctx,[[350,y],[1250,y]],'#d7bf87',2);for(let i=0;i<crossings.length;i+=4)line(ctx,[[crossings[i],y],[crossings[i],y+Math.sin(i*.12)*12]],'#e5dbba',1.5);for(let j=0;j<26;j++){const yy=y-j*8;if(yy<150)continue;let run=[];for(let x=435;x<1165;x+=5){if(insideLoop(x,yy))run.push([x,yy]);else if(run.length){line(ctx,run,`rgba(190,210,182,${.85-j*.022})`,2.7);run=[];}}if(run.length)line(ctx,run,`rgba(190,210,182,${.85-j*.022})`,2.7);}
 }else if(v===3){
  background(ctx,'#2e4147');fillLoop(ctx,'#3e585c');const a=q*TAU;for(let i=0;i<80*q;i++){const aa=i/80*TAU;const p=loopPoint(aa,-1),r=loopPoint(aa,1);line(ctx,[p,r],'#96b3a4',3);}line(ctx,[[CX,CY],loopPoint(a,1.2)],'#ddbb81',2);circle(ctx,CX,CY,7,'#dbbd88');const p=loopPoint(a,0);circle(ctx,...p,10,'#f0d9a0');for(let k=1;k<=3;k++)circle(ctx,...p,k*17,null,`rgba(238,207,155,${.23-k*.05})`,1.8);
 }else{
  paper(ctx,'#b1b5a1');fillLoop(ctx,'#d7d5b6');const sx=440+720*q;clipped(ctx,()=>{for(let x=430;x<1170;x+=24)for(let y=150;y<750;y+=24){if(x>sx)continue;const a=Math.atan2(y-CY,(x-CX)/1.08),col=['#788f7c','#a4ad86','#c4b485','#667e73'][Math.floor((a+TAU)*7)%4];ctx.fillStyle=col;ctx.fillRect(x+1,y+1,22,22);}});line(ctx,[[sx,150],[sx,750]],'#674c36',3);for(let y=170;y<730;y+=48){const p=[sx,y];circle(ctx,...p,3,'#ad694b');}
 }
}

function cursor(ctx,v,u){
 const activation=smooth((u-.25)/.28),a=.48,target=loopPoint(a,.1);let p=[mix(1280,target[0],smooth(u/.22)),mix(710,target[1],smooth(u/.22))];
 if(v===0){
  paper(ctx,'#bbc1b4');grid(ctx,'rgba(66,84,76,.085)',40);fillLoop(ctx,'#809d8b','#3c6459',2);for(let i=0;i<12;i++){const aa=i/12*TAU,pp=loopPoint(aa,i%2?.9:-.9);circle(ctx,...pp,5,'#c8d0bc','#355e55',1.5);if(i%3===0){const tangent=[-Math.sin(aa)*39,Math.cos(aa)*39];line(ctx,[[pp[0]-tangent[0],pp[1]-tangent[1]],[pp[0]+tangent[0],pp[1]+tangent[1]]],'#637f78',1.4);for(const s of[-1,1]){ctx.fillStyle='#557a6c';ctx.fillRect(pp[0]+tangent[0]*s-3,pp[1]+tangent[1]*s-3,6,6);}}}if(activation>.01){circle(ctx,...target,22,null,shade('#d3ad71',1,activation),3);}
 }else if(v===1){
  background(ctx,'#535951');fillLoop(ctx,'#737d68');const end=.2+u*5.7;for(let k=-4;k<=4;k++)strokeLoop(ctx,['#d5ad78','#d8c498','#bb8870'][Math.abs(k)%3],13,k*.19,0,end);p=loopPoint(end,0);for(let i=0;i<14;i++){const aa=end-i*.011;circle(ctx,...loopPoint(aa,(hash(i,5)-.5)*1.6),1.4+hash(i,9)*2,'#d9ba88');}
 }else if(v===2){
  backdrop(ctx,{top:'#485357',bottom:'#2d3a3f',glow:'#778982'});for(let i=0;i<18;i++){const aa=i/18*TAU,chosen=i===1;ringPatch(ctx,aa+.018,aa+TAU/18-.018,-1,1,chosen&&activation>.3?'#c9b17b':'#829992','#2e4144',2);if(chosen){const pp=loopPoint(aa+.16,0);p=u<.25?p:[pp[0]+14,pp[1]+5];ctx.save();ctx.globalAlpha=activation;bracket(ctx,...pp,60,'#f1db9b');ctx.restore();}}
 }else if(v===3){
  backdrop(ctx,{top:'#4c5660',bottom:'#313f48',glow:'#879695'});tube(ctx,{color:'#9abbb0',segments:96,bands:10});const x=540+520*u;ctx.save();ctx.beginPath();ctx.rect(0,0,x,H);ctx.clip();fillLoop(ctx,'#b1a386');clipped(ctx,()=>{for(let i=0;i<72;i++)line(ctx,[loopPoint(i/72*TAU,-1),loopPoint(i/72*TAU,1)],'#6c705d',3);for(let j=-5;j<=5;j++)strokeLoop(ctx,'#d3c6a6',2,j/5);});ctx.restore();line(ctx,[[x,140],[x,760]],'#e2d9bb',2);circle(ctx,x,450,15,'#e5dbbc','#445a59',2);p=[x+7,450+8];
 }else{
  backdrop(ctx,{top:'#41505a',bottom:'#283843',glow:'#778e91'});const depth=12+activation*35;extrusion(ctx,'#839e9b',depth);tube(ctx,{color:'#aec5b5',segments:96,bands:10});for(const aa of[.3,1.2,2.4,3.6,4.9]){const pp=loopPoint(aa,1);line(ctx,[pp,[pp[0],pp[1]+depth]],'#435d5d',1.5);}const handle=loopPoint(.45,1.1);line(ctx,[handle,[handle[0]+70,handle[1]+depth]],'#dbc48c',2);circle(ctx,handle[0]+70,handle[1]+depth,9,'#d8bb7f');p=u<.25?p:[handle[0]+72,handle[1]+depth+2];
 }
 pointer(ctx,...p);if(v===0||v===2||v===4){const click=clamp(1-Math.abs(u-.32)/.12);if(click>0)circle(ctx,...p,15+8*(1-click),null,shade('#f2d39c',1,click),2);}
}

function comparison(ctx,v,u){
 const x=800+Math.sin(u*TAU)*24;
 backdrop(ctx,{top:['#3f4a50','#515058','#3c4a50','#4d5149','#424f4e'][v],bottom:'#29353c',glow:'#8a9b92'});
 const left=fn=>{ctx.save();ctx.beginPath();ctx.rect(0,0,x,H);ctx.clip();fn();ctx.restore();},right=fn=>{ctx.save();ctx.beginPath();ctx.rect(x,0,W-x,H);ctx.clip();fn();ctx.restore();};
 if(v===0){left(()=>{fillLoop(ctx,'#3f595d');for(let j=-6;j<=6;j++)strokeLoop(ctx,'#b9cebd',1.8,j/6);bars(ctx,u,'#b4c7b9',50);});right(()=>tube(ctx,{color:'#b9c6ad',segments:96,bands:12,metal:true}));
 }else if(v===1){left(()=>{for(let i=0;i<20;i++){const a=i/20*TAU,b=(i+1)/20*TAU;poly(ctx,[loopPoint(a,-1),loopPoint(b,-1),loopPoint(b,1),loopPoint(a,1)],shade('#dc8b72',.55+.38*hash(i,41)),'#8a5b55',1);}});right(()=>tube(ctx,{color:'#d98670',segments:128,bands:16}));
 }else if(v===2){left(()=>{for(let i=0;i<1600;i++){const a=hash(i,41)*TAU,p=loopPoint(a,(hash(i,62)-.5)*1.95);circle(ctx,...p,1.6+hash(i,5)*1.9,i%8?'#99cfd3':'#e7d3a2');}});right(()=>tube(ctx,{color:'#85bdd0',segments:96,bands:10}));
 }else if(v===3){left(()=>{fillLoop(ctx,'#6f7761');for(let j=-10;j<=10;j++)strokeLoop(ctx,j%2?'#c2baa0':'#87927a',4,j/10);for(let i=0;i<90;i++)line(ctx,[loopPoint(i/90*TAU,-1),loopPoint(i/90*TAU,1)],i%2?'#d5c69c':'#8a9072',2);});right(()=>tube(ctx,{color:'#c5b99b',segments:96,bands:12}));
 }else{left(()=>{tube(ctx,{color:'#aeb8a0',segments:96,bands:8});clipped(ctx,()=>{for(let i=0;i<180;i++){const p=loopPoint(hash(i,19)*TAU,(hash(i,29)-.5)*1.7);circle(ctx,...p,4+hash(i,59)*8,'#2e4446','#c1c7ab',1.2);}});});right(()=>{fillLoop(ctx,'#a1afa0','#d2d5bc',2);for(let j=-4;j<=4;j++)strokeLoop(ctx,'rgba(226,226,199,.3)',1,j/4);});}
 line(ctx,[[x,150],[x,750]],'rgba(236,228,202,.6)',1.5);const a=.2+u*5.7;circle(ctx,...loopPoint(a,0),8,'#ead29d');
}

function overlay(ctx,v,u){
 const a=.4+u*1.1,p=loopPoint(a,0);
 backdrop(ctx,{top:['#46505b','#3d5350','#4a4f58','#55534a','#3b4c55'][v],bottom:'#29363e',glow:'#84958b'});
 if(v===0){
  const source=porcelainSpecimen();ctx.drawImage(source,0,0);bracket(ctx,...p,34,'#ead8a9');const x=1230,y=280;line(ctx,[[p[0]+35,p[1]-35],[1140,y],[x-71,y]],'#d5cfaa',1.7);circle(ctx,x,y,72,'#344953','#d1cfaf',2);ctx.save();circle(ctx,x,y,68);ctx.clip();ctx.drawImage(source,p[0]-34,p[1]-34,68,68,x-68,y-68,136,136);ctx.restore();circle(ctx,x,y,3,'#ead8a9');
 }else if(v===1){
  fillLoop(ctx,'#698a87');for(let i=0;i<48;i++){const aa=i/48*TAU;ringPatch(ctx,aa+.004,aa+TAU/48-.004,-1,1,shade(['#95bca8','#aac6ac','#7ba3a6','#8daca2'][i%4],.77+.19*Math.cos(aa)),null);line(ctx,[loopPoint(aa,-.95),loopPoint(aa,.95)],'rgba(209,220,187,.58)',1.8);}for(const vv of[-.82,-.4,.4,.82])strokeLoop(ctx,'rgba(220,226,202,.25)',1.7,vv);const center=.5+u*3.5;for(let j=0;j<24;j++){const aa=center-.35+j*.03;ringPatch(ctx,aa,aa+.031,-.9,.9,['#b0b78f','#d4b27a','#d48b6c','#afa094'][Math.floor(j/6)],null);}
  for(const aa of[center-.35,center+.37])line(ctx,[loopPoint(aa,-1.1),loopPoint(aa,1.1)],'#e1d1a1',2);circle(ctx,...loopPoint(center,1.1),5,'#e6d2a6');
 }else if(v===2){
  fillLoop(ctx,'#8e9b9c','#b5c4b9',2);const outer=loopContour(1,18),inner=loopContour(-1,18);for(let i=0;i<18;i++){line(ctx,[outer[i],inner[(i+1)%18]],'#576f76',1.5);line(ctx,[inner[i],outer[i]],'#576f76',1);for(const pp of[outer[i],inner[i]]){circle(ctx,...pp,4,'#ddcba3');line(ctx,[[pp[0]-7,pp[1]],[pp[0]+7,pp[1]]],'#ddcba3',1);line(ctx,[[pp[0],pp[1]-7],[pp[0],pp[1]+7]],'#ddcba3',1);}}const id=Math.floor(u*17);line(ctx,[outer[id],inner[id]],'#efb880',4);circle(ctx,...outer[id],14,null,'#ebd5ad',2);
 }else if(v===3){
  tube(ctx,{color:'#b2855c',segments:120,bands:18,roughness:.1});clipped(ctx,()=>{for(let i=0;i<2400;i++){const a0=hash(i,11)*TAU,pp=loopPoint(a0,(hash(i,83)-.5)*1.98);line(ctx,[[pp[0]-1,pp[1]],[pp[0]+2,pp[1]+1]],'rgba(54,45,32,.18)',.8);}});for(const vv of[-.8,.8]){strokeLoop(ctx,'#5a5140',3,vv);for(let i=0;i<100;i++){const aa=i/100*TAU,p0=loopPoint(aa,vv-.055),p1=loopPoint(aa+.018,vv+.055);line(ctx,[p0,p1],'#d8c194',2.4);}}const aa=.4+u*4,pp=loopPoint(aa,.8);bracket(ctx,...pp,31,'#edc98a');line(ctx,[[pp[0]+31,pp[1]-31],[pp[0]+90,pp[1]-85]],'#e6cf9f',1.7);circle(ctx,pp[0]+102,pp[1]-96,16,null,'#e6cf9f',2);
 }else{
  extrusion(ctx,'#bbc3b0',15);fillLoop(ctx,'#b7c1b0','#6f8988',2);for(let i=0;i<24;i++){const aa=i/24*TAU;line(ctx,[loopPoint(aa,-1),loopPoint(aa,1)],'#6b8585',2.4);for(const vv of[-.7,.7]){const pp=loopPoint(aa+.04,vv);circle(ctx,...pp,3.6,'#46656d','#d6d8bd',1);}}for(let i=0;i<200;i++){const aa=hash(i,77)*TAU,pp=loopPoint(aa,(hash(i,82)-.5)*1.65);line(ctx,[[pp[0]-3,pp[1]],[pp[0]+3,pp[1]]],'rgba(66,97,100,.16)',1);}const center=.4+u*4.9,p0=loopPoint(center,0);ctx.save();circle(ctx,...p0,105);ctx.clip();fillLoop(ctx,'#263f4d');for(let j=-6;j<=6;j++)strokeLoop(ctx,'#8cbdc0',1.8,j/6);for(let i=0;i<70;i++)line(ctx,[loopPoint(i/70*TAU,-1),loopPoint(i/70*TAU,1)],'#b7d4c5',1.4);ctx.restore();circle(ctx,...p0,105,null,'#dfd5b1',3);circle(ctx,...p0,109,null,'rgba(223,213,177,.3)',1);
 }
}

const renderers={'archival-schematic':archival,'continuous-terrain-flight':terrain,'scientific-macro-cinema':macro,'semantic-atlas-camera':atlas,'causal-scan-trace':scan,'cursor-led-ui-demo':cursor,'synchronized-comparison':comparison,'subject-registered-overlays':overlay};
export function draw(ctx,look,clock={}){const renderer=renderers[look.family];if(!renderer)throw new Error(`Unknown worlds family: ${look.family}`);const u=getU(clock);ctx.save();ctx.lineJoin='round';ctx.lineCap='round';if(look.family==='continuous-terrain-flight'){const fly=pulse(u),scale=1+.035*fly;ctx.translate(CX+8*fly*Math.sin(u*TAU),CY+5*fly);ctx.scale(scale,scale);ctx.translate(-CX,-CY);}renderer(ctx,look.variant,u);ctx.restore();}
