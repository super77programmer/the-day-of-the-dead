import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import THREE from '../vendor/three.min.js';
import Art from '../src/art.js';
import model from '../pathmodel.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const artSrc = fs.readFileSync(path.join(here, '..', 'src', 'art.js'), 'utf8');

const { f } = model;
const near = (actual, expected, eps = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < eps, `${actual} != ${expected}`);

/* Count renderables / materials / triangles the same way the art module does,
 * but independently here so the test is not self-referential. */
function count(root) {
  let draws = 0, triangles = 0;
  const materials = new Set();
  root.traverse(o => {
    const renderable = o.isMesh || o.isInstancedMesh || o.isPoints
      || o.isLine || o.isLineSegments || o.isSprite;
    if (!renderable) return;
    draws += 1;
    if (o.isMesh || o.isInstancedMesh) {
      const g = o.geometry;
      const c = g && g.attributes && g.attributes.position
        ? (g.index ? g.index.count : g.attributes.position.count) : 0;
      const inst = o.isInstancedMesh ? (o.count || 1) : 1;
      triangles += Math.floor(c / 3) * inst;
    }
    const m = o.material;
    if (Array.isArray(m)) m.forEach(x => x && materials.add(x.uuid));
    else if (m) materials.add(m.uuid);
  });
  return { draws, triangles, materials: materials.size };
}

function isObject3D(o) {
  return o && typeof o === 'object' && o.isObject3D;
}

/* ------------------------------------------------------------------ */

test('palette exposes the marigold / papel picado / night-blue DoD colours', () => {
  const p = Art.palette;
  for (const key of ['marigold', 'papelPicado', 'nightBlue', 'candleEmissive', 'gold', 'nightSkyTop']) {
    assert.ok(typeof p[key] === 'number' && p[key] >= 0 && p[key] <= 0xffffff, `${key} is a colour`);
  }
  assert.equal(p.marigold, 0xff9a3c);
  assert.equal(p.papelPicado, 0xf472b6);
  assert.equal(p.nightBlue, 0x161a3a);
});

test('every make* returns a THREE.Object3D with documented unit metadata', () => {
  const makers = {
    runner: Art.makeRunner(),
    coin: Art.makeCoin(),
    barrier: Art.makeBarrier(),
    banner: Art.makeBanner(),
    train: Art.makeTrain(),
    cart: Art.makeCart(),
    scenery: Art.makeScenery(1),
    sky: Art.makeSky(),
    rail: Art.makeRail(f),
    curveRow: Art.makeCurveRow(f, { repeats: 1 }),
    lighting: Art.makeLighting()
  };
  for (const [name, obj] of Object.entries(makers)) {
    assert.ok(isObject3D(obj), `${name} returns a THREE.Object3D`);
    assert.ok(obj.userData.r3dArt, `${name} has r3dArt metadata`);
    assert.ok(typeof obj.userData.r3dArt.units === 'string' && obj.userData.r3dArt.units.length > 0,
      `${name} documents its unit sizes`);
    if (name === 'lighting') {
      assert.equal(obj.userData.r3dArt.draws, 0, 'lighting adds no draw calls');
    } else {
      assert.ok(obj.userData.r3dArt.draws >= 1, `${name} reports at least one draw call`);
    }
  }
});

test('makeFog returns a THREE.Fog in the night-blue palette', () => {
  const fog = Art.makeFog();
  assert.ok(fog.isFog, 'makeFog returns a THREE.Fog');
  assert.equal(new THREE.Color(fog.color).getHex(), Art.palette.nightBlue);
});

test('makeLighting is a group of lights with zero draw calls', () => {
  const lights = Art.makeLighting();
  const c = count(lights);
  assert.equal(c.draws, 0, 'lights are not renderable');
  let lightCount = 0;
  lights.traverse(o => { if (o.isLight) lightCount += 1; });
  assert.ok(lightCount >= 3, `at least three lights (got ${lightCount})`);
});

test('makeCurveRow block heights trace exactly 0.30 * f(x) for the pathmodel curve', () => {
  // Single lane, single repeat, all marigold so we can read every instance.
  const row = Art.makeCurveRow(f, { x0: 0, x1: 4, lanes: [0], repeats: 1, kind: 'marigold' });
  const marigold = row.children.find(o => o.isInstancedMesh && o.name === 'r3d-curve-marigold');
  assert.ok(marigold, 'curve row has a marigold InstancedMesh');
  assert.equal(marigold.count, 9, 'nine blocks per lane per repeat (binding geometry)');
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const m = new THREE.Matrix4();
  // Forward metres = 3 * (x - x0); block top = 0.30 * f(x).
  for (let i = 0; i < 9; i++) {
    marigold.getMatrixAt(i, m);
    m.decompose(pos, quat, scl);
    const x = i / 8 * 4;                 // x across the domain 0..4
    // block top = 0.30 * f(x); zero-height samples get a 0.05 m floor marker.
    const expectedH = Math.max(0.05, 0.30 * f(x));
    near(scl.y, expectedH, 1e-4);        // block height = 0.30 * f(x) (floored)
    near(pos.y, scl.y / 2, 1e-4);        // block sits on the ground
    near(pos.z, -3 * x, 1e-3);           // forward metres = 3 * x
  }
});

test('curve row mixes marigold and papel picado materials (two instanced meshes)', () => {
  const row = Art.makeCurveRow(f, { repeats: 1 });
  const marigold = row.children.find(o => o.name === 'r3d-curve-marigold');
  const papel = row.children.find(o => o.name === 'r3d-curve-papel');
  assert.ok(marigold && marigold.isInstancedMesh, 'marigold instanced mesh present');
  assert.ok(papel && papel.isInstancedMesh, 'papel instanced mesh present');
  assert.ok(marigold.count > 0 && papel.count > 0, 'both materials are used');
  assert.equal(marigold.material.color.getHex(), Art.palette.marigold);
  assert.equal(papel.material.color.getHex(), Art.palette.papelPicado);
});

test('makeScenery is deterministic for a seed and ships emissive candles', () => {
  const a = Art.makeScenery(42);
  const b = Art.makeScenery(42);
  assert.deepEqual(count(a), count(b), 'same seed -> same draw/triangle/material counts');
  // Compare every instanced mesh's instance matrices for exact determinism.
  const ims = n => n.children.filter(o => o.isInstancedMesh);
  assert.equal(ims(a).length, ims(b).length, 'same number of instanced meshes');
  for (let i = 0; i < ims(a).length; i++) {
    const A = ims(a)[i], B = ims(b)[i];
    assert.equal(A.count, B.count, `instanced mesh ${i} count matches`);
    assert.deepEqual(Array.from(A.instanceMatrix.array.slice(0, A.instanceMatrix.count * 16)),
      Array.from(B.instanceMatrix.array.slice(0, B.instanceMatrix.count * 16)),
      `instanced mesh ${i} matrices match for seed 42`);
  }
  // Emissive candles: a flame material with emissiveIntensity > 0 exists.
  let emissiveFlame = false;
  a.traverse(o => {
    if (o.material && o.material.emissiveIntensity !== undefined
      && o.material.emissive && o.material.emissiveIntensity > 1.0) emissiveFlame = true;
  });
  assert.ok(emissiveFlame, 'scenery contains emissive candle flames');
});

test('the full runner scene stays under the contract draw-call and triangle caps', () => {
  const scene = new THREE.Group();
  scene.add(Art.makeRunner());                                   // runner
  scene.add(Art.makeSky());                                      // sky dome + stars
  scene.add(Art.makeScenery(5));                                 // cemetery lane
  scene.add(Art.makeRail(f, { x0: 0, x1: 24 }));                // glowing graph rail
  scene.add(Art.makeCurveRow(f, { x0: 0, x1: 24, repeats: 2 })); // curve obstacle blocks
  scene.add(Art.makeTrain());                                     // train
  scene.add(Art.makeCart());                                      // cart

  // Pooled instanced coins (23 marigolds) and instanced banners/barriers,
  // exactly as the scene pools them.
  const coin = Art.makeCoin();
  const coins = new THREE.InstancedMesh(coin.geometry, coin.material, 23);
  const d = new THREE.Object3D();
  for (let i = 0; i < 23; i++) {
    d.position.set(0, f(i + 1) + 0.68, -3 * (i + 1));
    d.updateMatrix();
    coins.setMatrixAt(i, d.matrix);
  }
  coins.instanceMatrix.needsUpdate = true;
  scene.add(coins);

  const banner = Art.makeBanner();
  const banners = new THREE.InstancedMesh(banner.geometry, banner.material, 6);
  for (let i = 0; i < 6; i++) {
    d.position.set((i % 3 - 1) * 2.4, 1.2, -i * 4);
    d.updateMatrix();
    banners.setMatrixAt(i, d.matrix);
  }
  banners.instanceMatrix.needsUpdate = true;
  scene.add(banners);

  const barrier = Art.makeBarrier();
  const barriers = new THREE.InstancedMesh(barrier.geometry, barrier.material, 8);
  for (let i = 0; i < 8; i++) {
    d.position.set((i % 3 - 1) * 2.4, 0.45, -i * 3);
    d.updateMatrix();
    barriers.setMatrixAt(i, d.matrix);
  }
  barriers.instanceMatrix.needsUpdate = true;
  scene.add(barriers);

  const c = count(scene);
  assert.ok(c.draws < 100, `draw calls under the contract cap 100 (got ${c.draws})`);
  assert.ok(c.triangles < 150000, `triangles under 150k (got ${c.triangles})`);
  assert.ok(c.materials < 32, `material count is modest (got ${c.materials})`);
});

test('no material uses an external texture (all art is procedural)', () => {
  const scene = new THREE.Group();
  scene.add(Art.makeRunner());
  scene.add(Art.makeScenery(3));
  scene.add(Art.makeSky());
  scene.add(Art.makeRail(f));
  scene.add(Art.makeCurveRow(f));
  scene.add(Art.makeTrain());
  scene.add(Art.makeCart());
  scene.add(Art.makeBanner());
  scene.add(Art.makeBarrier());
  scene.add(Art.makeCoin());
  let checked = 0;
  scene.traverse(o => {
    const m = o.material;
    const list = Array.isArray(m) ? m : [m];
    for (const mat of list) {
      if (!mat) continue;
      checked += 1;
      assert.ok(!mat.map, `${mat.type} has no texture map (procedural only)`);
    }
  });
  assert.ok(checked > 5, `checked ${checked} materials, all texture-free`);
});

test('src/art.js contains no Arabic text', () => {
  // Arabic blocks: main, supplement, extended-A. No Arabic anywhere, ever.
  const arabic = /[֐-ࣿހ-޿ࢠ-ࣿ]/;
  assert.equal(arabic.test(artSrc), false, 'art.js source has no Arabic characters');
});
