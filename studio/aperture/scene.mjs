import * as THREE from '/node_modules/three/build/three.module.js';
import {DURATION, SCENE, clamp, interval, lerp, stageAt} from './plan.mjs';

const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// One clock owns construction, appearance and camera. No simulation, external
// images, downloaded HDRI, animation loop or previous frame is required.
export function createFilm(canvas, width = 1920, height = 1080) {
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d', {alpha: false});
  if (!ctx) throw new Error('APERTURE requires a fresh canvas with a 2D context.');
  const webgl = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({canvas: webgl, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(1); renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#08121d');
  scene.fog = new THREE.Fog('#08121d', 15, 36);
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.035, 70);
  const materials = [], geometries = new Set(), textures = [], components = [], instances = [], traces = [];
  const constructionRoot = new THREE.Group(); scene.add(constructionRoot);
  const detailRoot = new THREE.Group(); scene.add(detailRoot);
  const scratchObject = new THREE.Object3D();
  const gray = new THREE.Color('#8c959d');
  const identities = {base: '#7a9caa', structure: '#b5c8d0', mechanism: '#c7a0b3', bezel: '#d1a77c', iris: '#9fbca1', detail: '#b3aad0'};
  const offsets = {base: 0, structure: 0.08, mechanism: 0.22, bezel: 0.30, iris: 0.42, detail: 0.51};

  function keepGeometry(g) {geometries.add(g); return g;}
  function metal(color, roughness, metalness, category = 'structure', extra = {}) {
    const mat = new THREE.MeshStandardMaterial({color: gray, roughness: 0.79, metalness: 0, ...extra});
    mat.userData = {finish: new THREE.Color(color), roughness, metalness, category, diagnostic: new THREE.Color(identities[category]), delay: offsets[category]};
    materials.push(mat); return mat;
  }
  function mesh(g, mat, parent = constructionRoot, shadows = true) {
    const m = new THREE.Mesh(keepGeometry(g), mat); parent.add(m);
    m.castShadow = shadows; m.receiveShadow = true; return m;
  }
  function animate(m, id, start, end, offset = V(), spin = 0, grow = false) {
    components.push({id, mesh: m, start, end, final: m.position.clone(), rotation: m.rotation.clone(), offset, spin, grow});
    return m;
  }
  function instanced(g, mat, specs, id, shadows = true, parent = constructionRoot) {
    const m = new THREE.InstancedMesh(keepGeometry(g), mat, specs.length);
    m.castShadow = shadows; m.receiveShadow = true; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(m);
    instances.push({id, mesh: m, specs}); return m;
  }
  function box(w, h, d, bevel = 0.018) {
    const s = new THREE.Shape();
    s.moveTo(-w/2, -h/2); s.lineTo(w/2, -h/2); s.lineTo(w/2, h/2); s.lineTo(-w/2, h/2); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1});
    g.translate(0, 0, -d/2); return g;
  }
  function roundedDeck(w, d, h, r) {
    const s = new THREE.Shape(), x = -w/2, y = -d/2;
    s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r);
    s.lineTo(x+w,y+d-r); s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);
    s.lineTo(x+r,y+d); s.quadraticCurveTo(x,y+d,x,y+d-r);
    s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth:h, bevelEnabled:true, bevelThickness:0.025, bevelSize:0.025, bevelSegments:2, curveSegments:8});
    g.translate(0,0,-h/2); g.rotateX(-Math.PI/2); return g;
  }
  function annulus(outer, inner, depth, {span = TAU, gap = 0, bevel = 0.012, hole = false} = {}) {
    const s = new THREE.Shape(), a = gap / 2, b = span - gap / 2;
    s.moveTo(Math.cos(a)*outer, Math.sin(a)*outer);
    s.absarc(0,0,outer,a,b,false);
    if (span < TAU - 0.001) {
      s.lineTo(Math.cos(b)*inner,Math.sin(b)*inner); s.absarc(0,0,inner,b,a,true); s.closePath();
    } else {
      s.closePath(); const h = new THREE.Path(); h.absarc(0,0,inner,0,TAU,true); s.holes.push(h);
    }
    if (hole) {
      const h = new THREE.Path(), r = (outer+inner)/2, theta = span/2;
      h.absarc(Math.cos(theta)*r,Math.sin(theta)*r,0.024,0,TAU,true); s.holes.push(h);
    }
    const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: bevel > 0, bevelThickness:bevel, bevelSize:bevel, bevelSegments:2, steps:1, curveSegments:span < 1 ? 10 : 48});
    g.translate(0,0,-depth/2); return g;
  }
  function mergeGeometries(parts) {
    const arrays = {position: [], normal: [], uv: []};
    for (const source of parts) {
      const g = source.index ? source.toNonIndexed() : source;
      for (const name of Object.keys(arrays)) arrays[name].push(...g.attributes[name].array);
      if (g !== source) g.dispose(); source.dispose();
    }
    const g = new THREE.BufferGeometry();
    for (const name of Object.keys(arrays)) g.setAttribute(name, new THREE.Float32BufferAttribute(arrays[name], name === 'uv' ? 2 : 3));
    g.computeBoundingSphere(); return g;
  }

  // A small deterministic brushed roughness map keeps highlights directional.
  const brushCanvas = document.createElement('canvas'); brushCanvas.width = 256; brushCanvas.height = 256;
  const bc = brushCanvas.getContext('2d'); bc.fillStyle = '#dedede'; bc.fillRect(0,0,256,256);
  let seed = 1637;
  for (let y = 0; y < 256; y++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = 176 + (seed >>> 24) * 0.29;
    bc.fillStyle = `rgb(${n},${n},${n})`; bc.fillRect(0,y,256,1);
  }
  const brush = new THREE.CanvasTexture(brushCanvas); brush.wrapS = brush.wrapT = THREE.RepeatWrapping; brush.repeat.set(4,8); textures.push(brush);

  // Authored photographic reflection cards, generated locally and filtered once.
  const envCanvas = document.createElement('canvas'); envCanvas.width = 768; envCanvas.height = 384;
  const ec = envCanvas.getContext('2d'), eg = ec.createLinearGradient(0,0,0,384);
  eg.addColorStop(0,'#4b5a70'); eg.addColorStop(0.4,'#172536'); eg.addColorStop(0.62,'#111b28'); eg.addColorStop(1,'#263241');
  ec.fillStyle = eg; ec.fillRect(0,0,768,384);
  ec.fillStyle = '#fff4dc'; ec.fillRect(90,30,72,253);
  ec.fillStyle = '#dbeaff'; ec.fillRect(498,42,108,202);
  ec.fillStyle = '#ffffff'; ec.fillRect(264,12,200,24);
  ec.fillStyle = '#ba8c51'; ec.fillRect(655,153,14,105);
  const envTexture = new THREE.CanvasTexture(envCanvas); envTexture.colorSpace = THREE.SRGBColorSpace; envTexture.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer), environment = pmrem.fromEquirectangular(envTexture);
  scene.environment = environment.texture; scene.environmentIntensity = 0.6;
  envTexture.dispose(); pmrem.dispose();

  const hemisphere = new THREE.HemisphereLight('#d5e1ef', '#172538', 1.1); scene.add(hemisphere);
  const key = new THREE.DirectionalLight('#f7e9d7', 3.1); key.position.set(-4.5,8,5.5);
  key.castShadow = true; key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera, {left:-5,right:5,top:5,bottom:-5,near:0.5,far:18});
  key.shadow.normalBias = 0.018; key.shadow.bias = -0.00025; key.target.position.set(0,1.5,0); scene.add(key,key.target);
  const rim = new THREE.DirectionalLight('#a6cbff', 1.65); rim.position.set(4.5,5.2,-4.6); scene.add(rim);
  const frontFill = new THREE.DirectionalLight('#e4edff', 0.55); frontFill.position.set(1,3,8); scene.add(frontFill);
  const amber = new THREE.PointLight('#ffbd64', 0, 5.5, 2); amber.position.set(0,SCENE.coreY,0.65); scene.add(amber);
  const rearAmber = new THREE.PointLight('#ffc780', 0, 5.5, 2); rearAmber.position.set(0,SCENE.coreY,-0.6); scene.add(rearAmber);
  const floorMat = new THREE.MeshStandardMaterial({color:'#101d2a',roughness:0.38,metalness:0.24});
  const floor = mesh(new THREE.PlaneGeometry(120,120),floorMat,scene,false); floor.rotation.x = -Math.PI/2; floor.position.y = -0.105;

  const baseMat = metal('#152638',0.31,0.58,'base');
  const deckMat = metal('#263744',0.43,0.32,'base');
  const ivory = metal('#e6e2d8',0.29,0.18,'structure');
  const silver = metal('#aebbc8',0.26,0.89,'mechanism',{roughnessMap:brush});
  const navy = metal('#182a3d',0.29,0.77,'mechanism');
  const brass = metal('#c9a575',0.24,0.88,'bezel',{roughnessMap:brush});
  const gasket = metal('#172131',0.46,0.35,'detail');
  const bladeMat = metal('#536372',0.27,0.91,'iris',{roughnessMap:brush});
  const boltMat = metal('#b8c3cb',0.22,0.95,'detail');
  const grooveMat = metal('#091522',0.42,0.5,'detail');
  const lightMat = new THREE.MeshStandardMaterial({color:'#f6dbad',roughness:0.34,metalness:0.25,emissive:'#ffbd64',emissiveIntensity:0});
  const floorLightMat = new THREE.MeshStandardMaterial({color:'#dbc59f',roughness:0.4,metalness:0.3,emissive:'#ffbd64',emissiveIntensity:0});

  const base = mesh(roundedDeck(5.85,5.05,0.14,0.2),baseMat); base.position.y = 0.005;
  animate(base,'base-shell',3.55,4.55,V(0,-0.2,0),0,true);
  const deck = mesh(roundedDeck(3.58,4.62,0.042,0.1),deckMat); deck.position.y = 0.118;
  animate(deck,'central-deck',3.9,4.8,V(0,0.3,0));
  for (const side of [-1,1]) {
    const rail = mesh(box(0.51,0.075,4.43,0.024),silver); rail.position.set(side*2.055,0.14,0);
    animate(rail,`foundation-rail-${side}`,4.05,5.0,V(side*0.45,0.48,0));
    const slot = mesh(box(0.024,0.007,4.16,0.002),grooveMat,detailRoot,false); slot.position.set(side*2.055,0.194,0);
    animate(slot,`rail-slot-${side}`,15.7,16.4,V(0,0.08,0));
  }

  const feet = [], footBolts = [];
  const ribRest = [];
  for (let i = 0; i < SCENE.ribCount; i++) {
    const z = -1.8+i*0.6, distance = Math.abs(i-3)/3, R = SCENE.outerRadius-0.07*distance, h = SCENE.shoulder-0.035*distance;
    const order = 6-i, t0 = 4.75+order*0.47;
    ribRest.push({R,h,z,t0});
    for (const side of [-1,1]) {
      const x = side*(R-0.095);
      feet.push({p:[x,0.265,z],r:[0,0,0],offset:[side*0.16,0.52,0],start:4.05+order*0.10,end:4.95+order*0.10});
      for (const dx of [-0.105,0.105]) for (const dz of [-0.12,0.12]) footBolts.push({p:[x+dx,0.356,z+dz],r:[0,0,0],offset:[0,0.11,0],start:15.2+order*0.035,end:16.1+order*0.035});
      const leg = mesh(box(0.19,h,0.135,0.022),ivory);
      leg.position.set(x,SCENE.archBaseY+h/2,z);
      animate(leg,`rib-${i}-${side<0?'left':'right'}-post`,t0,t0+1.1,V(side*0.48,1.35,0),side*0.06);
    }
    const segments = [];
    for (let j = 0; j < 7; j++) {
      const g = annulus(R,R-0.19,0.135,{span:Math.PI/7,gap:0.008,bevel:0.021});
      g.rotateZ(j*Math.PI/7); segments.push(g);
    }
    const crown = mesh(mergeGeometries(segments),ivory); crown.position.set(0,SCENE.archBaseY+h,z);
    animate(crown,`rib-${i}-segmented-crown`,t0+0.24,t0+1.68,V(0,1.72,0),0);
  }
  instanced(box(0.32,0.135,0.34,0.018),navy,feet,'fourteen-footing-sockets');
  instanced(new THREE.CylinderGeometry(0.026,0.026,0.021,6),boltMat,footBolts,'recessed-foundation-fasteners',false,detailRoot);

  for (const side of [-1,1]) {
    const tie = mesh(box(0.085,0.11,3.84,0.015),silver); tie.position.set(side*2.04,0.68,0);
    animate(tie,`lower-longitudinal-tie-${side}`,9.0,10.6,V(side*0.55,0.22,0));
  }
  const spineCurve = new THREE.CatmullRomCurve3(ribRest.map(({R,h,z}) => V(0,SCENE.archBaseY+h+R+0.012,z)));
  const topTie = mesh(new THREE.TubeGeometry(spineCurve,40,0.034,8,false),brass);
  animate(topTie,'crown-longitudinal-tie',9.3,10.6,V(0,0.65,0));

  // The optical core is suspended on real lateral trunnions, not a filled disk.
  const coreY = SCENE.coreY, coreZ = SCENE.coreZ;
  const shafts = [], shaftCollars = [];
  for (const side of [-1,1]) {
    shafts.push({p:[side*1.62,coreY,coreZ],r:[0,0,Math.PI/2],offset:[side*0.55,0.25,0],start:10.75,end:12.2});
    for (const x of [1.29,1.91]) shaftCollars.push({p:[side*x,coreY,coreZ],r:[0,Math.PI/2,0],offset:[side*0.4,0,0],start:11.15,end:12.2});
  }
  instanced(new THREE.CylinderGeometry(0.075,0.075,0.7,24),silver,shafts,'suspension-trunnions');
  instanced(annulus(0.14,0.077,0.06,{bevel:0.008}),brass,shaftCollars,'trunnion-bearing-collars');

  const outerSpecs = [], rearSpecs = [], finSpecs = [], bezelBolts = [], rearBolts = [];
  for (let i = 0; i < 12; i++) {
    const angle = i*TAU/12, mid = angle+TAU/24, order = i;
    outerSpecs.push({p:[0,coreY,0.205],r:[0,0,angle],offset:[Math.cos(mid)*0.82,Math.sin(mid)*0.82,0.75],start:11.8+order*0.07,end:13.5+order*0.07,spin:0.16});
    rearSpecs.push({p:[0,coreY,-0.225],r:[0,0,angle],offset:[Math.cos(mid)*0.55,Math.sin(mid)*0.55,-0.8],start:11.5+order*0.065,end:13.05+order*0.065,spin:-0.14});
    finSpecs.push({p:[Math.cos(mid)*1.075,coreY+Math.sin(mid)*1.075,-0.01],r:[0,0,mid],offset:[Math.cos(mid)*0.95,Math.sin(mid)*0.95,0.08],start:12.6+order*0.06,end:14.25+order*0.06,spin:0.08});
    bezelBolts.push({p:[Math.cos(mid)*1.175,coreY+Math.sin(mid)*1.175,0.315],r:[Math.PI/2,0,0],offset:[0,0,0.24],start:15.45+order*0.035,end:16.55+order*0.035});
    rearBolts.push({p:[Math.cos(mid)*1.175,coreY+Math.sin(mid)*1.175,-0.335],r:[Math.PI/2,0,0],offset:[0,0,-0.24],start:15.3+order*0.035,end:16.4+order*0.035});
  }
  instanced(annulus(1.255,1.095,0.14,{span:TAU/12,gap:0.027,bevel:0.016,hole:true}),brass,outerSpecs,'twelve-machined-front-bezel-sectors');
  instanced(annulus(1.255,1.095,0.14,{span:TAU/12,gap:0.027,bevel:0.016,hole:true}),silver,rearSpecs,'twelve-machined-rear-bezel-sectors');
  instanced(box(0.24,0.045,0.315,0.008),navy,finSpecs,'twelve-radial-spacers');
  const boltGeometry = new THREE.CylinderGeometry(0.022,0.022,0.022,6);
  instanced(boltGeometry,boltMat,bezelBolts,'front-bezel-fasteners',false,detailRoot);
  instanced(boltGeometry,boltMat,rearBolts,'rear-bezel-fasteners',false,detailRoot);

  const bladeShape = new THREE.Shape();
  const polar = (r,a) => [Math.cos(a)*r,Math.sin(a)*r];
  const bladePoints = [polar(0.49,-0.23),polar(0.83,-0.45),polar(1.005,-0.17),polar(0.985,0.52),polar(0.60,0.53),polar(0.48,0.17)];
  bladePoints.forEach((p,i) => i ? bladeShape.lineTo(...p) : bladeShape.moveTo(...p)); bladeShape.closePath();
  const bladeGeometry = new THREE.ExtrudeGeometry(bladeShape,{depth:0.023,bevelEnabled:true,bevelThickness:0.008,bevelSize:0.008,bevelSegments:2,steps:1});
  const bladeSpecs = Array.from({length:9},(_,i) => {
    const angle = i*TAU/9;
    return {p:[0,coreY,0.005+i*0.0024],r:[0,0,angle],offset:[Math.cos(angle)*0.65,Math.sin(angle)*0.65,0.65],start:13.15+i*0.085,end:14.9+i*0.085,spin:-0.22,iris:true};
  });
  instanced(bladeGeometry,bladeMat,bladeSpecs,'nine-overlapping-iris-leaves');

  const fineRings = [
    {id:'front-retaining-ring',outer:1.084,inner:1.014,z:0.166,mat:silver,start:15.0},
    {id:'rear-retaining-ring',outer:1.084,inner:1.014,z:-0.165,mat:brass,start:15.15},
    {id:'front-recessed-gasket',outer:1.102,inner:1.073,z:0.135,mat:gasket,start:15.35},
    {id:'rear-recessed-gasket',outer:1.102,inner:1.073,z:-0.135,mat:gasket,start:15.5},
  ];
  for (const f of fineRings) {
    const r = mesh(annulus(f.outer,f.inner,0.026,{bevel:0.006}),f.mat,detailRoot);
    r.position.set(0,coreY,f.z); animate(r,f.id,f.start,f.start+1.15,V(0,0,Math.sign(f.z)*0.46));
  }
  const crownLight = mesh(new THREE.TorusGeometry(1.027,0.016,8,96),lightMat,detailRoot,false); crownLight.position.set(0,coreY,0.198);
  animate(crownLight,'front-integrated-light-ring',16.0,17.1,V(0,0,0.2));
  const rearLight = mesh(new THREE.TorusGeometry(1.027,0.016,8,96),lightMat,detailRoot,false); rearLight.position.set(0,coreY,-0.198);
  animate(rearLight,'rear-integrated-light-ring',16.05,17.15,V(0,0,-0.2));

  const pinSpecs = [];
  for (let i = 0; i < 9; i++) {
    const a = i*TAU/9;
    pinSpecs.push({p:[Math.cos(a)*0.935,coreY+Math.sin(a)*0.935,0.103],r:[Math.PI/2,0,0],offset:[0,0,0.15],start:15.9+i*0.035,end:16.8+i*0.035,carrier:true});
  }
  instanced(new THREE.CylinderGeometry(0.029,0.029,0.018,12),brass,pinSpecs,'iris-pivot-hardware',false,detailRoot);

  const floorLines = [];
  for (const side of [-1,1]) {
    floorLines.push({p:[side*1.55,0.151,0],r:[0,0,0],offset:[0,0.08,0],start:16.25,end:17.25});
  }
  instanced(box(0.018,0.01,4.30,0.002),floorLightMat,floorLines,'recessed-runway-light-strips',false,detailRoot);
  const crossLine = mesh(box(3.11,0.01,0.018,0.002),floorLightMat,detailRoot,false); crossLine.position.set(0,0.151,-2.15);
  animate(crossLine,'rear-light-crossbar',16.35,17.35,V(0,0.08,0));

  // Late-arriving split collars make the real crown seams readable in the
  // overhead finished view. They are physical geometry, not a wire overlay.
  const seamClips = [];
  for (let i = 0; i < ribRest.length; i++) {
    const {R,h,z} = ribRest[i];
    for (const j of [2,4,6]) {
      const a = j*Math.PI/7;
      seamClips.push({p:[Math.cos(a)*(R-0.095),SCENE.archBaseY+h+Math.sin(a)*(R-0.095),z+0.087],r:[0,0,a-Math.PI/2],offset:[0,0,0.12],start:15.7+i*0.06,end:16.75+i*0.06});
    }
  }
  instanced(box(0.105,0.23,0.021,0.006),silver,seamClips,'twenty-one-arch-joint-collars',false,detailRoot);

  class ArchCurve extends THREE.Curve {
    constructor(R,h,z) {super(); this.R=R; this.h=h; this.z=z;}
    getPoint(t,target = new THREE.Vector3()) {
      const {R,h,z} = this, s = t*(h*2+Math.PI*R);
      if (s < h) return target.set(-R,SCENE.archBaseY+s,z);
      if (s < h+Math.PI*R) {const a=Math.PI-(s-h)/R; return target.set(Math.cos(a)*R,SCENE.archBaseY+h+Math.sin(a)*R,z);}
      return target.set(R,SCENE.archBaseY+h-(s-h-Math.PI*R),z);
    }
  }
  function trace(curve, radius, start, end, fadeStart, fadeEnd, color = '#a9c8df', initial = 0) {
    const geometry = new THREE.TubeGeometry(curve,112,radius,5,false);
    const mat = new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.8,depthWrite:false});
    const object = mesh(geometry,mat,scene,false); object.receiveShadow = false;
    traces.push({object,start,end,fadeStart,fadeEnd,initial,total:geometry.index.count}); return object;
  }
  for (let i = 0; i < ribRest.length; i++) {
    const {R,h,z,t0}=ribRest[i], order=6-i;
    trace(new ArchCurve(R-0.095,h,z),order===0?0.019:0.011,0.0+order*0.19,1.95+order*0.19,t0+0.35,t0+1.68,order===0?'#e1e4df':'#b6cede',order===0?1:0);
    trace(new ArchCurve(R-0.19,h,z),order===0?0.009:0.0055,0.25+order*0.19,2.45+order*0.19,t0+0.35,t0+1.68,'#6f98b7',order===0?0.78:0);
  }
  const deckPoints = [V(-2.9,0.0,2.48),V(2.9,0.0,2.48),V(2.9,0.0,-2.48),V(-2.9,0.0,-2.48),V(-2.9,0.0,2.48)];
  const deckCurve = new THREE.CurvePath();
  for(let i=0;i<4;i++) deckCurve.add(new THREE.LineCurve3(deckPoints[i],deckPoints[i+1]));
  trace(deckCurve,0.009,0,1.7,3.7,4.6,'#819eb8',0.25);
  for (const radius of [1.25,0.49]) {
    const points = Array.from({length:97},(_,i) => V(Math.cos(i/96*TAU)*radius,coreY+Math.sin(i/96*TAU)*radius,0));
    trace(new THREE.CatmullRomCurve3(points),0.0085,1.65,3.7,12.3,15.6,'#d7b98b');
  }
  for (const side of [-1,1]) trace(new THREE.LineCurve3(V(side*1.25,coreY,0),V(side*1.99,coreY,0)),0.007,2.4,3.5,10.9,12.3,'#9eb6cd');

  const vignette = document.createElement('canvas'); vignette.width=width; vignette.height=height;
  const vc=vignette.getContext('2d'), vg=vc.createRadialGradient(width*.51,height*.43,height*.15,width*.51,height*.43,width*.68);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(0.68,'rgba(0,0,0,0.035)'); vg.addColorStop(1,'rgba(0,0,0,0.28)');
  vc.fillStyle=vg; vc.fillRect(0,0,width,height);
  const aim = new THREE.Vector3();

  function sampleCamera(t) {
    let shot, u, fov;
    if (t < 4) {
      shot='spatial-birth'; u=interval(t,0,4);
      camera.position.set(lerp(6.25,5.6,u),lerp(4.75,4.4,u),lerp(8.2,7.9,u)); aim.set(0,1.65,0); fov=34;
    } else if (t < 11) {
      shot='structural-arc'; u=interval(t,4,11);
      const a=lerp(0.6166,-0.245,u), r=lerp(9.683,8.46,u);
      camera.position.set(Math.sin(a)*r,lerp(4.4,2.8,u),Math.cos(a)*r); aim.set(0,lerp(1.65,1.76,u),0); fov=34;
    } else if (t < 18) {
      shot='optical-assembly'; u=interval(t,11,18);
      camera.position.set(lerp(3.3,0.9,u),lerp(3.0,2.45,u),lerp(6.0,4.4,u)); aim.set(0,2.18,0); fov=37;
    } else if (t < 24) {
      shot='material-light-orbit'; u=interval(t,18,24);
      camera.position.set(lerp(0.9,3.5,u),lerp(2.45,2.8,u),lerp(4.4,5.2,u)); aim.set(0,lerp(2.18,2.1,u),0); fov=37;
    } else if (t < 28) {
      shot='first-bay-entry-and-iris-detail';
      // The front rib is at z=1.8. This move crosses its actual empty bay,
      // holds safely at z=1.65, then exits the same opening. It never crosses
      // a rib, a leaf, or the optical ring at z=0; the lens widens on approach
      // to preserve an appreciable annulus around the true central aperture.
      if(t<26) {
        u=interval(t,24,26);
        camera.position.set(lerp(0.6,-0.25,u),lerp(2.5,2.37,u),lerp(4.4,1.65,u));
        aim.set(lerp(0,0.08,u),2.16,0.04); fov=lerp(43,80,u);
      } else if(t<26.65) {
        u=interval(t,26,26.65);
        camera.position.set(lerp(-0.25,-0.10,u),lerp(2.37,2.4,u),1.65);
        aim.set(0.08,2.16,0.04); fov=80;
      } else {
        u=interval(t,26.65,28);
        camera.position.set(lerp(-0.10,-1.0,u),lerp(2.4,2.5,u),lerp(1.65,3.1,u));
        aim.set(lerp(0.08,0.05,u),lerp(2.16,2.19,u),0.04); fov=lerp(80,48,u);
      }
    } else if (t < 31.6) {
      shot='vault-crane'; u=interval(t,28,31.6);
      const a=lerp(1.04,2.46,u), r=lerp(6.45,6.4,u);
      camera.position.set(Math.sin(a)*r,lerp(6.35,5.05,u),Math.cos(a)*r); aim.set(0,1.73,0); fov=40;
    } else if (t < 35) {
      shot='reverse-mechanism'; u=interval(t,31.6,35);
      camera.position.set(lerp(-4.7,-4.8,u),lerp(1.9,2.75,u),lerp(-5.8,-6.9,u)); aim.set(0,1.92,0); fov=33;
    } else {
      shot='hero'; u=interval(t,35,37.8);
      camera.position.set(lerp(3.15,2.8,u),lerp(3.2,3.0,u),lerp(10.1,10.2,u)); aim.set(0,lerp(1.22,1.2,u),0); fov=35;
    }
    camera.fov=fov; camera.up.set(0,1,0); camera.lookAt(aim); camera.updateProjectionMatrix();
    return {shot,position:camera.position.toArray(),target:aim.toArray(),fov,near:camera.near};
  }

  const pivotIn = new THREE.Matrix4().makeTranslation(0.935,0,0), pivotOut = new THREE.Matrix4().makeTranslation(-0.935,0,0), irisRotation = new THREE.Matrix4();
  function drawTitle(t) {
    const alpha=interval(t,36.05,36.85); if(alpha<=0)return;
    const scale=height/1080, x=width*0.073, y=height*0.92;
    ctx.save(); ctx.globalAlpha=alpha*0.91; ctx.fillStyle='#e9e7e0';
    ctx.font=`500 ${64*scale}px Arial, sans-serif`; ctx.textBaseline='alphabetic';
    let offset=0;
    for(const char of 'APERTURE') {ctx.fillText(char,x+offset,y); offset+=ctx.measureText(char).width+7.5*scale;}
    ctx.restore();
  }

  const film = {
    info: {title:'APERTURE / 从线到光', duration:DURATION, evidence:'authored reconstructed presentation', engine:`Three.js ${THREE.REVISION}`, renderer:'WebGL; ACES filmic; local PMREM cards; physical metal/roughness; real shadow map', shadowMap:1024, externalAssets:0, opening:'A true open nine-leaf iris, with no central opaque disk.', components:components.length, instanceGroups:instances.length},
    render(seconds) {
      const t=Math.max(0,Math.min(DURATION,Number.isFinite(seconds)?seconds:0));
      const diagnostic=interval(t,16.05,16.75)*(1-interval(t,18.0,18.8));
      const surface=interval(t,18,21.8), illumination=interval(t,22.2,24);
      for (const mat of materials) {
        const d=mat.userData, f=interval(t,18+d.delay,21.3+d.delay);
        mat.color.copy(gray).lerp(d.diagnostic,diagnostic).lerp(d.finish,f);
        mat.roughness=lerp(0.79,d.roughness,f); mat.metalness=d.metalness*f;
      }
      let complete=0;
      for (const part of components) {
        const p=interval(t,part.start,part.end); part.mesh.visible=p>0;
        part.mesh.position.copy(part.final).addScaledVector(part.offset,1-p);
        part.mesh.rotation.copy(part.rotation); part.mesh.rotation.z+=part.spin*(1-p);
        if (part.grow) part.mesh.scale.set(1,Math.max(0.002,p),1); else part.mesh.scale.set(1,1,1);
        if(p===1)complete++;
      }
      const irisOpen=0.145*interval(t,22.2,23.7), irisTravel=0.10*interval(t,24,35);
      for (const group of instances) {
        let visible=false;
        group.specs.forEach((s,i) => {
          const p=interval(t,s.start,s.end); visible ||= p>0;
          scratchObject.position.set(s.p[0]+s.offset[0]*(1-p),s.p[1]+s.offset[1]*(1-p),s.p[2]+s.offset[2]*(1-p));
          if(s.carrier) {
            const x=s.p[0], y=s.p[1]-coreY;
            scratchObject.position.x=x*Math.cos(irisTravel)-y*Math.sin(irisTravel);
            scratchObject.position.y=coreY+x*Math.sin(irisTravel)+y*Math.cos(irisTravel);
          }
          scratchObject.rotation.set(s.r[0],s.r[1],s.r[2]+(s.spin||0)*(1-p)+(s.iris?irisTravel:0));
          scratchObject.scale.setScalar(p>0?1:0); scratchObject.updateMatrix();
          if(s.iris) {irisRotation.makeRotationZ(irisOpen); scratchObject.matrix.multiply(pivotIn).multiply(irisRotation).multiply(pivotOut);}
          group.mesh.setMatrixAt(i,scratchObject.matrix);
        });
        group.mesh.visible=visible; group.mesh.instanceMatrix.needsUpdate=true;
      }
      for (const tr of traces) {
        const p=Math.max(tr.initial,interval(t,tr.start,tr.end)), opacity=(1-interval(t,tr.fadeStart,tr.fadeEnd))*0.82;
        tr.object.visible=opacity>0.001&&p>0;
        tr.object.material.opacity=opacity;
        tr.object.geometry.setDrawRange(0,Math.floor(tr.total*p/30)*30);
      }
      lightMat.emissiveIntensity=2.6*illumination; floorLightMat.emissiveIntensity=1.45*illumination;
      hemisphere.intensity=lerp(1.15,0.72,illumination);
      key.intensity=lerp(2.65,3.6,illumination); rim.intensity=lerp(1.1,2.25,illumination); frontFill.intensity=lerp(0.5,0.7,illumination);
      amber.intensity=9.5*illumination; rearAmber.intensity=7.5*illumination;
      scene.environmentIntensity=lerp(0.40,0.82,surface);
      renderer.toneMappingExposure=lerp(1.03,1.08,illumination);
      const cameraState=sampleCamera(t);
      renderer.render(scene,camera);
      ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
      ctx.drawImage(webgl,0,0,width,height); ctx.drawImage(vignette,0,0); drawTitle(t);
      return {time:t,stage:stageAt(t),construction:{settledComponents:complete,totalComponents:components.length,structure:interval(t,4,10.6),optics:interval(t,11,15.6),refinement:interval(t,15,17.35)},look:{diagnostic,surface,illumination},camera:cameraState,finalHold:t>=37.8};
    },
    dispose() {
      for(const g of geometries) g.dispose();
      const unique=new Set([...materials,floorMat,lightMat,floorLightMat,...traces.map(t=>t.object.material)]); for(const m of unique)m.dispose();
      for(const t of textures)t.dispose(); environment.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
  return film;
}
