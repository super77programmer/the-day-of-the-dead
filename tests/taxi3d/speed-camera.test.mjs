import test from 'node:test';
import assert from 'node:assert/strict';
import {checkSpeedCamera, generateSpeedCameras} from '../../src/taxi3d/calle-taxi/speed-camera.ts';

test('checkSpeedCamera triggers when speeding within radius', () => {
  const cams = [
    {id: 'c1', pos: {x: 0, y: 0, z: 0}, limit: 10, radius: 10},
  ];
  const r = checkSpeedCamera(cams, 0, 0, 15);
  assert.ok(r.triggered);
  assert.equal(r.camera?.id, 'c1');
  assert.equal(r.overBy, 5);
  assert.ok(r.penalty > 0);
});

test('checkSpeedCamera does not trigger below the limit', () => {
  const cams = [{id: 'c1', pos: {x: 0, y: 0, z: 0}, limit: 10, radius: 10}];
  const r = checkSpeedCamera(cams, 0, 0, 8);
  assert.ok(!r.triggered);
  assert.ok(r.camera, 'camera checked us but we were below the limit');
  assert.equal(r.camera.id, 'c1');
  assert.equal(r.overBy, 0);
  assert.equal(r.penalty, 0);
});

test('checkSpeedCamera does not trigger outside radius', () => {
  const cams = [{id: 'c1', pos: {x: 0, y: 0, z: 0}, limit: 10, radius: 5}];
  const r = checkSpeedCamera(cams, 20, 0, 15);
  assert.ok(!r.triggered);
  assert.equal(r.camera, null);
});

test('checkSpeedCamera returns the nearest triggered camera', () => {
  const cams = [
    {id: 'near', pos: {x: 0, y: 0, z: 0}, limit: 5, radius: 10},
    {id: 'far', pos: {x: 0, y: 0, z: 1}, limit: 5, radius: 10},
  ];
  const r = checkSpeedCamera(cams, 0, 0, 10);
  assert.ok(r.triggered);
  // First matching camera in array order.
  assert.equal(r.camera?.id, 'near');
});

test('generateSpeedCameras creates the requested count', () => {
  const cams = generateSpeedCameras(8);
  assert.equal(cams.length, 8);
  for (const c of cams) {
    assert.ok(c.limit > 0);
    assert.ok(c.radius > 0);
    assert.ok(c.pos.x >= -260 && c.pos.x <= 260);
    assert.ok(c.pos.z >= -260 && c.pos.z <= 260);
  }
});
