import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {loadSource} from './lib/headless-world.mjs';

const f = await loadSource('src/world/material-factory.ts');
const palette = await loadSource('src/world/materials.ts');

test('classification keeps the palette families', () => {
  const kind = (hex, metal = 0) => f.classifyFlat(new T.Color(hex), metal);
  assert.equal(kind('#693e30'), 'wood');
  assert.equal(kind('#af7548'), 'wood');
  assert.equal(kind('#291d29'), 'asphalt');
  assert.equal(kind('#c8a87c'), 'adobe');
  assert.equal(kind('#b66c31'), 'terracotta');
  assert.equal(kind('#f8e4bd'), 'plaster');
  assert.equal(kind('#9e9086'), 'stone');
  assert.equal(kind('#465e3c'), 'fabric');
  assert.equal(kind('#f0bd63', 0.5), 'metal');
});

test('the palette builds from the library: wood, plaster, tile and fabric carry maps', () => {
  const p = palette.createPalette();
  for (const key of ['cream', 'wall', 'wood', 'woodLight', 'floor', 'stone', 'green', 'pink', 'gold', 'iron', 'cloth']) {
    assert.ok(p[key].map, `${key} has a texture map`);
    assert.equal(p[key].map.generateMipmaps, true, key);
  }
  assert.equal(p.wood.map.source, palette.createPalette().wood.map.source, 'palettes share one wood source');
  assert.ok(p.orange.emissive.getHex() !== 0 && !p.orange.map, 'emissive lamps stay plain');
});

test('surfaceMaterial returns one shared material per option set', () => {
  const a = f.surfaceMaterial({kind: 'stone', color: '#9e9086', repeat: [2, 1]});
  const b = f.surfaceMaterial({kind: 'stone', color: '#9e9086', repeat: [2, 1]});
  const c = f.surfaceMaterial({kind: 'stone', color: '#9e9086', repeat: [3, 1]});
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.ok(a.map, 'colour map attached');
  // The bump map needs pixel reads, which headless builds do not have; in a browser it is attached.
  assert.ok(a.bumpMap === null || a.bumpMap.image.width === 256, 'bump map, when readable, is power-of-two');
});

test('uvRepeat tiles by world size and clamps', () => {
  assert.deepEqual(f.uvRepeat('plaster', 2.4, 2.4), [1, 1]);
  assert.deepEqual(f.uvRepeat('plaster', 4.8, 1.2), [2, 0.5]);
  assert.deepEqual(f.uvRepeat('plaster', 10000, 0.001), [48, 0.25]);
});

function group(...meshes) {
  const g = new T.Group();
  for (const m of meshes) g.add(m);
  return g;
}

test('upgrade: a flat wall gets a texture and keeps its colour object', () => {
  const material = new T.MeshStandardMaterial({color: '#c8a87c', roughness: 0.95});
  const wall = new T.Mesh(new T.BoxGeometry(4, 2.6, 0.2), material);
  wall.name = 'Courtyard wall';
  const g = group(wall);
  const report = f.upgradeFlatMaterials(g);
  assert.equal(report.upgraded, 1);
  assert.ok(wall.material.map, 'textured');
  assert.notEqual(wall.material, material, 'a new shared variant, not an edit of the original');
  assert.equal(wall.material.color, material.color, 'colour object is shared so runtime animation still reaches it');
});

test('upgrade: small pieces, emissive glow, body parts and opt-outs stay flat', () => {
  const small = new T.Mesh(new T.BoxGeometry(0.2, 0.2, 0.2), new T.MeshStandardMaterial({color: '#f0bd63'}));
  const glow = new T.Mesh(new T.BoxGeometry(2, 2, 0.2), new T.MeshStandardMaterial({color: '#ffc876', emissive: '#ff9a2e', emissiveIntensity: 0.85}));
  const head = new T.Mesh(new T.BoxGeometry(2, 2, 0.2), new T.MeshStandardMaterial({color: '#b77c59'}));
  head.name = 'Figure head';
  const opt = new T.Mesh(new T.BoxGeometry(2, 2, 0.2), new T.MeshStandardMaterial({color: '#693e30'}));
  opt.userData.flatMaterial = true;
  const sky = new T.Mesh(new T.BoxGeometry(2, 2, 0.2), new T.MeshBasicMaterial({color: '#ffffff'}));
  const before = [small, glow, head, opt, sky].map(m => m.material);
  f.upgradeFlatMaterials(group(small, glow, head, opt, sky));
  for (const [i, m] of [small, glow, head, opt, sky].entries()) assert.equal(m.material, before[i]);
});

test('upgrade: an instanced batch with scaled instances is judged by its largest instance', () => {
  const batch = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.1, 0.1), new T.MeshStandardMaterial({color: '#231733'}), 2);
  const m = new T.Matrix4();
  batch.setMatrixAt(0, m.makeScale(1, 1, 1));
  batch.setMatrixAt(1, m.makeScale(400, 300, 400));
  const g = group(batch);
  f.upgradeFlatMaterials(g);
  assert.ok(batch.material.map, 'the large instance makes the batch a textured surface');
});
