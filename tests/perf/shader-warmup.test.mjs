// The warm-up must compile each material once, through a small probe scene, and never walk the whole town.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createShaderWarmup} from '../../src/world/shader-warmup.mjs';

function town(meshes) {
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight('#fff', '#222', 1));
  for (let i = 0; i < meshes; i++) {
    // Colour does not change the program, so vary what does: material type and transparency.
    const mat = i % 3 === 0 ? new T.MeshBasicMaterial({color: '#c84'})
      : new T.MeshStandardMaterial({color: `hsl(${(i % 4) * 90},60%,50%)`, transparent: i % 4 === 1});
    const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), mat);
    m.position.set(i % 50, 0, Math.floor(i / 50));
    scene.add(m);
  }
  return scene;
}

test('each queued material is compiled once through a probe with one object and the scene lights', () => {
  const scene = town(400);
  const warm = createShaderWarmup({slice: 8});
  warm.add(scene);
  const calls = [];
  const renderer = {compile(s) { calls.push({meshes: countMeshes(s), lights: countLights(s)}); }};
  const camera = new T.PerspectiveCamera();
  while (!warm.done) warm.step(renderer, camera);
  assert.equal(calls.length, warm.total, 'one compile per queued variant');
  assert.equal(warm.total, 3, 'three program variants: standard opaque, standard transparent, basic');
  for (const c of calls) {
    assert.equal(c.meshes, 1, 'probe holds exactly one object, not the 400-mesh town');
    assert.equal(c.lights, 1, 'probe holds the scene light, so the program matches');
  }
});

test('the probe does not leave its object behind in the source scene', () => {
  const scene = town(20);
  const before = scene.children.length;
  const warm = createShaderWarmup({slice: 8});
  warm.add(scene);
  warm.step({compile() {}}, new T.PerspectiveCamera());
  assert.equal(scene.children.length, before);
});

function countMeshes(root) { let n = 0; root.traverse(o => { if (o.isMesh) n++; }); return n; }
function countLights(root) { let n = 0; root.traverse(o => { if (o.isLight) n++; }); return n; }

import {prepareFirstView} from '../../src/startup-readiness.mjs';

test('awaitTextures holds the reveal for the first view textures, but never longer than the cap', async () => {
  const events = [];
  let finish;
  const never = new Promise(r => finish = r);
  const t0 = Date.now();
  await prepareFirstView({textures: never, awaitTextures: 120, prepare() {}, compile: async () => events.push('compile'), reveal: () => events.push('reveal'), refresh() {}});
  assert.deepEqual(events, ['compile', 'reveal']);
  assert.ok(Date.now() - t0 < 2000, 'reveal is bounded by the cap');
  finish();
});

test('awaitTextures reveals as soon as the textures arrive, before the cap', async () => {
  const events = [];
  const textures = new Promise(r => setTimeout(r, 20));
  const t0 = Date.now();
  await prepareFirstView({textures, awaitTextures: 2000, prepare() {}, compile: async () => {}, reveal: () => events.push('reveal'), refresh() {}});
  assert.deepEqual(events, ['reveal']);
  assert.ok(Date.now() - t0 < 1000, 'reveal waits for textures, not for the cap');
});
