import test from 'node:test';
import assert from 'node:assert/strict';
import {assetPlane, poseAssetPlane, projectAssetPlane, orderAssetInstances} from './asset-plane.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} differs from ${b}`);

test('atlas crop retains the same source corners through bending', () => {
  const options = {sourceWidth: 1024, sourceHeight: 512,
    crop: {x: 256, y: 128, width: 512, height: 256}, width: 4, height: 2, columns: 2, rows: 2};
  const flat = assetPlane(options);
  const bent = assetPlane({...options, deform: ({x,y,s}) => ({x,y,z: Math.sin(Math.PI * s)})});
  assert.deepEqual(bent.vertices.map(({u,v}) => [u,v]), flat.vertices.map(({u,v}) => [u,v]));
  assert.deepEqual([bent.vertices[0].u,bent.vertices[0].v], [0.25,0.25]);
  assert.deepEqual([bent.vertices[8].u,bent.vertices[8].v], [0.75,0.75]);
  near(bent.vertices[4].z, 1);
  assert.equal(flat.vertices[4].z, 0);
  assert.equal(bent.triangles.length, 8);
});

test('group rotation carries the translated local asset without moving its UV anchor', () => {
  const flat = assetPlane({sourceWidth: 100,sourceHeight: 100,width: 2,height: 2,columns: 2,rows: 2});
  const posed = poseAssetPlane(flat, {local:{translate:[2,0,0]},group:{rotate:[0,0,Math.PI/2]}});
  near(posed.vertices[4].x, 0);
  near(posed.vertices[4].y, 2);
  assert.deepEqual([flat.vertices[4].x,flat.vertices[4].y], [0,0]);
  const projected = projectAssetPlane(posed, {distance:10,focalLength:100,center:[640,360]});
  near(projected.vertices[4].screenX,640);
  near(projected.vertices[4].screenY,380);
  assert.equal(projected.vertices[4].u,0.5);
});

test('invalid crop and camera crossing fail before undefined image sampling', () => {
  assert.throws(() => assetPlane({sourceWidth:100,sourceHeight:100,
    crop:{x:80,y:0,width:21,height:50}}), /crop must fit/);
  assert.throws(() => assetPlane({sourceWidth:100,sourceHeight:100,
    deform:() => ({x:0,y:0,z:NaN})}), /deformed z must be finite/);
  const plane=assetPlane({sourceWidth:100,sourceHeight:100});
  const behind=poseAssetPlane(plane,{local:{translate:[0,0,-10]}});
  assert.throws(() => projectAssetPlane(behind,{distance:10,focalLength:100}), /near plane/);
});

test('depth order is deterministic for ties and preserves caller order', () => {
  const instances=[{id:'front',depth:2},{id:'b',depth:10},{id:'a',depth:10}];
  assert.deepEqual(orderAssetInstances(instances).map(v=>v.id),['a','b','front']);
  assert.deepEqual(instances.map(v=>v.id),['front','b','a']);
  assert.throws(() => orderAssetInstances([{id:'a',depth:1},{id:'a',depth:2}]), /unique/);
});
