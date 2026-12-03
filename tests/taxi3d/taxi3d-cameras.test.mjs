import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from '../helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const cameras = await import(await sourceURL(path.join(root, 'src/taxi3d/calle-taxi/cameras.ts')));

test('createCameras places speed cameras', () => {
  const cs = cameras.createCameras(6, 2);
  assert.equal(cs.length, 6);
  for (const c of cs) {
    assert.ok(c.speedLimit > 0);
    assert.equal(c.flashTimer, 0);
  }
});

test('checkCamera flashes when near and speeding', () => {
  const [c] = cameras.createCameras(1, 2);
  const flashed = cameras.checkCamera(c, { x: c.pos.x, z: c.pos.z }, 20, 0.1);
  assert.equal(flashed, true, 'speeding near a camera flashes');
  assert.equal(c.flashTimer, 1.2, 'flash banner starts');
});

test('checkCamera does not flash when slow or far', () => {
  const [c] = cameras.createCameras(1, 2);
  assert.equal(
    cameras.checkCamera(c, { x: c.pos.x, z: c.pos.z }, 10, 0.1),
    false,
    'below the limit does not flash'
  );
  assert.equal(
    cameras.checkCamera(c, { x: c.pos.x + 200, z: c.pos.z + 200 }, 40, 0.1),
    false,
    'far away does not flash even when speeding'
  );
});

test('the flash timer decays', () => {
  const [c] = cameras.createCameras(1, 2);
  cameras.checkCamera(c, { x: c.pos.x, z: c.pos.z }, 20, 0.1);
  assert.equal(c.flashTimer, 1.2);
  cameras.checkCamera(c, { x: c.pos.x + 999, z: c.pos.z + 999 }, 0, 0.5);
  cameras.checkCamera(c, { x: c.pos.x + 999, z: c.pos.z + 999 }, 0, 0.5);
  assert.ok(c.flashTimer < 1.2, 'flash decays');
  assert.ok(c.flashTimer >= 0, 'never negative');
});

test('anyCameraFlashing reports an active flash', () => {
  const cs = cameras.createCameras(3, 2);
  assert.equal(cameras.anyCameraFlashing(cs), false);
  cameras.checkCamera(cs[0], { x: cs[0].pos.x, z: cs[0].pos.z }, 20, 0.1);
  assert.equal(cameras.anyCameraFlashing(cs), true);
});
