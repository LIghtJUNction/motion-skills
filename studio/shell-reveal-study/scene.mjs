import * as THREE from 'three';

// Picture and sound resolve the same event IDs. Phase durations are relative;
// there is no second copy of the absolute release times in this scene.
const response = await fetch(new URL('./plan.json', import.meta.url));
if (!response.ok) throw Error(`Cannot read the shared plan: ${response.status}`);
const plan = await response.json();
const eventMap = new Map(plan.events.map(event => [event.id, event]));
const cycles = plan.study.cycles.map(cycle => {
  const event = eventMap.get(cycle.event);
  if (!event || !Number.isFinite(event.at)) throw Error(`Missing event ${cycle.event}`);
  if (![cycle.prepare, cycle.clear, cycle.settle].every(n => Number.isFinite(n) && n > 0)) throw Error(`Invalid phases: ${cycle.id}`);
  if (!Array.isArray(cycle.axis) || cycle.axis.length !== 3 || !cycle.axis.every(Number.isFinite)) throw Error(`Invalid axis: ${cycle.id}`);
  const axis = new THREE.Vector3(...cycle.axis);
  if (axis.lengthSq() < 1e-8) throw Error(`Empty axis: ${cycle.id}`);
  return {...cycle, at: event.at, axis: axis.normalize()};
});
for (let i = 1; i < cycles.length; i++) {
  if (cycles[i].at <= cycles[i - 1].at || cycles[i - 1].nextMaterial !== cycles[i].material) throw Error('Cycles must form an ordered material handoff.');
}
const duration = plan.video.duration;
const query = new URLSearchParams(location.search);
const width = Number(query.get('width') || plan.video.width), height = Number(query.get('height') || plan.video.height);
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const x = clamp(value); return x * x * (3 - 2 * x); };
const easeOut = value => 1 - Math.pow(1 - clamp(value), 3);

const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(1);
renderer.setSize(width, height);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
const halfHeight = 2.27;
const camera = new THREE.OrthographicCamera(-halfHeight * width / height, halfHeight * width / height, halfHeight, -halfHeight, .1, 30);
camera.position.set(0, .14, 8);
camera.lookAt(0, .04, 0);

const room = new THREE.Scene();
room.background = new THREE.Color('#30363b');
function softbox(position, size, color) {
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({color: new THREE.Color(...color), side: THREE.DoubleSide}));
  panel.position.set(...position);
  panel.lookAt(0, 0, 0);
  room.add(panel);
}
softbox([-3.5, 3, 4], [2.3, 5], [5.2, 4.9, 4.5]);
softbox([4, .5, 1.5], [1.2, 4], [2.6, 2.9, 3.2]);
softbox([0, 5, -2], [4, 3], [1.5, 1.6, 1.7]);
const pmrem = new THREE.PMREMGenerator(renderer);
const environment = pmrem.fromScene(room, .035);
scene.environment = environment.texture;
scene.environmentIntensity = .94;
room.traverse(object => {if (object.isMesh) {object.geometry.dispose(); object.material.dispose();}});
pmrem.dispose();
scene.add(new THREE.HemisphereLight('#fcf5e7', '#47515a', .32));
const key = new THREE.DirectionalLight('#fff3df', 1.65);
key.position.set(-3, 4, 5);
scene.add(key);
const rim = new THREE.DirectionalLight('#d9edf8', 1.25);
rim.position.set(3, 1, -3);
scene.add(rim);

// Original, deterministic microstructure; no image assets or reference pixels.
const textureSize = 256, textureData = new Uint8Array(textureSize * textureSize * 4);
let seed = 42019;
for (let i = 0; i < textureSize * textureSize; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  const value = 102 + (seed >>> 26);
  textureData.set([value, value, value, 255], i * 4);
}
const grain = new THREE.DataTexture(textureData, textureSize, textureSize);
grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
grain.repeat.set(5, 3);
grain.needsUpdate = true;
const palette = {
  porcelain: {color: '#eee7d8', metalness: 0, roughness: .24, clearcoat: .55, clearcoatRoughness: .12, bumpScale: .002, inside: '#b3b5a6', background: '#bcbab3'},
  copper: {color: '#b26242', metalness: 1, roughness: .21, clearcoat: .1, clearcoatRoughness: .24, bumpScale: .0013, inside: '#8c604d', background: '#d9c9b9'},
  rubber: {color: '#26363b', metalness: 0, roughness: .84, clearcoat: 0, clearcoatRoughness: .8, bumpScale: .009, inside: '#475b60', background: '#b9c7cc'},
  'satin-ivory': {color: '#d5b280', metalness: .18, roughness: .36, clearcoat: .16, clearcoatRoughness: .3, bumpScale: .002, inside: '#c6b396', background: '#e5dfd4'},
};
function material(name, inside = false) {
  const spec = palette[name];
  if (!spec) throw Error(`Unknown study material: ${name}`);
  const {inside: insideColor, background, ...physical} = spec;
  return new THREE.MeshPhysicalMaterial({...physical, color: inside ? insideColor : spec.color,
    roughness: inside ? Math.max(.3, spec.roughness) : spec.roughness,
    bumpMap: grain, side: inside ? THREE.BackSide : THREE.FrontSide});
}

const outerRadius = 1.055, innerRadius = .925;
const outerGeometry = new THREE.SphereGeometry(outerRadius, 128, 64, 0, Math.PI * 2, 0, Math.PI / 2);
const innerGeometry = new THREE.SphereGeometry(innerRadius, 128, 64, 0, Math.PI * 2, 0, Math.PI / 2);
const rimGeometry = new THREE.RingGeometry(innerRadius, outerRadius, 128, 2);
rimGeometry.rotateX(Math.PI / 2);
const lipGeometry = new THREE.TorusGeometry(outerRadius - .008, .008, 8, 128);
lipGeometry.rotateX(Math.PI / 2);
const up = new THREE.Vector3(0, 1, 0), xAxis = new THREE.Vector3(1, 0, 0);
const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
function makeShell(name, axis) {
  const group = new THREE.Group();
  group.quaternion.setFromUnitVectors(up, axis);
  scene.add(group);
  const outside = material(name), inside = material(name, true);
  const edge = outside.clone();
  edge.roughness = Math.max(.25, outside.roughness);
  edge.side = THREE.DoubleSide;
  const halves = [1, -1].map(sign => {
    const half = new THREE.Group();
    half.add(new THREE.Mesh(outerGeometry, outside), new THREE.Mesh(innerGeometry, inside), new THREE.Mesh(rimGeometry, edge));
    const lip = new THREE.Mesh(lipGeometry, outside);
    lip.position.y = .009;
    half.add(lip);
    // Three recessed bands make the concave inner wall readable during travel.
    const bandMaterial = edge.clone();
    bandMaterial.color.set(palette[name].inside);
    for (const y of [.24, .46, .66]) {
      const radius = Math.sqrt(innerRadius * innerRadius - y * y) - .004;
      const band = new THREE.Mesh(new THREE.TorusGeometry(radius, .005, 6, 96), bandMaterial);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      half.add(band);
    }
    group.add(half);
    return {half, sign};
  });
  return {group, halves, name};
}
const shells = cycles.map(cycle => makeShell(cycle.material, cycle.axis));
const lastMaterial = cycles.at(-1).nextMaterial;
const finalCore = new THREE.Mesh(new THREE.SphereGeometry(outerRadius, 128, 96), material(lastMaterial));
scene.add(finalCore);

function coreScale(t, previous) {
  if (!previous) return 1;
  return .735 + .265 * smooth((t - previous.at) / previous.settle);
}

function renderFrame(seconds) {
  if (!Number.isFinite(seconds)) throw Error('Frame time must be finite.');
  const t = Math.max(0, Math.min(duration, seconds));
  let activeMaterial = cycles[0].material;
  for (const cycle of cycles) if (t >= cycle.at) activeMaterial = cycle.nextMaterial;
  scene.background = new THREE.Color(palette[activeMaterial].background);
  const states = [];
  for (let i = 0; i < cycles.length; i++) {
    const cycle = cycles[i], shell = shells[i], previous = cycles[i - 1];
    const age = t - cycle.at;
    // A single next shell exists inside its predecessor, never a growing stack.
    const born = previous ? t >= previous.at - previous.prepare : true;
    shell.group.visible = born && age < cycle.clear;
    shell.group.scale.setScalar(coreScale(t, previous));
    const prepare = smooth((t - (cycle.at - cycle.prepare)) / cycle.prepare);
    const release = clamp(age / cycle.clear);
    const travel = .58 * (1 - Math.exp(-6 * release)) + 3.6 * Math.pow(release, 1.7);
    const distance = .004 + .026 * prepare + (age < 0 ? 0 : travel);
    const tilt = age < 0 ? 0 : .78 * easeOut(release / .65);
    const compliance = cycle.material === 'rubber' && age >= 0 ? .065 * Math.sin(Math.PI * clamp(release * 1.35)) : 0;
    for (const {half, sign} of shell.halves) {
      half.position.set(0, sign * distance, 0);
      half.quaternion.setFromAxisAngle(xAxis, -sign * tilt);
      if (sign < 0) half.quaternion.multiply(flip);
      half.scale.set(1 + compliance * .5, 1 - compliance, 1 + compliance * .35);
    }
    states.push({id: cycle.id, event: cycle.event, at: cycle.at, visible: shell.group.visible,
      phase: age >= cycle.clear ? 'cleared' : age >= 0 ? 'release' : prepare > 0 ? 'prepare' : 'hold'});
  }
  const finalPrevious = cycles.at(-1);
  finalCore.visible = t >= finalPrevious.at - finalPrevious.prepare;
  finalCore.scale.setScalar(coreScale(t, finalPrevious));
  // No accumulated rotation, physics step, wall clock or random frame state.
  renderer.render(scene, camera);
  return {seconds: t, activeMaterial, states, settled: t >= finalPrevious.at + finalPrevious.settle};
}
window.renderFrame = renderFrame;
window.__motionMeta = {duration, kind: 'original-shell-reveal-study', source: 'shared-plan-events', audio: plan.video.audio,
  materials: [...cycles.map(cycle => cycle.material), lastMaterial], releaseEvents: cycles.map(({event, at}) => ({event, at})), camera: 'fixed'};
renderFrame(0);
window.__motionReady = true;
