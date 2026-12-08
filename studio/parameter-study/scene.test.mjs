import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneState, sourceGeometry, transformPoint, projectPoint, determinant, CAMERA, PERIOD, DURATION } from './scene.mjs';

const near = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} differs from ${expected}`);
const vectorNear = (actual, expected) => actual.forEach((value, index) => near(value, expected[index]));
const squaredNorm = vector => vector.reduce((sum, value) => sum + value * value, 0);

test('the declared matrices preserve volume; rotation also preserves every sampled length', () => {
  for (let frame = 0; frame <= 360; frame++) {
    const state = sceneState(frame / 60);
    for (const column of state.columns) near(determinant(column.matrix), 1);
    for (const point of sourceGeometry.cubeVertices) near(squaredNorm(transformPoint(state.columns[0].matrix, point)), squaredNorm(point));
  }
});

test('quarter-turn states establish shear direction, reciprocal stretch and rotation convention', () => {
  const { columns } = sceneState(PERIOD / 4);
  vectorNear(columns[0].basis[0], [0, 1, 0]);
  vectorNear(columns[0].basis[1], [-1, 0, 0]);
  vectorNear(columns[1].basis[1], [0.85, 1, 0]);
  vectorNear(columns[1].basis[0], [1, 0, 0]);
  vectorNear(columns[2].basis[0], [Math.exp(0.45), 0, 0]);
  vectorNear(columns[2].basis[1], [0, Math.exp(-0.45), 0]);
});

test('matrix columns, all cube vertices and the surface marker share the same transform', () => {
  for (const time of [0, 0.37, 1.5, 4.2, 6.25, 11.1, 17.99]) {
    for (const column of sceneState(time).columns) {
      for (let axis = 0; axis < 3; axis++) vectorNear(column.basis[axis], column.matrix.map(row => row[axis]));
      column.vertices.forEach((point, index) => vectorNear(point, transformPoint(column.matrix, sourceGeometry.cubeVertices[index])));
      vectorNear(column.marker, column.matrix.map(row => row[0] * sourceGeometry.sphereRadius));
    }
  }
});

test('dimmed panels continue moving with the common parameter and are not paused or retimed', () => {
  const before = sceneState(4), after = sceneState(4.25);
  assert.equal(before.columns[1].opacity, 0.34);
  assert.notDeepEqual(before.columns[1].vertices, after.columns[1].vertices);
  for (const time of [0, 2.25, 4, 6.25, 8, 10.25, 12, 14.25, 17.99]) {
    const state = sceneState(time);
    for (const column of state.columns) assert.ok(column.opacity >= 0.34 && column.opacity <= 1);
    near(state.columns[1].matrix[0][1], 0.85 * state.input.sin);
    near(state.columns[2].matrix[0][0], Math.exp(0.45 * state.input.sin));
  }
});

test('out-of-order rendering is deterministic and both loop boundaries close', () => {
  const expected = sceneState(3.7);
  sceneState(12.4); sceneState(0.3);
  assert.deepEqual(sceneState(3.7), expected);
  const initial = sceneState(0), loop = sceneState(DURATION), period = sceneState(PERIOD);
  initial.columns.forEach((column, index) => {
    assert.deepEqual(loop.columns[index].vertices, column.vertices);
    assert.deepEqual(period.columns[index].vertices, column.vertices);
    near(loop.columns[index].opacity, column.opacity);
  });
});

test('one fixed camera and fixed row scales keep every sampled figure inside its panel', () => {
  assert.equal(CAMERA.frameScale, CAMERA.surfaceScale);
  for (let sample = 0; sample <= 360; sample++) {
    for (const column of sceneState(PERIOD * sample / 360).columns) {
      for (const point of [...column.vertices, ...column.basis]) {
        const [x, y] = projectPoint(point, CAMERA.frameScale);
        assert.ok(Math.abs(x) < 166 && Math.abs(y) < 140, `frame exceeds its reserved area: ${x}, ${y}`);
      }
      for (const curve of sourceGeometry.sphereCurves) for (const point of curve) {
        const [x, y] = projectPoint(transformPoint(column.matrix, point), CAMERA.surfaceScale);
        assert.ok(Math.abs(x) < 166 && Math.abs(y) < 140, `surface exceeds its reserved area: ${x}, ${y}`);
      }
    }
  }
});
