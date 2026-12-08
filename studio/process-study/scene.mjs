import * as THREE from 'three';
import {compileConstruction, sampleConstruction} from '../../skills/process-to-film/scripts/stage-timeline.mjs';
import {getStudy, interval} from './plan.mjs';

const query = new URLSearchParams(location.search);
const variant = query.get('variant') || 'pavilion';
const width = Number(query.get('width') || 1280), height = Number(query.get('height') || 720);
const study = getStudy(variant);
const construction = compileConstruction({duration: study.duration, steps: study.steps});
const render = variant === 'pavilion' ? pavilion() : glyph();

window.renderFrame = seconds => {
  const state = sampleConstruction(construction, seconds);
  const result = render(state.time, state.progress);
  return {...state, ...result};
};
window.__motionMeta = {variant, ...study, audio: 'none', history: 'authored demonstration'};
window.renderFrame(0);
window.__motionReady = true;

function pavilion() {
  const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#091216');
  scene.fog = new THREE.Fog('#091216', 13, 28);
  const camera = new THREE.PerspectiveCamera(37, width / height, 0.035, 80);
  const ambient = new THREE.HemisphereLight('#d4e4e8', '#162028', 1.15);
  scene.add(ambient);

  // Authored reflection sources, generated in memory: no external HDRI or image.
  const lightMap = document.createElement('canvas');
  lightMap.width = 1024; lightMap.height = 512;
  const ec = lightMap.getContext('2d');
  ec.fillStyle = '#1a262b'; ec.fillRect(0, 0, 1024, 512);
  const eg = ec.createLinearGradient(0, 0, 0, 512);
  eg.addColorStop(0, '#526a73'); eg.addColorStop(0.48, '#132229'); eg.addColorStop(1, '#35434a');
  ec.fillStyle = eg; ec.fillRect(0, 0, 1024, 512);
  ec.fillStyle = '#f9ecd5'; ec.fillRect(115, 35, 95, 340);
  ec.fillStyle = '#c1e9ed'; ec.fillRect(725, 90, 160, 240);
  ec.fillStyle = '#ffffff'; ec.fillRect(355, 8, 250, 20);
  const environment = new THREE.CanvasTexture(lightMap);
  environment.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const filteredEnvironment = pmrem.fromEquirectangular(environment);
  scene.environment = filteredEnvironment.texture;
  scene.environmentIntensity = 0.38;
  environment.dispose(); pmrem.dispose();

  const key = new THREE.DirectionalLight('#f6e6ca', 2.4);
  key.position.set(-3.2, 6, 4.6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 18});
  key.shadow.normalBias = 0.02; key.shadow.bias = -0.0003;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#8ed6e4', 1.3);
  rim.position.set(3.8, 3, -4); scene.add(rim);
  const glow = new THREE.PointLight('#ffd99a', 0, 5, 2);
  glow.position.set(0, 1.25, 0.55); scene.add(glow);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({color: '#0b161b', roughness: 0.42, metalness: 0.14}));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.04; floor.receiveShadow = true; scene.add(floor);

  const parts = [], guides = [];
  const gray = new THREE.Color('#858e93');
  const identityColors = ['#8baab4', '#b7b0ce', '#b8c5a4', '#c5aa8d', '#b49b9e', '#91b8b3'];
  function material(color, roughness, metalness, identity) {
    const mat = new THREE.MeshStandardMaterial({color: gray, roughness: 0.87, metalness: 0});
    mat.userData = {final: new THREE.Color(color), roughness, metalness, identity: new THREE.Color(identity)};
    return mat;
  }
  function mesh(geometry, mat, parent = scene) {
    const object = new THREE.Mesh(geometry, mat); object.castShadow = true; object.receiveShadow = true; parent.add(object); return object;
  }
  function register(id, group, mats, offset, index) {
    parts.push({id, group, mats, offset, index});
  }
  function guideFor(object, id) {
    const line = new THREE.LineSegments(new THREE.EdgesGeometry(object.geometry, 35), new THREE.LineBasicMaterial({color: '#c0d5db', transparent: true, opacity: 0.25}));
    line.position.copy(object.position); line.rotation.copy(object.rotation); line.scale.copy(object.scale);
    scene.add(line); guides.push({id, line});
  }

  const baseMat = material('#173039', 0.34, 0.42, identityColors[0]);
  const base = mesh(new THREE.CylinderGeometry(2.45, 2.48, 0.16, 128), baseMat);
  base.position.y = 0.045;
  guideFor(base, 'base'); register('base', base, [baseMat], 0, 0);

  const R = 1.58, band = 0.14, shoulder = 0.73;
  const outline = new THREE.Shape();
  outline.moveTo(-R, 0); outline.lineTo(-R, shoulder);
  outline.absarc(0, shoulder, R, Math.PI, 0, true);
  outline.lineTo(R, 0); outline.lineTo(R - band, 0); outline.lineTo(R - band, shoulder);
  outline.absarc(0, shoulder, R - band, 0, Math.PI, false);
  outline.lineTo(-R + band, 0); outline.closePath();
  const ribGeometry = new THREE.ExtrudeGeometry(outline, {depth: 0.14, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.022, bevelThickness: 0.022, curveSegments: 48});
  ribGeometry.translate(0, 0, -0.07);
  for (let i = 0; i < 4; i++) {
    const mat = material(i % 2 ? '#e5ded0' : '#b8c2bd', 0.25, 0.16, identityColors[i + 1]);
    const object = mesh(ribGeometry, mat); object.position.set(0, 0.13, -1.35 + i * 0.9);
    guideFor(object, `rib-${i}`); register(`rib-${i}`, object, [mat], 1.2 + i * 0.18, i + 1);
  }

  const core = new THREE.Group(); scene.add(core);
  const brass = material('#c79a55', 0.23, 0.85, '#d0b38a');
  const pearl = material('#bcd5cd', 0.17, 0.28, '#9cb8ba');
  const supportMat = material('#233a43', 0.28, 0.6, '#b59cbb');
  const stem = mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.8, 48), supportMat, core); stem.position.y = 0.53;
  const foot = mesh(new THREE.CylinderGeometry(0.42, 0.47, 0.12, 80), brass, core); foot.position.y = 0.19;
  const hoop = mesh(new THREE.TorusGeometry(0.68, 0.062, 20, 128), brass, core); hoop.position.y = 1.34;
  const lens = mesh(new THREE.SphereGeometry(0.48, 72, 48), pearl, core); lens.position.set(0, 1.34, 0);
  lens.scale.set(1, 1, 0.4);
  const ring = mesh(new THREE.TorusGeometry(0.535, 0.016, 12, 128), brass, core); ring.position.set(0, 1.34, 0.035);
  core.position.z = -0.14;
  register('core', core, [brass, pearl, supportMat], 1.45, 5);

  const inlays = new THREE.Group(); scene.add(inlays);
  const luminous = new THREE.MeshStandardMaterial({color: '#e8d3a3', roughness: 0.3, metalness: 0.4, emissive: '#ffd594', emissiveIntensity: 0});
  for (const x of [-1.15, 1.15]) {
    const line = mesh(new THREE.BoxGeometry(0.027, 0.016, 3.6), luminous, inlays); line.position.set(x, 0.134, 0);
  }
  const crown = mesh(new THREE.TorusGeometry(0.625, 0.011, 8, 128), luminous, inlays); crown.position.set(0, 1.34, -0.04);

  const start = new THREE.Vector3(), end = new THREE.Vector3(), aim = new THREE.Vector3();
  return (t, progress) => {
    const diagnostic = interval(t, 3.1, 3.9) * (1 - interval(t, 6.4, 7.1));
    const surface = interval(t, 6.8, 10.2);
    for (const part of parts) {
      const p = progress[part.id];
      part.group.visible = p > 0;
      if (part.id === 'base') {
        part.group.scale.set(0.86 + 0.14 * p, Math.max(0.01, p), 0.86 + 0.14 * p);
        part.group.position.y = 0.045;
      } else {
        part.group.position.y = (part.id === 'core' ? 0 : 0.13) + part.offset * (1 - p);
      }
      // Look is sampled independently of construction: a diagnostic display
      // mode never changes component identity, rest transforms or the camera.
      const finish = interval(t, 6.7 + part.index * 0.18, 9.4 + part.index * 0.12);
      for (const mat of part.mats) {
        mat.color.copy(gray).lerp(mat.userData.identity, diagnostic).lerp(mat.userData.final, finish);
        mat.roughness = 0.87 + (mat.userData.roughness - 0.87) * finish;
        mat.metalness = mat.userData.metalness * finish;
      }
    }
    for (const guide of guides) {
      guide.line.visible = t < 4.2;
      guide.line.material.opacity = (0.16 + 0.12 * (1 - progress[guide.id])) * (1 - interval(t, 3.4, 4.2));
    }
    inlays.visible = progress.inlays > 0;
    inlays.scale.set(1, 1, Math.max(0.001, progress.inlays));
    luminous.emissiveIntensity = 2.7 * interval(t, 8.5, 11.2);
    key.intensity = 2.0 + 2.2 * interval(t, 8, 11.3);
    key.color.setRGB(1, 1 - 0.13 * surface, 1 - 0.3 * surface);
    rim.intensity = 0.65 + 2.15 * interval(t, 8.1, 10.9);
    glow.intensity = 5.5 * interval(t, 9, 11.3);
    ambient.intensity = 1.2 - 0.45 * interval(t, 8.5, 11.3);
    scene.environmentIntensity = 0.3 + 0.6 * surface;

    // The path enters the actual open front bay, observes the core, exits the
    // same bay and settles. It never cuts through an opaque shell.
    if (t < 5.8) {
      const u = interval(t, 0, 5.8), angle = 0.67 - 0.53 * u, radius = 8.15 - 2.6 * u;
      camera.position.set(Math.sin(angle) * radius, 3.05 - 1.15 * u, Math.cos(angle) * radius);
      aim.set(0, 1.1 + 0.1 * u, -0.05);
    } else if (t < 10.3) {
      const u = interval(t, 5.8, 10.3);
      start.set(Math.sin(0.14) * 5.55, 1.9, Math.cos(0.14) * 5.55);
      end.set(0.4, 1.45, 0.85); camera.position.lerpVectors(start, end, u);
      aim.set(0, 1.2 + 0.1 * u, -0.14);
    } else if (t < 11.6) {
      const u = interval(t, 10.3, 11.6);
      start.set(0.4, 1.45, 0.85); end.set(0.8, 1.9, 3.5); camera.position.lerpVectors(start, end, u);
      aim.set(0, 1.3 - 0.1 * u, -0.14 + 0.09 * u);
    } else {
      const u = interval(t, 11.6, 13.8);
      start.set(0.8, 1.9, 3.5); end.set(1.8, 2.25, 6.4); camera.position.lerpVectors(start, end, u);
      aim.set(0, 1.2 - 0.1 * u, -0.05);
    }
    camera.lookAt(aim); renderer.render(scene, camera);
    return {camera: camera.position.toArray(), look: {diagnostic, surface}, finalHold: t >= study.finalHold[0]};
  };
}

function glyph() {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  document.body.append(canvas); const ctx = canvas.getContext('2d');
  const paper = '#ebe8df';
  function polygon(points, color) {
    ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  const lerp = (a, b, p) => a + (b - a) * p;
  const mix = (from, to, u) => `rgb(${from.map((c, i) => Math.round(lerp(c, to[i], u))).join(',')})`;
  function segment(a, b, p, color, thickness = 1.7) {
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(lerp(a[0], b[0], p), lerp(a[1], b[1], p)); ctx.strokeStyle = color; ctx.lineWidth = thickness; ctx.stroke();
  }
  function node(point, alpha) {
    ctx.strokeStyle = `rgba(58,87,91,${alpha})`; ctx.lineWidth = 1;
    ctx.strokeRect(point[0] - 4, point[1] - 4, 8, 8);
  }
  return (t, p) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = paper; ctx.fillRect(0, 0, width, height);
    const view = interval(t, 0, 9.8), scale = Math.min(width / 1000, height / 640) * (1 + 0.22 * view);
    ctx.translate(width * (0.52 - 0.02 * view), height * 0.51); ctx.scale(scale, scale); ctx.translate(-510, -320);

    const constructionAlpha = (1 - interval(t, 6.8, 9.2));
    ctx.lineWidth = 0.65;
    for (const y of [140, 320, 420, 500]) segment([270, y], [765, y], p.skeleton, `rgba(77,98,98,${0.34 * constructionAlpha})`, 1.1);
    segment([510, 80], [510, 550], p.skeleton, `rgba(77,98,98,${0.23 * constructionAlpha})`, 1.1);

    // Changes to the glyph's outline are explicit optical corrections. The
    // final artwork is formed by these same paths, rather than a new image.
    const top = 145 - 9 * p.optical, left = 356 - 7 * p.optical, right = 684 + 7 * p.optical;
    const apexLeft = [493 - 3 * p.optical, top], apexRight = [544 + 2 * p.optical, top];
    const leftInner = [425 + 4 * p.optical, 500], leftOuter = [left, 500];
    const rightOuter = [right, 500], rightInner = [607 - 3 * p.optical, 500];
    const finish = p.finish;
    const leftColor = mix([81, 133, 145], [28, 37, 40], finish);
    const rightColor = mix([178, 126, 106], [28, 37, 40], finish);
    const barColor = mix([141, 145, 112], [28, 37, 40], finish);

    segment([391, 500], [519, top], p.skeleton, `rgba(63,91,94,${0.85 * constructionAlpha})`);
    segment([519, top], [647, 500], p.skeleton, `rgba(63,91,94,${0.85 * constructionAlpha})`);
    segment([441, 397], [596, 397], p.skeleton, `rgba(63,91,94,${0.85 * constructionAlpha})`);
    if (p.left > 0) {
      polygon([leftOuter, leftInner, [lerp(leftInner[0], apexRight[0], p.left), lerp(500, top, p.left)], [lerp(leftOuter[0], apexLeft[0], p.left), lerp(500, top, p.left)]], leftColor);
    }
    if (p.right > 0) {
      polygon([apexLeft, apexRight, [lerp(apexRight[0], rightOuter[0], p.right), lerp(top, 500, p.right)], [lerp(apexLeft[0], rightInner[0], p.right), lerp(top, 500, p.right)]], rightColor);
    }
    if (p.bar > 0) {
      const y = 384 + 4 * p.optical, thick = 44 - 7 * p.optical;
      polygon([[421, y], [lerp(421, 611, p.bar), y], [lerp(421, 624, p.bar), y + thick], [408, y + thick]], barColor);
    }

    // Small contour marks and handles belong to the construction view only.
    // They retire before the quiet final artwork.
    if (constructionAlpha > 0) {
      for (const point of [apexLeft, apexRight, leftOuter, leftInner, rightInner, rightOuter]) node(point, 0.82 * constructionAlpha);
      ctx.globalAlpha = constructionAlpha;
      ctx.setLineDash([3, 5]); segment([320, 500], [735, 500], 1, '#537a7d', 1); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    // An offset crop line balances the letter during construction and then
    // leaves the image. It is a coordinate guide, not an explanatory subtitle.
    ctx.fillStyle = `rgba(71,108,112,${0.5 * constructionAlpha})`;
    ctx.fillRect(278, 140, 18 * p.skeleton, 1.3); ctx.fillRect(278, 140, 1.3, 18 * p.skeleton);
    return {camera: {scale, projection: 'orthographic'}, look: {construction: constructionAlpha, ink: finish}, finalHold: t >= study.finalHold[0]};
  };
}
