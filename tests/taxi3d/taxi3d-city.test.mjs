import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from '../helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const city = await import(await sourceURL(path.join(root, 'src/taxi3d/calle-taxi/city.ts')));

test('buildCity places pastel Day of the Dead buildings inside the world', () => {
  const buildings = city.buildCity(7);
  assert.ok(buildings.length > 0, 'the city has buildings');
  for (const b of buildings) {
    assert.ok(b.pos.x >= -300 && b.pos.x <= 300, 'building x inside world');
    assert.ok(b.pos.z >= -300 && b.pos.z <= 300, 'building z inside world');
    assert.ok(b.size.x > 0 && b.size.z > 0 && b.size.y > 0, 'positive size');
    assert.ok(
      ['apartment', 'shop', 'taqueria', 'ofrenda'].includes(b.kind),
      'valid building kind'
    );
    assert.equal(typeof b.color, 'number', 'pastel colour');
  }
});

test('buildCity is deterministic for a seed', () => {
  const a = city.buildCity(11);
  const b = city.buildCity(11);
  assert.deepEqual(a, b, 'same seed rebuilds the same city');
});

test('a different seed gives a different city', () => {
  const a = city.buildCity(11);
  const b = city.buildCity(12);
  let different = false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].color !== b[i].color || a[i].pos.x !== b[i].pos.x) {
      different = true;
      break;
    }
  }
  assert.ok(different, 'seeds shape the city');
});

test('buildingBounds matches the building box', () => {
  const [b] = city.buildCity(3);
  const bounds = city.buildingBounds(b);
  assert.equal(bounds.minX, b.pos.x - b.size.x / 2);
  assert.equal(bounds.maxX, b.pos.x + b.size.x / 2);
  assert.equal(bounds.minZ, b.pos.z - b.size.z / 2);
  assert.equal(bounds.maxZ, b.pos.z + b.size.z / 2);
});
