import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {FAMILIES} from '../../../src/remaster/assets/textures/families.ts';
import {acquireMaterial, releaseMaterial, disposeUnused, repeatFor, resourceStats, resetFactoryForTests} from '../../../src/remaster/assets/materials/factory.ts';
import {buildMaterialSwatchScene, swatchLayout} from '../../../src/remaster/assets/materials/swatch-scene.ts';

test.beforeEach(() => resetFactoryForTests());

test('identical requests share one material and one texture source', () => {
  const a = acquireMaterial({family: 'wood-finished', variant: 'honey'});
  const b = acquireMaterial({family: 'wood-finished', variant: 'honey'});
  assert.equal(a, b);
  assert.equal((a as THREE.MeshStandardMaterial).map?.source, (b as THREE.MeshStandardMaterial).map?.source);
  releaseMaterial(a); releaseMaterial(b);
});

test('tint and repeat make separate materials that still share the texture source', () => {
  const base = acquireMaterial({family: 'plaster', variant: 'lime', widthM: 2.4, heightM: 2.4}) as THREE.MeshStandardMaterial;
  const tinted = acquireMaterial({family: 'plaster', variant: 'lime', tint: 0xcccccc, widthM: 2.4, heightM: 2.4}) as THREE.MeshStandardMaterial;
  const longer = acquireMaterial({family: 'plaster', variant: 'lime', widthM: 9.6, heightM: 2.4}) as THREE.MeshStandardMaterial;
  assert.notEqual(base, tinted);
  assert.notEqual(base, longer);
  assert.equal(base.map?.source, longer.map?.source);
  assert.equal(longer.map?.repeat.x, 4);
  assert.equal(base.map?.repeat.x, 1);
  for (const m of [base, tinted, longer]) releaseMaterial(m);
});

test('repeats follow physical size and clamp to a sane range', () => {
  assert.deepEqual(repeatFor('wood-finished', 1.2, 2.4), [1, 2]);
  assert.deepEqual(repeatFor('stone', 0.1, 1000), [0.25, 48]);
  assert.deepEqual(repeatFor('stone', 1.6, 1.6), [1, 1]);
});

test('reference counting: a material is kept until its last release, then disposed', () => {
  const m = acquireMaterial({family: 'fabric', variant: 'teal'});
  acquireMaterial({family: 'fabric', variant: 'teal'});
  releaseMaterial(m);
  assert.equal(disposeUnused(), 0, 'still referenced once');
  let fired = 0;
  m.addEventListener('dispose', () => fired++);
  releaseMaterial(m);
  assert.equal(disposeUnused(), 1);
  assert.equal(fired, 1);
  assert.equal(resourceStats().liveMaterials, 0);
  assert.equal(resourceStats().textureSets, 0);
});

test('over-release and foreign materials throw', () => {
  const m = acquireMaterial({family: 'glass'});
  releaseMaterial(m);
  assert.throws(() => releaseMaterial(m));
  assert.throws(() => releaseMaterial(new THREE.MeshStandardMaterial()));
});

test('repeated room transitions do not grow retained resources', () => {
  const counts: number[] = [];
  for (let round = 0; round < 4; round++) {
    const held = FAMILIES.map(f => acquireMaterial({family: f.id, tier: 'low'}));
    for (const m of held) releaseMaterial(m);
    disposeUnused();
    counts.push(resourceStats().liveMaterials + resourceStats().textureSets);
  }
  assert.deepEqual(counts, [0, 0, 0, 0]);
});

test('every family material has the lit, colour-space and transparency configuration the lane requires', () => {
  for (const spec of FAMILIES) {
    const m = acquireMaterial({family: spec.id}) as THREE.MeshStandardMaterial;
    assert.equal(m.type, 'MeshStandardMaterial', spec.id);
    assert.equal(m.metalness, spec.metalness, spec.id);
    assert.equal(m.map?.colorSpace, THREE.SRGBColorSpace, spec.id);
    assert.equal(m.roughnessMap?.colorSpace, THREE.NoColorSpace, spec.id);
    assert.equal(m.transparent, spec.materialClass === 'glass', spec.id);
    if (spec.materialClass === 'emissive') assert.ok(m.emissiveIntensity > 0 && m.emissiveMap);
    releaseMaterial(m);
  }
});

test('the swatch scene builds one material per family and variant, shared by sphere and box', () => {
  const scene = buildMaterialSwatchScene('low');
  const materials = new Set<THREE.Material>();
  let meshes = 0;
  scene.traverse(o => {
    if ((o as THREE.Mesh).isMesh) {
      meshes++;
      materials.add((o as THREE.Mesh).material as THREE.Material);
    }
  });
  assert.equal(materials.size, swatchLayout().length);
  assert.equal(meshes, swatchLayout().length * 2);
});
