/**
 * Image planes for mixed-media choreography. No renderer, camera animation,
 * asset acquisition, random state, or prescribed scene order is included.
 * Coordinates: x right, y down, z away from the viewer. Angles are radians.
 */

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
}

function positive(value, name) {
  finite(value, name);
  if (value <= 0) throw new RangeError(`${name} must be greater than zero`);
  return value;
}

function vector(value, name, size = 3) {
  if (!Array.isArray(value) || value.length !== size) {
    throw new TypeError(`${name} must contain ${size} numbers`);
  }
  return value.map((n, i) => finite(n, `${name}[${i}]`));
}

/**
 * Build a subdivided cropped image plane with stable source UVs.
 * deform receives {x,y,z,s,t}; s/t are local coordinates in [0,1].
 * It returns {x,y,z}. Source u/v remain attached to their original vertices.
 * Pixel-art sampling, alpha handling and double-sided materials belong to the
 * renderer. UV origin is the top-left of the full source image.
 */
export function assetPlane({
  sourceWidth, sourceHeight,
  crop = {x: 0, y: 0, width: sourceWidth, height: sourceHeight},
  width = crop.width, height = crop.height,
  columns = 8, rows = 8, pivot = [0.5, 0.5],
  deform = ({x, y, z}) => ({x, y, z}),
} = {}) {
  positive(sourceWidth, 'sourceWidth');
  positive(sourceHeight, 'sourceHeight');
  positive(width, 'width');
  positive(height, 'height');
  for (const [name, value] of Object.entries({columns, rows})) {
    if (!Number.isSafeInteger(value) || value < 1) {
      throw new RangeError(`${name} must be a positive safe integer`);
    }
  }
  if (typeof deform !== 'function') throw new TypeError('deform must be a function');
  const [px, py] = vector(pivot, 'pivot', 2);
  const {x, y, width: cw, height: ch} = crop;
  finite(x, 'crop.x');
  finite(y, 'crop.y');
  positive(cw, 'crop.width');
  positive(ch, 'crop.height');
  if (x < 0 || y < 0 || x + cw > sourceWidth || y + ch > sourceHeight) {
    throw new RangeError('crop must fit inside the source image');
  }
  const vertices = [];
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const s = col / columns, t = row / rows;
      const p = deform({x: (s - px) * width, y: (t - py) * height, z: 0, s, t});
      if (!p || typeof p !== 'object') throw new TypeError('deform must return {x,y,z}');
      vertices.push({x: finite(p.x, 'deformed x'), y: finite(p.y, 'deformed y'),
        z: finite(p.z, 'deformed z'), u: (x + s * cw) / sourceWidth,
        v: (y + t * ch) / sourceHeight});
    }
  }
  const triangles = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const a = row * (columns + 1) + col, b = a + 1, c = a + columns + 1;
      triangles.push([a, b, c], [b, c + 1, c]);
    }
  }
  return {vertices, triangles};
}

function poseOptions({translate = [0, 0, 0], rotate = [0, 0, 0], scale = [1, 1, 1]} = {}) {
  return {translate: vector(translate, 'translate'), rotate: vector(rotate, 'rotate'),
    scale: vector(scale, 'scale')};
}

function applyPose(vertex, pose) {
  let [x, y, z] = [vertex.x * pose.scale[0], vertex.y * pose.scale[1], vertex.z * pose.scale[2]];
  const [rx, ry, rz] = pose.rotate;
  [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
  [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
  [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
  return {...vertex, x: x + pose.translate[0], y: y + pose.translate[1], z: z + pose.translate[2]};
}

/**
 * Deform with assetPlane first; then apply local pose, followed by group pose.
 * Each pose applies scale -> rotation X,Y,Z -> translation. Source mesh stays
 * unchanged. Supply independent poses for the asset and its group every frame.
 */
export function poseAssetPlane(mesh, {local = {}, group = {}} = {}) {
  const a = poseOptions(local), b = poseOptions(group);
  return {...mesh, vertices: mesh.vertices.map(v => applyPose(applyPose(v, a), b))};
}

/**
 * Project world vertices from a camera at (0,0,-distance), facing positive z.
 * distance/near share world units; focalLength/center use output pixels.
 * Fails if any vertex reaches the near plane: use the renderer's real clipping
 * when a shot crosses it. Keep original world x/y/z and UVs in the result.
 */
export function projectAssetPlane(mesh, {
  distance, focalLength, center = [0, 0], near = 0.001,
} = {}) {
  positive(distance, 'distance');
  positive(focalLength, 'focalLength');
  positive(near, 'near');
  const [cx, cy] = vector(center, 'center', 2);
  return {...mesh, vertices: mesh.vertices.map(v => {
    const depth = distance + finite(v.z, 'vertex z');
    if (depth <= near) throw new RangeError('asset crosses the near plane; clip or reframe it');
    return {...v, depth, screenX: cx + focalLength * finite(v.x, 'vertex x') / depth,
      screenY: cy + focalLength * finite(v.y, 'vertex y') / depth};
  })};
}

/**
 * Far-to-near order for nonintersecting transparent instances.
 * Each instance needs a unique string id and positive camera-space depth.
 * Ties use the id, so array reordering cannot swap coincident layers each frame.
 * Intersecting geometry needs a depth buffer or explicit per-triangle ordering.
 */
export function orderAssetInstances(instances) {
  const ids = new Set();
  for (const item of instances) {
    if (typeof item.id !== 'string' || !item.id.length || ids.has(item.id)) {
      throw new TypeError('each instance needs a unique nonempty string id');
    }
    ids.add(item.id);
    positive(item.depth, `depth for ${item.id}`);
  }
  return [...instances].sort((a, b) => b.depth - a.depth || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
