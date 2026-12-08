import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildFiberShell, phaseOffsetPulse } from '../../skills/luminous-fiber-volumes/scripts/fiber-shell.mjs';
import { ribbonBuffers, transportFrames } from '../../skills/parametric-curve-anatomy/scripts/curve-frames.mjs';

// Every position, camera and light is evaluated from absolute seconds.
// No frame-history integration: the renderer can seek or distribute frames.
const Q = new URLSearchParams(location.search);
const W = Number(Q.get('width') || 1920), H = Number(Q.get('height') || 1080);
const renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
renderer.setPixelRatio(1); renderer.setSize(W,H); renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.autoClear=false;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(37,W/H,0.03,180);
const black=new THREE.Color('#080c10'), chalk=new THREE.Color('#e9e7e1');
scene.background=black.clone();
const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(room,0.05).texture;room.dispose();pmrem.dispose();
scene.environmentIntensity=0.75;
const ambient=new THREE.HemisphereLight('#dfedff','#2b211a',1.1);scene.add(ambient);
const key=new THREE.DirectionalLight('#fff0da',4.0);key.position.set(-3,6,5);key.castShadow=true;
key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-7;key.shadow.camera.right=7;
key.shadow.camera.top=7;key.shadow.camera.bottom=-7;key.shadow.bias=-0.0004;key.shadow.normalBias=.02;scene.add(key);
const rim=new THREE.DirectionalLight('#91cfd6',2.3);rim.position.set(4,1,-4);scene.add(rim);
const innerLight=new THREE.PointLight('#ffad39',0,14,2);innerLight.position.set(0,0,1.4);scene.add(innerLight);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshStandardMaterial({color:'#e7e5df',roughness:.78,metalness:.12}));
floor.rotation.x=-Math.PI/2;floor.position.y=-2.2;floor.receiveShadow=true;scene.add(floor);
const root=new THREE.Group();scene.add(root);
const T=Math.PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,p)=>a+(b-a)*p;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}, ease=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
const span=(t,a,b)=>clamp((t-a)/(b-a));
const v=(x,y,z=0)=>new THREE.Vector3(x,y,z);

// The signature is an open folded stroke; the same sample coordinate becomes
// the ribbon's spine, its ribs, and each fiber's assembly origin.
const controls=[v(-2.65,-.85,0),v(-2.1,1.18,.15),v(-1.55,1.35,.45),v(-.65,-.62,.7),v(0,-1.02,.75),v(.65,-.62,.7),v(1.55,1.35,.45),v(2.1,1.18,.15),v(2.65,-.85,0)];
const path=new THREE.CatmullRomCurve3(controls,false,'centripetal');
const N=280,points=path.getPoints(N);
const lineGeo=new THREE.BufferGeometry().setFromPoints(points);
const lineMat=new THREE.LineBasicMaterial({color:'#dce5e8',transparent:true,opacity:1});
const trace=new THREE.Line(lineGeo,lineMat);root.add(trace);
const ribs=new THREE.Group();root.add(ribs);
const ribbonMats=[],ribbonMeshes=[];
function ribbon(width,shift=0){
 const data=ribbonBuffers(points.map(p=>p.toArray()),width,.55);
 for(let i=2;i<data.positions.length;i+=3)data.positions[i]+=shift;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(data.positions,3));g.setAttribute('normal',new THREE.BufferAttribute(data.normals,3));g.setIndex(new THREE.BufferAttribute(data.indices,1));return g;
}
const mainMat=new THREE.MeshPhysicalMaterial({color:'#d8d8d2',metalness:.86,roughness:.22,clearcoat:.5,side:THREE.DoubleSide});
const band=new THREE.Mesh(ribbon(.66),mainMat);band.castShadow=true;root.add(band);
const edgeA=[],edgeB=[];
for(let i=0;i<=N;i++){const p=band.geometry.attributes.position;edgeA.push(v(p.getX(i*2),p.getY(i*2),p.getZ(i*2)));edgeB.push(v(p.getX(i*2+1),p.getY(i*2+1),p.getZ(i*2+1)))}
const edgeMat=new THREE.LineBasicMaterial({color:'#c7d9dc',transparent:true,opacity:.6});
const bandEdges=new THREE.Group();bandEdges.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(edgeA),edgeMat),new THREE.Line(new THREE.BufferGeometry().setFromPoints(edgeB),edgeMat));root.add(bandEdges);
for(let i=0;i<19;i++){
 const m=new THREE.MeshStandardMaterial({color:i%3===0?'#ede9dc':'#72838d',metalness:.76,roughness:.3,side:THREE.DoubleSide,transparent:true});
 const mesh=new THREE.Mesh(ribbon(.15),m);ribs.add(mesh);ribbonMats.push(m);ribbonMeshes.push(mesh);
}
// Registered construction points and guide segments share the actual path.
const guide=new THREE.Group();root.add(guide);
const guideMat=new THREE.LineBasicMaterial({color:'#73818b',transparent:true,opacity:.32});
const guideVertices=[];
for(let i=0;i<controls.length-1;i++)guideVertices.push(...controls[i].toArray(),...controls[i+1].toArray());
guide.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(guideVertices,3)),guideMat));
const anchors=[];
for(const p of controls){const a=new THREE.Mesh(new THREE.BoxGeometry(.055,.055,.055),new THREE.MeshBasicMaterial({color:'#b8cad0'}));a.position.copy(p);guide.add(a);anchors.push(a)}
const gridPos=[];
for(let i=-8;i<=8;i++){gridPos.push(-8,i*.5,-.6,8,i*.5,-.6,i*.5,-5,-.6,i*.5,5,-.6)}
const grid=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(gridPos,3)),new THREE.LineBasicMaterial({color:'#354049',transparent:true,opacity:.25}));scene.add(grid);

const fiberData=buildFiberShell({seed:41,strands:176,samples:384,radius:1.4,elongation:[1.03,1.08,.97]});
const fiberGeo=new THREE.BufferGeometry(), origin=new Float32Array(fiberData.positions.length);
for(let i=0;i<fiberData.vertexCount;i++){
 const u=fiberData.sampleU[i],p=path.getPoint(u),id=fiberData.strandIds[i],s=(id/175-.5);
 origin[i*3]=p.x;origin[i*3+1]=p.y+s*.28;origin[i*3+2]=p.z+s*.9;
}
fiberGeo.setAttribute('position',new THREE.BufferAttribute(fiberData.positions,3));
fiberGeo.setAttribute('aOrigin',new THREE.BufferAttribute(origin,3));
fiberGeo.setAttribute('color',new THREE.BufferAttribute(fiberData.colors,3));
fiberGeo.setAttribute('aId',new THREE.Float32BufferAttribute(fiberData.strandIds,1));
fiberGeo.setAttribute('aU',new THREE.BufferAttribute(fiberData.sampleU,1));
const fiberMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,blending:THREE.NormalBlending,
 uniforms:{uMorph:{value:0},uTime:{value:0},uGlow:{value:0},uOpacity:{value:1},uTint:{value:new THREE.Color('#ffc260')}},
 vertexShader:`attribute vec3 aOrigin;attribute float aId;attribute float aU;uniform float uMorph;uniform float uTime;varying vec3 vP;varying vec3 vC;varying float vId;varying float vU;void main(){vec3 p=mix(aOrigin,position,uMorph);float b=1.+.009*sin(uTime*1.2+aId*.037);p*=mix(1.,b,uMorph);vP=p;vC=color;vId=aId;vU=aU;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform float uGlow;uniform float uOpacity;uniform float uTime;uniform vec3 uTint;varying vec3 vP;varying vec3 vC;varying float vId;varying float vU;void main(){float facing=.3+.7*max(0.,normalize(vP).z);float weave=.78+.22*sin(vU*75.+vId*2.1);float pulse=.7+.3*sin(uTime*1.4-vId*.055);vec3 cold=vec3(.63,.71,.76);vec3 c=mix(cold,uTint,uGlow);c*=vC*(.37+facing*.72+uGlow*pulse*.8)*weave;gl_FragColor=vec4(c,uOpacity*(.42+.48*facing));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
});
const fiber=new THREE.LineSegments(fiberGeo,fiberMat);fiber.renderOrder=2;root.add(fiber);
const bodyMat=new THREE.MeshPhysicalMaterial({color:'#312015',emissive:'#ffad38',emissiveIntensity:.7,metalness:.08,roughness:.75,transparent:false,depthWrite:true});
bodyMat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= .13 + 1.2 * pow(max(dot(normalize(normal),normalize(vViewPosition)),0.),1.8);')};
const body=new THREE.Mesh(new THREE.SphereGeometry(1.28,64,40),bodyMat);body.scale.set(1.03,1.08,.97);root.add(body);

// A sparse set of real tubes supplies tactile thickness and grazing highlights.
// Fine fibers remain line segments so the three detail scales stay distinct.
const tubePos=[],tubeNormal=[],tubeOrigin=[],tubeIndices=[];
const tubeSides=5,tubeCount=36,tubeGroups=[];
for(let k=0;k<tubeCount;k++){
 const strand=Math.floor(k*176/tubeCount),pts=[];
 for(let j=0;j<=384;j++){const index=(strand*384+Math.min(j,383))*2+(j===384?1:0);pts.push(Array.from(fiberData.positions.subarray(index*3,index*3+3)))}
 const frames=transportFrames(pts,true),base=tubePos.length/3,indexStart=tubeIndices.length;
 for(let j=0;j<=384;j++){
  const u=j/384,source=path.getPoint(u),offset=(strand/175-.5),radius=(k%5===0?.005:.003);
  for(let n=0;n<tubeSides;n++){
   const angle=n/tubeSides*T,normal=frames.normals[j].map((a,d)=>a*Math.cos(angle)+frames.binormals[j][d]*Math.sin(angle));
   tubePos.push(...pts[j].map((a,d)=>a+normal[d]*radius));tubeNormal.push(...normal);
   tubeOrigin.push(source.x+normal[0]*radius,source.y+offset*.28+normal[1]*radius,source.z+offset*.9+normal[2]*radius);
   if(j<384){const a=base+j*tubeSides+n,b=base+j*tubeSides+(n+1)%tubeSides,c=a+tubeSides,d=b+tubeSides;tubeIndices.push(a,c,b,b,c,d)}
  }
 }
 tubeGroups.push({start:indexStart,count:tubeIndices.length-indexStart,materialIndex:k%13===0?1:0});
}
const tubeGeo=new THREE.BufferGeometry();tubeGeo.setAttribute('position',new THREE.Float32BufferAttribute(tubePos,3));tubeGeo.setAttribute('normal',new THREE.Float32BufferAttribute(tubeNormal,3));tubeGeo.setAttribute('aOrigin',new THREE.Float32BufferAttribute(tubeOrigin,3));tubeGeo.setIndex(tubeIndices);
for(const g of tubeGroups)tubeGeo.addGroup(g.start,g.count,g.materialIndex);
const tubeMats=[new THREE.MeshStandardMaterial({color:'#d79c49',emissive:'#b66820',emissiveIntensity:.2,metalness:.5,roughness:.37}),new THREE.MeshStandardMaterial({color:'#e4d0a4',emissive:'#c8a364',emissiveIntensity:.13,metalness:.42,roughness:.32})];
const tubeUniform={value:0};
for(const m of tubeMats)m.onBeforeCompile=shader=>{shader.uniforms.uMorph=tubeUniform;shader.vertexShader='attribute vec3 aOrigin;uniform float uMorph;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed = mix(aOrigin,position,uMorph);')};
const heroFibers=new THREE.Mesh(tubeGeo,tubeMats);root.add(heroFibers);

function radialTexture(){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,184,72,0.35)');g.addColorStop(.24,'rgba(255,162,45,0.14)');g.addColorStop(.58,'rgba(255,126,30,0.035)');g.addColorStop(1,'rgba(255,100,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)}
const haloMat=new THREE.SpriteMaterial({map:radialTexture(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.6});
const halo=new THREE.Sprite(haloMat);halo.scale.set(6,6,1);root.add(halo);
// Finite repeated objects, each with a stable phase; they form a new spatial
// composition rather than multiplying an anonymous particle background.
const modules=new THREE.Group();scene.add(modules);const units=[];
const smallFiber=buildFiberShell({seed:103,strands:38,samples:64,radius:1,elongation:[1.03,1.08,.97]});
const smallGeo=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(smallFiber.positions,3));
for(let i=0;i<29;i++){
 const group=new THREE.Group(),m=new THREE.LineBasicMaterial({color:'#ca9855',transparent:true,opacity:.9});
 group.add(new THREE.LineSegments(smallGeo,m));
 const coreMat=new THREE.MeshStandardMaterial({color:'#482e1c',emissive:'#ffb958',emissiveIntensity:.08,roughness:.6});
 group.add(new THREE.Mesh(new THREE.SphereGeometry(.94,16,12),coreMat));
 const glow=new THREE.Sprite(haloMat.clone());glow.scale.set(4,4,1);group.add(glow);
 modules.add(group);units.push({group,m,coreMat,glow,id:i});
}
const linkGeo=new THREE.BufferGeometry();linkGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(28*6),3));
const links=new THREE.LineSegments(linkGeo,new THREE.LineBasicMaterial({color:'#ab783e',transparent:true,opacity:.2}));modules.add(links);

// Titles are rasterized once at export resolution, then composited as Three.js
// planes. Only a handful of designed captions appear; no HTML is captured.
const overlay=new THREE.Scene(),oc=new THREE.OrthographicCamera(-W/2,W/2,H/2,-H/2,0,10);oc.position.z=2;
function label(text,size,{weight=400,color='#edf0ed',spacing=0,mono=false}={}){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');const font=`${weight} ${size}px ${mono?'monospace':'Arial, Helvetica, sans-serif'}`;ctx.font=font;
 const tw=ctx.measureText(text).width+spacing*Math.max(0,text.length-1);c.width=Math.ceil(tw+12);c.height=Math.ceil(size*1.55);ctx.font=font;ctx.fillStyle=color;ctx.textBaseline='middle';
 let x=6;for(const ch of text){ctx.fillText(ch,x,c.height/2);x+=ctx.measureText(ch).width+spacing}
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(c.width,c.height),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,toneMapped:false}));mesh.userData={w:c.width,h:c.height};overlay.add(mesh);return mesh;
}
const factor=W/1920;
const captions=[['A curve.',78],['Find its depth.',78],['Let it become.',78],['Compose a world.',78]].map(([s,z])=>label(s,z*factor,{weight:400}));
const micro=label('MOTION STUDY  /  01',19*factor,{spacing:2.2*factor,mono:true,color:'#89959b'});
const title1=label('MOTION',138*factor,{weight:600,spacing:-3*factor}),title2=label('SKILLS',138*factor,{weight:600,spacing:-3*factor});
const tagline=label('A curve becomes a world.',29*factor,{color:'#b1b8b9'});
const repo=label('github.com/LIghtJUNction/motion-skills',21*factor,{mono:true,color:'#a7b0b5'});
function place(mesh,x,y,opacity=1){mesh.position.set(-W/2+x+mesh.userData.w/2,H/2-y-mesh.userData.h/2,0);mesh.material.opacity=opacity;mesh.visible=opacity>0.001}

const atmosphere=new THREE.Scene();const filter=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
 uniforms:{uT:{value:0},uDark:{value:1}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;uniform float uT;uniform float uDark;void main(){vec2 p=vUv-.5;float vignette=smoothstep(.25,.75,length(p))*mix(.09,.28,uDark);float grain=fract(sin(dot(gl_FragCoord.xy+floor(uT*30.),vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(vec3(grain*.12),vignette+.012);}' }));atmosphere.add(filter);

function look(pos,target){camera.position.set(...pos);camera.lookAt(...target)}
function renderFrame(raw){
 const t=clamp(Number(raw),0,48-1/30);root.position.set(0,0,0);root.rotation.set(0,0,0);root.scale.setScalar(1);
 trace.visible=t<18;band.visible=t>=6&&t<18;bandEdges.visible=t>=6&&t<18;ribs.visible=t>=11.5&&t<21;
 guide.visible=t<6;grid.visible=t<6;fiber.visible=t>=17.7&&t<42;body.visible=t>=20&&t<42;halo.visible=t>=21&&t<42;modules.visible=t>=31.5;
 const pale=t>=6&&t<12;floor.visible=pale;floor.material.color.set(pale?'#e7e5df':'#111a1d');
 scene.background.copy(pale?chalk:black);scene.environmentIntensity=pale?.95:.38;ambient.intensity=pale?1.6:.65;key.intensity=pale?4.5:2.1;rim.intensity=pale?2.3:1.2;
 renderer.toneMappingExposure=pale?1:.95;innerLight.intensity=0;
 trace.material.opacity=t<6?1:1-span(t,6,7);lineGeo.setDrawRange(0,Math.floor((N+1)*ease(span(t,.2,4.4))));
 guideMat.opacity=.27*(1-smooth(span(t,4.5,5.9)));grid.material.opacity=.23;
 mainMat.color.set(pale?'#dedbd1':'#69767e');mainMat.roughness=pale?.22:.3;mainMat.metalness=pale?.9:.8;
 band.scale.set(1,1,1);bandEdges.scale.copy(band.scale);
 for(let i=0;i<ribbonMeshes.length;i++){
  const a=(i-9)/9,exp=ease(span(t,12,16));ribbonMeshes[i].position.set(a*.12*exp,a*.13*exp,a*1.65*exp);
  ribbonMeshes[i].rotation.z=a*.12*exp;ribbonMats[i].opacity=smooth(span(t,11.5,12.5))*(1-smooth(span(t,18.3,20.5)));
 }
 fiberMat.uniforms.uTime.value=t;fiberMat.uniforms.uMorph.value=ease(span(t,18.2,23));fiberMat.uniforms.uGlow.value=smooth(span(t,20,24));fiberMat.uniforms.uOpacity.value=smooth(span(t,17.7,18.7));
 heroFibers.visible=t>=18.2&&t<42;tubeUniform.value=fiberMat.uniforms.uMorph.value;
 body.scale.set(1.03,1.08,.97).multiplyScalar(ease(span(t,20,23)));bodyMat.emissiveIntensity=.7+.12*Math.sin(t*1.4);haloMat.opacity=.22*smooth(span(t,21,24));
 const pulse=phaseOffsetPulse(t,21,5);innerLight.intensity=(t>=20&&t<34)?lerp(1.5,4,pulse):0;
 if(t<6){
  const p=ease(span(t,0,5.6));look([lerp(-.9,0,p),lerp(.6,.4,p),lerp(5.3,10.8,p)],[lerp(-1.5,0,p),.12,.2]);root.rotation.y=.12*Math.sin(t*.3);
 }else if(t<12){
  const p=span(t,6,12);look([lerp(6.7,5.5,p),lerp(3.8,2.8,p),lerp(9.3,8.5,p)],[0,.05,.2]);root.rotation.y=-.13*p;
 }else if(t<18){
  const p=ease(span(t,12,18));look([lerp(4.6,-3.6,p),lerp(2.4,2,p),lerp(10,10.6,p)],[0,.1,.3]);band.visible=t<13.3;bandEdges.visible=true;
 }else if(t<26){
  const p=ease(span(t,18,25.9));look([lerp(-3.6,2.8,p),lerp(2,.7,p),lerp(10.6,6.3,p)],[0,0,.2]);root.rotation.y=lerp(0,.3,p);root.rotation.z=.12*Math.sin(p*Math.PI);ribs.visible=t<20;
 }else if(t<30){
  const p=ease(span(t,26,30));look([lerp(.95,1.25,p),lerp(.5,.65,p),lerp(3.3,3.15,p)],[.5,.1,.15]);root.rotation.y=.3+t*.006;halo.visible=false;bodyMat.emissiveIntensity=.54;renderer.toneMappingExposure=.94;
 }else if(t<34){
  const p=ease(span(t,30,34));look([lerp(1.25,3.9,p),lerp(.65,1.0,p),lerp(3.15,10.5,p)],[0,-.05,.1]);root.position.y=.3*p;root.rotation.y=.48;root.scale.setScalar(1-.62*p);floor.position.y=-2.2;
 }else if(t<42){
  const p=ease(span(t,34,42));look([lerp(3.9,.3,p),lerp(1,1.4,p),lerp(10.5,15,p)],[0,.1,0]);root.scale.setScalar(.38*(1-smooth(span(t,34,35.5))));root.position.y=.3;root.rotation.y=.48;
 }else{
  look([0,.3,13.7],[0,0,0]);root.visible=false;
 }
 root.visible=t<35.5;
 const attr=linkGeo.attributes.position;
 for(const u of units){
  const i=u.id,phase=(i/29)*T;
  const settle=ease(span(t,35.2,41.8)),spread=ease(span(t,31.5,35.8));
  const coil=v(Math.cos(phase)*3.4,Math.sin(phase)*2.4,Math.sin(phase*2)*1.1);
  const target=path.getPoint(i/28).multiplyScalar(1.2);
  const p=coil.multiplyScalar(1-settle).addScaledVector(target,settle).multiplyScalar(spread);
  const end=ease(span(t,42,44));p.x=lerp(p.x,p.x*.65+3.0,end);p.y=lerp(p.y,p.y*.65+.15,end);p.z*=1-end;
  u.group.position.copy(p);u.group.rotation.set(i*.16,t*.12+i*.1,i*.07);
  const radius=lerp(.19,.23,settle)*spread;u.group.scale.setScalar(radius);
  const b=phaseOffsetPulse(t,33.2+i*.22,2.1)+.7*phaseOffsetPulse(t,38.1+i*.11,1.6);
  const final=smooth(span(t,41,44));u.m.color.setRGB(.5+b*.43+final*.25,.29+b*.35+final*.21,.12+b*.15+final*.12);
  u.coreMat.emissiveIntensity=.025+b*.5+final*.14;u.glow.material.opacity=.13+b*.35;
  if(i<28){const ni=units[i+1].group.position;attr.setXYZ(i*2,p.x,p.y,p.z);attr.setXYZ(i*2+1,ni.x,ni.y,ni.z)}
 }
 // Resolve links after all transforms, avoiding frame-order dependence.
 for(let i=0;i<28;i++){const a=units[i].group.position,b=units[i+1].group.position;attr.setXYZ(i*2,a.x,a.y,a.z);attr.setXYZ(i*2+1,b.x,b.y,b.z)}attr.needsUpdate=true;
 links.material.opacity=.17*(1-smooth(span(t,42,44)));
 for(const m of [...captions,micro,title1,title2,tagline,repo])m.visible=false;
 const opening=span(t,.5,1.3)*(1-span(t,4.7,5.5));place(captions[0],120*factor,780*factor,opening);
 const c1=span(t,6.4,7)*(1-span(t,10.5,11.4));captions[1].material.color.set('#172029');place(captions[1],120*factor,780*factor,c1);
 place(captions[2],120*factor,780*factor,span(t,22.4,23.1)*(1-span(t,24.9,25.5)));
 place(captions[3],120*factor,915*factor,span(t,35,35.6)*(1-span(t,38,38.8)));
 if(t<5.5)place(micro,124*factor,108*factor,.7);
 const end=smooth(span(t,42.5,43.8));place(title1,150*factor,305*factor,end);place(title2,150*factor,455*factor,end);
 place(tagline,158*factor,665*factor,smooth(span(t,43.8,44.8)));place(repo,158*factor,895*factor,smooth(span(t,44.5,45.5)));
 filter.material.uniforms.uT.value=t;filter.material.uniforms.uDark.value=pale?0:1;
 renderer.clear();renderer.render(scene,camera);renderer.render(atmosphere,oc);renderer.clearDepth();renderer.render(overlay,oc);
 return {time:t,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,width:W,height:H};
}
window.renderFrame=renderFrame;window.__motionReady=true;window.__motionMeta={duration:48,fps:30,renderer:'Three.js',revision:THREE.REVISION};
renderFrame(Number(Q.get('t')||0));
if(Q.get('play')==='1'){let start=performance.now();function step(now){renderFrame(((now-start)/1000)%48);requestAnimationFrame(step)}requestAnimationFrame(step)}
