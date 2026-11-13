import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {blockedAt} from '../src/world/journey.mjs';

/**
 * Integrity for the Living World's three enterable artisan shops.
 *
 * The Afterlife's ten shops are pinned by tests/afterlife-scene-integrity.test.mjs, but the Barrio de
 * los Artesanos workshops had no equivalent: nothing asserted that they can actually be walked into,
 * that their floors and ceilings are where the comments say, that their transforms are finite, or that
 * they respect the neighborhood's tested light budget. This closes that gap and records the baseline
 * any enlargement of these interiors has to preserve.
 *
 * Doorways are *derived* from the collision model rather than restated from the frontage calls, so the
 * test keeps meaning something if a workshop is rebuilt, resized or re-oriented: it asks whether a
 * visitor can get in and reach the middle of the room, not whether a particular literal is present.
 */

const workspace = fileURLToPath(new URL('../', import.meta.url));
const src = file => path.join(workspace, 'src/world', file);

const context = new Proxy(
  {createLinearGradient: () => ({addColorStop() {}}), measureText: value => ({width: String(value).length * 12})},
  {get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => (o[k] = v, true)},
);
globalThis.document = {
  createElement: () => ({width: 512, height: 512, getContext: () => context}),
  createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(value) {}}),
};
T.TextureLoader.prototype.load = function () {return new T.Texture();};

// createNeighborhood merges the quarter's static groups through batchRigid, so the named workshop
// groups do not survive into the built scene. Building the quarter directly keeps them addressable
// while still running the real geometry code, the real town builder and the real resident rig.
const palette = Object.fromEntries(
  ['cream', 'ochre', 'rose', 'teal', 'blue', 'terra', 'wall', 'stone', 'floor', 'dark', 'wood',
   'woodLight', 'gold', 'iron', 'green', 'leaf', 'orange', 'yellow', 'pink', 'purple', 'paperTeal',
   'white', 'bread', 'icing', 'cloth', 'wax', 'flame', 'window', 'water']
    .map(name => [name, new T.MeshStandardMaterial()]),
);
const {buildArtisanQuarter} = await import(await sourceURL(src('artisan-quarter.ts')));
const {createEverydayResident} = await import(await sourceURL(src('everyday-resident.ts')));

const staticRoot = new T.Group();
const dynamic = new T.Group();
const resident = (color, variant, child) => createEverydayResident(palette, color, variant, child ? {skirt: true} : {});
buildArtisanQuarter(staticRoot, dynamic, palette, resident);
staticRoot.updateMatrixWorld(true);
dynamic.updateMatrixWorld(true);

const SHOPS = [
  'Taller de Alfarería y Velas',
  'Casa de Alebrijes y Papel Picado',
  'Casa del Laudero y Música',
];

const bounds = object => new T.Box3().setFromObject(object);
const EYE = 1.75;
const RADIUS = 0.24;

// Collision boxes in the shape blockedAt expects, taken from the quarter's own solids.
const colliders = [];
staticRoot.traverse(object => {
  if (!object.isMesh || !object.userData.solid) return;
  const b = bounds(object);
  if (b.isEmpty()) return;
  colliders.push({
    minX: b.min.x, maxX: b.max.x, minY: b.min.y, maxY: b.max.y,
    minZ: b.min.z, maxZ: b.max.z, name: object.userData.solid,
  });
});

function findShop(name) {
  let found = null;
  for (const root of [staticRoot, dynamic]) {
    root.traverse(object => {
      if (!found && object.name === name) found = object;
    });
    if (found) return found;
  }
  return null;
}

/**
 * Walk the perimeter just outside a shop's footprint, keep the runs where the collision model lets a
 * visitor through *and* where stepping inward is also clear, and return each run's width in metres.
 * A gap that opens into another solid is not a doorway.
 */
function doorways(group) {
  const box = bounds(group);
  const pad = 0.45;
  const step = 0.1;
  const centre = new T.Vector3();
  box.getCenter(centre);
  const edges = [
    ['x', box.min.z - pad, box.min.x, box.max.x],
    ['x', box.max.z + pad, box.min.x, box.max.x],
    ['z', box.min.x - pad, box.min.z, box.max.z],
    ['z', box.max.x + pad, box.min.z, box.max.z],
  ];
  const runs = [];
  for (const [axis, fixed, from, to] of edges) {
    let start = null;
    let end = null;
    for (let t = from; t <= to + 1e-9; t += step) {
      const x = axis === 'x' ? t : fixed;
      const z = axis === 'x' ? fixed : t;
      const inward = new T.Vector3(centre.x - x, 0, centre.z - z).normalize().multiplyScalar(1.1);
      const clear =
        !blockedAt(x, z, colliders, RADIUS, EYE) &&
        !blockedAt(x + inward.x, z + inward.z, colliders, RADIUS, EYE);
      if (clear) {
        if (start === null) start = t;
        end = t;
      } else if (start !== null) {
        runs.push(end - start);
        start = end = null;
      }
    }
    if (start !== null) runs.push(end - start);
  }
  // Measuring between the first and last clear sample understates an opening by one step.
  return runs.map(run => run + step).filter(run => run >= 0.6);
}

test('all three artisan workshops are present and are real rooms, not façades', () => {
  for (const name of SHOPS) {
    const group = findShop(name);
    assert.ok(group, `no group named "${name}" was built`);

    let floors = 0;
    let floorArea = 0;
    let ceilingY = -Infinity;
    let meshes = 0;
    group.traverse(object => {
      if (!object.isMesh) return;
      meshes++;
      if (object.userData.floorHeight === 0) {
        const b = bounds(object);
        floors++;
        floorArea += (b.max.x - b.min.x) * (b.max.z - b.min.z);
      }
      if (typeof object.userData.solid === 'string' && /ceiling/i.test(object.userData.solid)) {
        ceilingY = Math.max(ceilingY, bounds(object).max.y);
      }
    });

    assert.ok(meshes >= 40, `${name} has only ${meshes} meshes; a furnished interior carries far more`);
    assert.ok(floors >= 1, `${name} has no floor mesh flagged with floorHeight 0`);
    assert.ok(
      floorArea >= 45,
      `${name} interior floor measures ${floorArea.toFixed(1)} m²; the documented workshops are 47-53 m²`,
    );
    assert.ok(
      ceilingY >= 3.4,
      `${name} ceiling tops out at ${ceilingY.toFixed(2)} m, below the 3.45 m the quarter is built to`,
    );
  }
});

test('every workshop can be walked into, and its middle is standable', () => {
  for (const name of SHOPS) {
    const group = findShop(name);
    assert.ok(group, `no group named "${name}"`);
    const box = bounds(group);
    const centre = new T.Vector3();
    box.getCenter(centre);

    const openings = doorways(group);
    assert.ok(openings.length >= 1, `${name} has no unblocked opening; the interior is sealed`);
    const widest = Math.max(...openings);
    assert.ok(
      widest >= 2.0,
      `${name} widest clear doorway is ${widest.toFixed(2)} m; below 2 m a shopfront reads as a slot`,
    );
    assert.ok(
      !blockedAt(centre.x, centre.z, colliders, RADIUS, EYE),
      `${name} interior centre (${centre.x.toFixed(2)},${centre.z.toFixed(2)}) is blocked`,
    );
  }
});

test('no workshop mesh has a non-finite transform or empty world bounds', () => {
  // The defect class that hid the Afterlife courtyard planters for the whole project history: a NaN
  // position passes tsc when a cast hides it, still traverses, still counts, and renders nowhere.
  const finite = value => Number.isFinite(value);
  for (const name of SHOPS) {
    const group = findShop(name);
    assert.ok(group, `no group named "${name}"`);
    const bad = [];
    group.traverse(object => {
      for (const vector of [object.position, object.scale]) {
        if (!finite(vector.x) || !finite(vector.y) || !finite(vector.z)) bad.push(`${object.name || object.type} position/scale`);
      }
      const q = object.quaternion;
      if (!finite(q.x) || !finite(q.y) || !finite(q.z) || !finite(q.w)) bad.push(`${object.name || object.type} quaternion`);
      if (!object.matrixWorld.elements.every(finite)) bad.push(`${object.name || object.type} matrixWorld`);
      if (!object.isMesh) return;
      const b = bounds(object);
      if (b.isEmpty() || !finite(b.min.x) || !finite(b.max.z)) bad.push(`${object.name || object.type} empty bounds`);
    });
    assert.deepEqual(bad, [], `${name} has non-finite or empty geometry: ${bad.slice(0, 6).join(', ')}`);
  }
});

test('the workshops respect the neighborhood light budget instead of adding PointLights', () => {
  // tests/phase4-world-life.test.mjs and tests/phase5-two-concerts-parades.test.mjs cap the whole
  // neighborhood at 8 PointLights, and tests/home-layout.test.mjs requires 0 in the static root, so
  // the quarter is lit by the hemisphere and sun lights, by the visitor-following warmth light in
  // runtime.ts, and by emissive lantern and bloom materials. Asserting it here means an interior that
  // needs brightening has to do it that way rather than silently spending the shared budget.
  const district = findShop('Barrio de los Artesanos');
  assert.ok(district, 'the Barrio de los Artesanos district group was not built');
  let quarterLights = 0;
  let emissive = 0;
  district.traverse(object => {
    if (object.isLight) quarterLights++;
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (materials.some(m => m && m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05)) emissive++;
  });
  assert.equal(quarterLights, 0, `the artisan quarter added ${quarterLights} lights against a tested budget of 0`);
  assert.ok(
    emissive >= 1,
    'the quarter has no emissive meshes, so with no lights it would be lit only by the global rig',
  );

  let staticLights = 0;
  staticRoot.traverse(object => {
    if (object instanceof T.PointLight) staticLights++;
  });
  assert.equal(staticLights, 0, `the quarter put ${staticLights} PointLights in static geometry`);
});
