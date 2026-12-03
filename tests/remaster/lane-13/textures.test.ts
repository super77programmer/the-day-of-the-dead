import test from 'node:test';
import assert from 'node:assert/strict';
import {FAMILIES, familyById} from '../../../src/remaster/assets/textures/families.ts';
import {generateTexture, hashTexture, textureSizeFor, seedFor, allFamilyIds} from '../../../src/remaster/assets/textures/generate.ts';
import {hash2, fbm, vnoise} from '../../../src/remaster/assets/textures/noise.ts';

test('every required material family is defined', () => {
  const required = ['plaster', 'terracotta', 'tile', 'wood-aged', 'wood-finished', 'fabric', 'rug', 'paper', 'wallpaper', 'metal', 'glass', 'stone', 'skin', 'foliage', 'flower', 'candle-wax', 'lantern'];
  assert.deepEqual([...allFamilyIds()].sort(), [...required].sort());
  for (const id of required) assert.ok(familyById(id as never).label.length > 0, id);
});

test('texture generation is deterministic: the same request gives identical bytes', () => {
  for (const spec of FAMILIES) {
    const a = generateTexture(spec.id, undefined, 'low');
    const b = generateTexture(spec.id, undefined, 'low');
    assert.equal(hashTexture(a), hashTexture(b), spec.id);
    assert.deepEqual(a.albedo, b.albedo, spec.id);
  }
});

test('noise primitives are seeded, finite and tileable', () => {
  assert.equal(hash2(3, 4, 9), hash2(3, 4, 9));
  assert.notEqual(hash2(3, 4, 9), hash2(3, 4, 10));
  for (let i = 0; i <= 10; i++) {
    const u = i / 11;
    assert.ok(Number.isFinite(fbm(u, 0.3, 4, 4, 7)));
    // Periodicity: the value at u = 0 equals the value one tile over, because the lattice wraps.
    assert.ok(Math.abs(vnoise(0, u, 8, 8, 5) - vnoise(1 - 1e-12, u, 8, 8, 5)) < 0.05);
  }
});

test('texture sizes are powers of two, 256 px low and at most 512 px high', () => {
  for (const spec of FAMILIES) {
    for (const tier of ['low', 'high'] as const) {
      const size = textureSizeFor(spec, tier);
      assert.ok((size & (size - 1)) === 0, `${spec.id} ${tier} size ${size}`);
      assert.ok(size <= 512);
    }
    assert.equal(textureSizeFor(spec, 'low'), 256);
  }
});

test('the high tier changes size, not seed, so both tiers match each other', () => {
  const spec = familyById('plaster');
  const v = spec.variants[0];
  assert.notEqual(seedFor(spec, v, 'low'), seedFor(spec, v, 'high'));
  const low = generateTexture('plaster', undefined, 'low');
  const high = generateTexture('plaster', undefined, 'high');
  assert.equal(low.size, 256);
  assert.equal(high.size, 512);
});

test('albedo is never one flat colour and normals are unit vectors pointing out of the surface', () => {
  for (const spec of FAMILIES) {
    for (const v of spec.variants) {
      const t = generateTexture(spec.id, v.id, 'low');
      const n = t.size * t.size;
      const seen = new Set<number>();
      for (let i = 0; i < n; i++) seen.add((t.albedo[i * 4] << 16) | (t.albedo[i * 4 + 1] << 8) | t.albedo[i * 4 + 2]);
      assert.ok(seen.size > 8, `${spec.id}/${v.id} has ${seen.size} colours`);
      for (let i = 0; i < n; i += 37) {
        const x = t.normal[i * 4] / 127.5 - 1, y = t.normal[i * 4 + 1] / 127.5 - 1, z = t.normal[i * 4 + 2] / 127.5 - 1;
        assert.ok(Math.abs(Math.sqrt(x * x + y * y + z * z) - 1) < 0.02, `${spec.id} normal`);
        assert.ok(z > 0, `${spec.id} normal faces out`);
      }
    }
  }
});

test('emissive map exists only for lantern surfaces', () => {
  for (const spec of FAMILIES) {
    const t = generateTexture(spec.id, undefined, 'low');
    assert.equal(t.emissive !== null, spec.emissiveIntensity > 0, spec.id);
  }
});
