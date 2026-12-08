import * as THREE from 'three';
import {sampleMaterialRemoval} from '../../skills/material-event-cinema/scripts/material-removal.mjs';
import {moments,duration,smooth,removalPlan} from './timing.mjs';

const query=new URLSearchParams(location.search),W=Number(query.get('width')||1280),H=Number(query.get('height')||720);
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
document.body.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#d7d5ce');scene.fog=new THREE.Fog('#d7d5ce',12,24);
const camera=new THREE.PerspectiveCamera(33,W/H,.1,60);
scene.add(new THREE.HemisphereLight('#f7f4e8','#8b8a85',1.15));
const envCanvas=document.createElement('canvas');envCanvas.width=1024;envCanvas.height=512;
const ec=envCanvas.getContext('2d'),eg=ec.createLinearGradient(0,0,0,512);eg.addColorStop(0,'#8d9395');eg.addColorStop(.5,'#373b3d');eg.addColorStop(1,'#85847f');ec.fillStyle=eg;ec.fillRect(0,0,1024,512);
ec.fillStyle='#fcf6e3';ec.fillRect(120,70,110,270);ec.fillStyle='#b3c2ca';ec.fillRect(690,90,190,180);
const environment=new THREE.CanvasTexture(envCanvas);environment.mapping=THREE.EquirectangularReflectionMapping;
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(environment).texture;scene.environmentIntensity=.6;environment.dispose();pmrem.dispose();
const key=new THREE.DirectionalLight('#fff8e9',3);key.position.set(-4,6,4);key.castShadow=true;
key.shadow.mapSize.set(1024,1024);key.shadow.radius=5;Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:20});key.shadow.bias=-.0003;key.shadow.normalBias=.02;scene.add(key);
const fill=new THREE.DirectionalLight('#b4c4d0',1.1);fill.position.set(4,2,-3);scene.add(fill);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#d1d0c9',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.92;floor.receiveShadow=true;scene.add(floor);

function noiseTexture(){
 const n=256,data=new Uint8Array(n*n*4);let seed=7281;
 for(let i=0;i<n*n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=205+(seed>>>27);data.set([v,v,v,255],i*4)}
 const tex=new THREE.DataTexture(data,n,n);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(5,2);tex.needsUpdate=true;return tex;
}
const grain=noiseTexture();
const porcelain=new THREE.MeshStandardMaterial({color:'#e9e3cf',roughness:.35,metalness:.16,bumpMap:grain,bumpScale:.007});
const stockMaterial=new THREE.MeshStandardMaterial({color:'#aeae9e',roughness:.76,metalness:.06,bumpMap:grain,bumpScale:.013,side:THREE.DoubleSide});
const cut={value:-.01};
stockMaterial.onBeforeCompile=shader=>{
 shader.uniforms.uCut=cut;
 shader.vertexShader='varying vec3 vMaterial;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMaterial=position;');
 shader.fragmentShader='uniform float uCut;\nvarying vec3 vMaterial;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 float r=clamp(.12+.62*((.44-vMaterial.y)/.88)+.22*(.5+.5*sin(atan(vMaterial.z,vMaterial.x)*5.+vMaterial.y*7.)),0.,1.);
 if(uCut>=r)discard;`);
};
const stock=new THREE.Mesh(new THREE.CylinderGeometry(1.045,1.045,.88,160,32),stockMaterial);stock.castShadow=true;stock.receiveShadow=true;
stock.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});stock.customDepthMaterial.onBeforeCompile=stockMaterial.onBeforeCompile;scene.add(stock);
// A stable finished surface is visible under a temporary exterior skin.
// The skin shader is illustrative; it is not a solid boolean machining solver.
const profile=[[.48,-.32],[.74,-.32],[.81,-.29],[.87,-.23],[.9,-.12],[.9,.16],[.88,.24],[.84,.28],[.62,.28],[.59,.25],[.575,.19],[.575,-.18],[.55,-.25],[.48,-.27]];
const finalBody=new THREE.Mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),160),porcelain);finalBody.castShadow=true;finalBody.receiveShadow=true;scene.add(finalBody);
const inner=new THREE.Mesh(new THREE.CylinderGeometry(.565,.565,.36,100),new THREE.MeshStandardMaterial({color:'#56666c',metalness:.72,roughness:.28,bumpMap:grain,bumpScale:.002}));inner.castShadow=true;inner.receiveShadow=true;scene.add(inner);
const cap=new THREE.Mesh(new THREE.CylinderGeometry(.64,.64,.06,100),new THREE.MeshStandardMaterial({color:'#c8b17b',metalness:.65,roughness:.32}));cap.castShadow=true;inner.add(cap);cap.position.y=.19;
const groove=new THREE.Mesh(new THREE.BoxGeometry(.27,.002,.028),new THREE.MeshStandardMaterial({color:'#424744',roughness:.8}));groove.position.y=.222;inner.add(groove);

const count=removalPlan.samples.length;
const fragments=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#b7b7a4',roughness:.85,metalness:.03}),count);fragments.castShadow=false;fragments.frustumCulled=false;scene.add(fragments);
const temp=new THREE.Object3D();
const trace=new THREE.Group();scene.add(trace);
function traceLoop(radius,y,from=0,to=Math.PI*2){
 const points=[];for(let i=0;i<=120;i++){const a=from+(to-from)*i/120;points.push(new THREE.Vector3(radius*Math.cos(a),y,radius*Math.sin(a)))}
 const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#48545a',transparent:true,opacity:0}));trace.add(line);return line;
}
traceLoop(.9,.166);traceLoop(.617,.284);traceLoop(.575,.205,.08,Math.PI*1.65);
const linePoints=[new THREE.Vector3(-1.1,.29,0),new THREE.Vector3(1.1,.29,0)];
trace.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePoints),new THREE.LineBasicMaterial({color:'#5a676b',transparent:true,opacity:0})));

const labelCanvas=document.createElement('canvas');labelCanvas.width=1024;labelCanvas.height=128;
const labelCtx=labelCanvas.getContext('2d');labelCtx.font='500 53px Arial';labelCtx.fillStyle='#313a35';labelCtx.fillText('MATERIAL / PROCESS',0,55);labelCtx.font='400 35px Arial';labelCtx.fillStyle='#4b554e';labelCtx.fillText('Removal. Contact. Settling.',0,106);
const labelTexture=new THREE.CanvasTexture(labelCanvas),labelMat=new THREE.SpriteMaterial({map:labelTexture,transparent:true,depthTest:false,opacity:0});
const label=new THREE.Sprite(labelMat);label.scale.set(4.15,.52,1);label.position.set(.1,-.91,.75);scene.add(label);

function renderFrame(seconds){
 const t=Math.max(0,Math.min(duration,seconds));
 cut.value=(t-moments.removeStart)/(moments.removeEnd-moments.removeStart);
 stock.visible=t<moments.removeEnd;
 inner.visible=t>=moments.insertStart;
 const insert=smooth((t-moments.insertStart)/(moments.contact-moments.insertStart));
 inner.position.y=.12+1.65*(1-insert);inner.rotation.y=-.15+.15*insert;
 const states=sampleMaterialRemoval(removalPlan,t).samples;
 for(let i=0;i<states.length;i++){
  const s=states[i],visible=s.state==='debris';
  if(visible){temp.position.set(...s.position);const age=t-s.removeAt;temp.rotation.set(age*.8+i*.17,age*.5+i*.21,age*.6);const k=.025*s.opacity;temp.scale.set(k*.7,k*1.1,k*.45)}else{temp.position.set(0,0,0);temp.scale.set(0,0,0)}
  temp.updateMatrix();fragments.setMatrixAt(i,temp.matrix);
 }
 fragments.instanceMatrix.needsUpdate=true;
 const overview=smooth((t-10.6)/2.5),angle=.55+.08*Math.min(t,7)+.11*overview;
 const distance=5.45+.55*overview;
 camera.position.set(Math.sin(angle)*distance,3.6+.6*overview,Math.cos(angle)*distance);camera.lookAt(0,.08,0);
 const opacity=.32*smooth((t-moments.traceStart)/.7)*(1-smooth((t-13.9)/.7));
 trace.children.forEach(l=>l.material.opacity=opacity);
 labelMat.opacity=.85*smooth((t-14.1)/.8);
 renderer.render(scene,camera);
 return {seconds:t,stockVisible:stock.visible,contact:t>=moments.contact,debris:states.filter(s=>s.state==='debris').length};
}
window.renderFrame=renderFrame;window.__motionReady=true;window.__motionMeta={duration,kind:'illustrative-surface-removal-study',speech:false};renderFrame(0);
