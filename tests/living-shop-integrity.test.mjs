import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {blockedAt} from '../src/world/journey.mjs';
import {groundRooms} from '../src/world/walkable-area.mjs';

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

// minFloor is the drawn interior floor each workshop must actually measure. The
// pottery workshop was enlarged from 47.1 m2 to 85.8 m2 drawn / 78.1 m2 walkable;
// the other two are unchanged at 53.3 m2.
const SHOPS = [
  {name: 'Taller de Alfarería y Velas', minFloor: 80},
  {name: 'Casa de Alebrijes y Papel Picado', minFloor: 45},
  {name: 'Casa del Laudero y Música', minFloor: 45},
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
  for (const {name, minFloor} of SHOPS) {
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
      floorArea >= minFloor,
      `${name} interior floor measures ${floorArea.toFixed(1)} m², below the ${minFloor} m² it is built to`,
    );
    assert.ok(
      ceilingY >= 3.4,
      `${name} ceiling tops out at ${ceilingY.toFixed(2)} m, below the 3.45 m the quarter is built to`,
    );
  }
});

test('every workshop can be walked into, and its middle is standable', () => {
  for (const {name} of SHOPS) {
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
  for (const {name} of SHOPS) {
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

test('the walkable envelope covers each interior, so enlarging a room cannot leave it unreachable', () => {
  // blockedAt only reports furniture and walls. What actually decides whether a visitor can stand
  // somewhere is groundRooms in walkable-area.mjs: boundWalk clamps every step to that union, so a
  // room can be perfectly clear of solids and still be impossible to enter because no rectangle
  // covers it. The 4.0 m eastward extension of the pottery workshop was exactly that before this
  // change - drawn-free ground that no rectangle reached. Sampling the floor against groundRooms is
  // what keeps a future enlargement from repeating it.
  const inEnvelope = (x, z) =>
    groundRooms.some(([minX, maxX, minZ, maxZ]) => x >= minX && x <= maxX && z >= minZ && z <= maxZ);

  for (const {name} of SHOPS) {
    const group = findShop(name);
    assert.ok(group, `no group named "${name}"`);
    let floor = null;
    group.traverse(object => {
      if (object.isMesh && object.userData.floorHeight === 0) floor = floor ? floor : bounds(object);
    });
    assert.ok(floor, `${name} has no flagged floor mesh`);

    const inset = 0.45;
    const outside = [];
    let samples = 0;
    for (let x = floor.min.x + inset; x <= floor.max.x - inset; x += 0.5) {
      for (let z = floor.min.z + inset; z <= floor.max.z - inset; z += 0.5) {
        samples++;
        if (!inEnvelope(x, z)) outside.push(`(${x.toFixed(1)},${z.toFixed(1)})`);
      }
    }
    assert.ok(samples > 20, `${name} floor sampled only ${samples} points; the room is too small to test`);
    assert.deepEqual(
      outside, [],
      `${name} has ${outside.length}/${samples} floor points outside groundRooms, so a visitor is clamped ` +
      `away from them: ${outside.slice(0, 6).join(', ')}`,
    );
  }
});

test('the enlarged pottery workshop keeps its doorway where the courtyard approach expects it', () => {
  assert.ok(findShop('Taller de Alfarería y Velas'), 'the pottery workshop was not built');
  const DOOR_Z = -44.4;
  // Measured, not restated. Growing the shell eastward moved the facade centre from x=61.0 to
  // x=63.0, and frontage() mirrors local x at angle Math.PI, so the opening's local offset had
  // to move from +0.6 to +2.6 to hold the same world position. Deriving the opening from the
  // collision model keeps that true if the shell is resized or re-oriented again.
  //
  // This used to sample a single x of 61.6 at z +/- 0.75 and call that "the doorway". x=61.6 is
  // the east jamb: it is blocked at the wall plane, and both samples the test took (z -45.15 and
  // -43.65) are open ground either side of the wall, so the assertions passed no matter where the
  // door actually was. Scan the wall plane instead and pin what the scan finds.
  // Scan only the facade's own span, x 57.2..68.8, inset by 0.4 m at each end. Outside that span
  // a walker is standing in open ground or against a corner wall, and the direct quarter build has
  // no neighbouring geometry to block it, so the scan finds spurious "gaps" that are not doorways.
  const wallPlaneRuns = [];
  let run = [];
  for (let x = 57.6; x <= 68.4; x += 0.02) {
    if (!blockedAt(x, DOOR_Z, colliders, RADIUS, EYE)) run.push(x);
    else if (run.length) {wallPlaneRuns.push([run[0], run[run.length - 1]]); run = [];}
  }
  if (run.length) wallPlaneRuns.push([run[0], run[run.length - 1]]);
  const openings = wallPlaneRuns.filter(([lo, hi]) => hi - lo > 0.4);
  assert.equal(openings.length, 1,
    `expected exactly one passable gap in the north facade, found ${openings.length}: ${JSON.stringify(openings.map(o => [+o[0].toFixed(2), +o[1].toFixed(2)]))}`);
  const [gapLo, gapHi] = openings[0];
  const centre = (gapLo + gapHi) / 2;
  assert.ok(Math.abs(centre - 60.4) < 0.05,
    `the doorway centre moved to x=${centre.toFixed(2)}; the courtyard approach, connector room, dressed portal and sign are all authored at x=60.4`);
  const passable = gapHi - gapLo;
  assert.ok(passable > 1.5 && passable < 2.2,
    `the passable doorway width is ${passable.toFixed(2)} m for a ${RADIUS} m walker; the drawn opening is 2.4 m between jambs`);

  // A visitor walking north through the opening must not be stopped anywhere along it.
  for (let z = -45.6; z <= -43.2; z += 0.1) {
    assert.ok(!blockedAt(60.4, z, colliders, RADIUS, EYE),
      `the doorway centre line is blocked at (60.4,${z.toFixed(2)})`);
  }
  // The jambs must still be jambs: if this ever passes, the opening has been widened into the
  // wall or the facade has been mirrored again.
  assert.ok(blockedAt(61.6, DOOR_Z, colliders, RADIUS, EYE),
    'the east jamb at x=61.6 is passable, so the facade opening is no longer where it was measured');
  assert.ok(blockedAt(59.2, DOOR_Z, colliders, RADIUS, EYE),
    'the west jamb at x=59.2 is passable, so the facade opening is no longer where it was measured');

  const inEnvelope = (x, z) =>
    groundRooms.some(([minX, maxX, minZ, maxZ]) => x >= minX && x <= maxX && z >= minZ && z <= maxZ);
  assert.ok(inEnvelope(60.4, DOOR_Z - 0.75), 'the pottery doorstep is outside the walkable envelope');
  assert.ok(inEnvelope(60.4, DOOR_Z + 0.75), 'the floor just inside the pottery doorway is outside the walkable envelope');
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
