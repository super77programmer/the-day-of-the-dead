import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {blockedAt,boundWalk,resolveWalk} from '../src/world/journey.mjs';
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
const quarter = buildArtisanQuarter(staticRoot, dynamic, palette, resident);
staticRoot.updateMatrixWorld(true);
dynamic.updateMatrixWorld(true);

// minFloor is the drawn interior ground floor each superstore workshop must measure
// (in addition to walkable Floor 2 mezzanine/showroom decks at y = 3.60 m).
const SHOPS = [
  {name: 'Taller de Alfarería y Velas', minFloor: 110},
  {name: 'Casa de Alebrijes y Papel Picado', minFloor: 300},
  {name: 'Casa del Laudero y Música', minFloor: 400},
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
  const edges = [
    ['x', box.min.z - pad, box.min.x, box.max.x, 0, 1.1],
    ['x', box.max.z + pad, box.min.x, box.max.x, 0, -1.1],
    ['z', box.min.x - pad, box.min.z, box.max.z, 1.1, 0],
    ['z', box.max.x + pad, box.min.z, box.max.z, -1.1, 0],
  ];
  const runs = [];
  for (const [axis, fixed, from, to, inX, inZ] of edges) {
    let start = null;
    let end = null;
    for (let t = from; t <= to + 1e-9; t += step) {
      const x = axis === 'x' ? t : fixed;
      const z = axis === 'x' ? fixed : t;
      const clear =
        !blockedAt(x, z, colliders, RADIUS, EYE) &&
        !blockedAt(x + inX, z + inZ, colliders, RADIUS, EYE);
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
      widest >= 1.85,
      `${name} widest clear doorway is ${widest.toFixed(2)} m; below 1.85 m a shopfront reads as a slot`,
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
    const floorBoxes = [];
    group.traverse(object => {
      if (object.isMesh && object.userData.floorHeight === 0) floorBoxes.push(bounds(object));
    });
    assert.ok(floorBoxes.length >= 1, `${name} has no flagged floor mesh`);

    const inset = 0.45;
    const outside = [];
    let samples = 0;
    for (const floor of floorBoxes) {
      for (let x = floor.min.x + inset; x <= floor.max.x - inset; x += 0.5) {
        for (let z = floor.min.z + inset; z <= floor.max.z - inset; z += 0.5) {
          samples++;
          if (!inEnvelope(x, z)) outside.push(`(${x.toFixed(1)},${z.toFixed(1)})`);
        }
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

test('all three superstore workshops have walkable second-floor galleries reached via interior stairs', () => {
  for (const {name} of SHOPS) {
    const group = findShop(name);
    assert.ok(group, `no group named "${name}"`);
    let upperArea = 0;
    group.traverse(object => {
      if (object.isMesh && Math.abs((object.userData.floorHeight ?? 0) - 3.6) < 0.05) {
        const b = bounds(object);
        upperArea += (b.max.x - b.min.x) * (b.max.z - b.min.z);
      }
    });
    assert.ok(upperArea >= 85, `${name} upper gallery covers only ${upperArea.toFixed(1)} m²`);
  }
  const climbs = [
    ['Taller de Alfarería y Velas', [54.2, 1.75, -38.0], [54.2, -43.15], [58.0, -43.15]],
    ['Casa de Alebrijes y Papel Picado', [64.1, 1.75, -77.6], [64.1, -83.2], [67.0, -83.2]],
    ['Casa del Laudero y Música', [46.8, 1.75, -76.8], [46.8, -82.1], [52.0, -82.1]],
  ];
  for (const [label, start, topOfStairs, galleryPoint] of climbs) {
    let cur = start;
    for (const [tx, tz] of [topOfStairs, galleryPoint]) {
      const steps = 20;
      const sx = cur[0], sz = cur[2];
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        cur = resolveWalk([sx + (tx - sx) * t, cur[1], sz + (tz - sz) * t], cur, colliders);
      }
    }
    assert.ok(Math.abs(cur[1] - 5.35) < 0.05, `${label} upper climb ended at eye=${cur[1].toFixed(2)}, expected 5.35`);
    assert.ok(Math.hypot(cur[0] - galleryPoint[0], cur[2] - galleryPoint[1]) < 0.25, `${label} upper gallery blocked at (${cur[0].toFixed(2)},${cur[2].toFixed(2)})`);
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
  for (let x = 53.2; x <= 68.4; x += 0.02) {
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

test("the kiln's fire stays inside its mouth, and is not posed as a candle", () => {
  // The kiln is the room's brightest surface and it is built from emissive material rather
  // than from a lamp, so "is the glow attached to its visible source?" is a geometry
  // question here. The fire is deliberately PROUD of the aperture plane: an emissive slab
  // set back behind the glazed pane reads as a dark hole with a bright rim, which is the
  // opposite of a kiln at work. But it must stay inside the mouth in the two axes that
  // decide whether the fire looks like it belongs to the kiln or like a decal floating on
  // the wall beside it.
  let kiln = null;
  staticRoot.traverse(object => {
    if (object.name === 'Pottery kiln with a glowing mouth' && !kiln) kiln = object;
  });
  assert.ok(kiln, 'the kiln group was not built');
  const bb = new T.Box3();
  // Every box below is measured in the KILN's own frame, not the world's. The mouth is a
  // thin slab and the fire slabs are thin too, so comparing them axis-aligned in world space
  // only happens to work while the group faces +/-z: with the mouth turned to face west this
  // same test reported the fire "escaping its mouth sideways by 141.2 mm" when nothing had
  // moved relative to the kiln at all. In local space the comparison is exact for any
  // orientation, and local +z IS the outward direction of the mouth, so no projection onto a
  // world normal is needed either.
  kiln.updateWorldMatrix(true, true);
  const toLocal = new T.Matrix4().copy(kiln.matrixWorld).invert();
  const mouths = [];
  const fire = [];
  kiln.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    bb.setFromObject(object).applyMatrix4(toLocal);
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    if (material === palette.dark) mouths.push(bb.clone());
    else if (material === palette.flame) fire.push({
      box: bb.clone(),
      centre: bb.getCenter(new T.Vector3()),
      size: bb.getSize(new T.Vector3()),
      scale: object.getWorldScale(new T.Vector3()),
    });
  });
  assert.equal(mouths.length, 1, `${mouths.length} dark recesses in the kiln; expected exactly one mouth aperture`);
  assert.ok(fire.length >= 5, `expected the kiln's fire slabs and embers, found ${fire.length}`);
  const aperture = mouths[0];
  let worstX = Infinity;
  let worstY = Infinity;
  let leastProud = Infinity;
  let mostProud = -Infinity;
  const flapping = [];
  const pulsing = [];
  for (const f of fire) {
    // neighborhood.ts poseFlames classifies by WORLD SCALE, not by drawn size, and gives a
    // candle a 26.1 percent vertical growth plus a lift of 0.55 of that growth and a 0.065
    // rad tilt; everything else gets a steady 5 percent. Getting this distinction wrong is
    // easy and silent: the three embers here are drawn 0.186 m across but their world scale
    // is 0.09, so the real code DOES treat them as candles.
    const isCandle = f.scale.y < 0.20 && f.scale.x < 0.13;
    if (isCandle) pulsing.push(f);
    // The three fire slabs that make up the visible mouth glow are 0.216-0.788 m in world
    // scale and must stay steady: a lift and a tilt on a 0.79 m slab would read as the whole
    // fire flapping in a draught. The small embers may pulse - they are embers.
    if (isCandle && Math.max(f.scale.x, f.scale.y, f.scale.z) >= 0.20) {
      flapping.push(`(kiln-local ${f.centre.x.toFixed(2)},${f.centre.y.toFixed(2)},${f.centre.z.toFixed(2)}) scale ${f.scale.y.toFixed(3)}`);
    }
    const ampY = isCandle ? 0.18 : 0.05;
    const ampXZ = isCandle ? 0.09 : 0.03;
    // Same worst-frame box as tests/memorial-market.test.mjs uses, so both glow tests bound
    // the excursion identically: grown half-extents, plus the candle lift, plus the extra
    // horizontal reach a tilt gives a tall flame. Each axis takes only its own growth -
    // feeding the x growth into the z extent silently hides a fire that has been set back
    // behind the glass, which is precisely the regression this test exists to catch.
    const sx = f.size.x * (1 + ampXZ);
    const sy = f.size.y * (1 + ampY + ampY * 0.45);
    const sz = f.size.z * (1 + ampXZ * 0.7);
    const lift = isCandle ? (sy - f.size.y) * 0.55 : 0;
    const tilt = isCandle ? 0.065 : 0;
    const hx = sx / 2 * Math.cos(tilt) + sy / 2 * Math.sin(tilt);
    const hy = sy / 2 * Math.cos(tilt) + Math.max(sx, sz) / 2 * Math.sin(tilt);
    const hz = sz / 2 * Math.cos(tilt) + sy / 2 * Math.sin(tilt);
    const c = f.centre;
    worstX = Math.min(worstX,
      c.x - hx - aperture.min.x,
      aperture.max.x - (c.x + hx));
    worstY = Math.min(worstY,
      c.y + lift - hy - aperture.min.y,
      aperture.max.y - (c.y + lift + hy));
    // c.z and aperture.max.z are both in the kiln's frame, and local +z is straight out of
    // the mouth, so this is the fire's forward reach minus the mouth plane - independent of
    // which way the group is turned in the world.
    const proud = c.z + hz - aperture.max.z;
    leastProud = Math.min(leastProud, proud);
    mostProud = Math.max(mostProud, proud);
  }
  assert.equal(flapping.length, 0,
    `${flapping.length} large kiln flames are small enough in world scale to be posed as candles, so the fire would flap and lift: ${flapping.join(', ')}`);
  assert.equal(pulsing.length, 3,
    `${pulsing.length} kiln flames are candle-classified; the three base embers are expected to pulse, and anything else means the fire's classification changed`);
  assert.ok(worstX >= 0, `the kiln fire escapes its mouth sideways by ${(-worstX * 1000).toFixed(1)} mm at maximum flicker`);
  assert.ok(worstY >= 0, `the kiln fire escapes its mouth vertically by ${(-worstY * 1000).toFixed(1)} mm at maximum flicker`);
  assert.ok(leastProud > 0,
    `the kiln fire no longer stands proud of the mouth plane (least ${leastProud.toFixed(4)} m), so it would be hidden behind the glazed pane and the kiln would read as a dark hole`);
  assert.ok(mostProud < 0.20,
    `the kiln fire stands ${mostProud.toFixed(4)} m proud of the mouth, far enough to read as floating in front of the kiln face`);
});

test('the decorator and the shopkeeper work the surfaces they stand at, without moving', () => {
  // Both figures came in with the enlargement, and both used to fall through to the generic
  // arm-swing branch of update(), so they gestured at nothing while standing in front of a
  // bench and a counter. Their poses are now solved against the real rig kinematics - the
  // shoulder sits at world y 1.27 and the arm is 0.27 m upper plus 0.232 m forearm, so
  // 0.502 m of reach - which is why the decorator has to lean: standing upright it cannot
  // reach the bench at all, the pot rim being 0.87 m from its shoulder.
  //
  // These two stand beside a walking aisle that other tests pin, so the last assertion is
  // the important one: the actors must not translate or turn. Only their joints move, which
  // is what keeps every collider, walkable bound and route in this suite untouched.
  const root = new T.Group();
  const dyn = new T.Group();
  const quarter = buildArtisanQuarter(root, dyn, palette, resident);
  root.updateMatrixWorld(true);
  dyn.updateMatrixWorld(true);
  const byName = name => {
    let found = null;
    dyn.traverse(object => { if (object.name === name && !found) found = object; });
    return found;
  };
  const decorator = byName('Pottery workshop decorator');
  const shopkeeper = byName('Pottery workshop shopkeeper');
  assert.ok(decorator && shopkeeper, 'the decorator or the shopkeeper rig was not built');
  const handsOf = group => {
    const out = [];
    // A hand is the only mesh parented to an elbow at the forearm's full length.
    group.traverse(object => {
      if (object instanceof T.Mesh && Math.abs(object.position.y + 0.232) < 1e-6) out.push(object);
    });
    return out;
  };
  const decoratorHands = handsOf(decorator);
  const shopkeeperHands = handsOf(shopkeeper);
  assert.equal(decoratorHands.length, 2, `the decorator has ${decoratorHands.length} hands`);
  assert.equal(shopkeeperHands.length, 2, `the shopkeeper has ${shopkeeperHands.length} hands`);

  const startedAt = {
    decorator: decorator.position.clone(),
    shopkeeper: shopkeeper.position.clone(),
    decoratorTurn: decorator.rotation.y,
    shopkeeperTurn: shopkeeper.rotation.y,
  };
  // The centred pot on the decorating bench, and the counter's talavera lip.
  const pot = new T.Box3(new T.Vector3(66.49, 0.53, -41.91), new T.Vector3(66.71, 0.712, -41.69));
  const lip = new T.Box3(new T.Vector3(63.84, 1.02, -43.81), new T.Vector3(66.56, 1.10, -42.99));
  const solids = [];
  const bb = new T.Box3();
  root.traverse(object => {
    if (!(object instanceof T.Mesh) || !object.userData || !object.userData.solid) return;
    bb.setFromObject(object);
    const centre = bb.getCenter(new T.Vector3());
    if (centre.x > 63 && centre.x < 68 && centre.z > -44.5 && centre.z < -41) solids.push(bb.clone());
  });
  assert.ok(solids.length >= 3,
    `expected the bench top, the counter and the ware beside these figures, found ${solids.length} solids`);

  const gap = (point, box) => Math.max(
    box.min.x - point.x, point.x - box.max.x,
    box.min.y - point.y, point.y - box.max.y,
    box.min.z - point.z, point.z - box.max.z, 0);
  const camera = new T.Vector3(64, 1.7, -41);
  let brushWorst = 0;
  let steadyLoosest = -Infinity;
  let steadyTightest = Infinity;
  let liftPeak = -Infinity;
  let restWorst = -Infinity;
  let penetrating = 0;
  const FRAMES = 1200;
  for (let i = 0; i < FRAMES; i++) {
    quarter.update(i * 0.05, true, camera);
    dyn.updateMatrixWorld(true);
    const d = decoratorHands.map(hand => hand.getWorldPosition(new T.Vector3()));
    const brush = d[0].x > d[1].x ? 0 : 1;
    brushWorst = Math.max(brushWorst, gap(d[brush], pot));
    // The steadying hand holds the ware's west flank, so it should sit just off it: far
    // enough not to intersect, close enough to read as holding rather than waving.
    const steady = pot.min.x - d[1 - brush].x;
    steadyTightest = Math.min(steadyTightest, steady);
    steadyLoosest = Math.max(steadyLoosest, steady);
    const s = shopkeeperHands.map(hand => hand.getWorldPosition(new T.Vector3()));
    const working = s[0].y > s[1].y ? 0 : 1;
    liftPeak = Math.max(liftPeak, s[working].y - lip.max.y);
    restWorst = Math.max(restWorst, s[1 - working].y - lip.max.y);
    for (const hand of [...d, ...s]) for (const box of solids) if (box.containsPoint(hand)) penetrating++;
  }
  assert.ok(brushWorst <= 0.05,
    `the decorator's brush hand drifts ${(brushWorst * 1000).toFixed(1)} mm from the ware it is painting`);
  assert.ok(steadyTightest >= 0,
    `the decorator's steadying hand goes ${(-steadyTightest * 1000).toFixed(1)} mm inside the ware it holds`);
  assert.ok(steadyLoosest <= 0.03,
    `the decorator's steadying hand lets go of the ware by ${(steadyLoosest * 1000).toFixed(1)} mm`);
  // The authored gesture clears the lip by 307 mm, measured over the sweep. The threshold
  // is set below that with room to spare but well above a shuffle: the first version of this
  // gesture raised arm.x while bending elbow.x by nearly the same amount and the two
  // rotations cancelled into 37 mm of movement, and scaling the lift down to a fifth of its
  // authored size gives 199 mm, which still reads as fidgeting rather than as lifting a
  // parcel. Anything under 250 mm is therefore rejected.
  assert.ok(liftPeak >= 0.25,
    `the shopkeeper's working hand only clears the counter by ${(liftPeak * 1000).toFixed(1)} mm, which reads as a shuffle rather than a gesture`);
  assert.ok(restWorst <= 0.025,
    `the shopkeeper's resting hand floats ${(restWorst * 1000).toFixed(1)} mm above the counter lip instead of resting on it`);
  assert.equal(penetrating, 0,
    `${penetrating} hand positions inside a solid over ${FRAMES} frames: a hand passes through the bench, the counter or the ware`);
  assert.equal(decorator.position.distanceTo(startedAt.decorator), 0,
    'the decorator moved, which would change the colliders and the walking aisle this suite pins');
  assert.equal(shopkeeper.position.distanceTo(startedAt.shopkeeper), 0,
    'the shopkeeper moved, which would change the colliders and the walking aisle this suite pins');
  assert.equal(decorator.rotation.y, startedAt.decoratorTurn, 'the decorator turned');
  assert.equal(shopkeeper.rotation.y, startedAt.shopkeeperTurn, 'the shopkeeper turned');
});

test('a visitor standing in the pottery workshop can actually see the kiln fire', () => {
  // AI 2's rendered review of the enlargement found the kiln mouth invisible from the
  // entrance and from sampled central views. It was: the mouth faced world +z, i.e. the
  // south wall, with 0.43 m of plaster in front of it, and the kiln's own limestone body
  // stood between every viewer in the room and the flame. Raycasting over the standable
  // floor put visibility at 0 of 416 points. The group is now rotated PI so the mouth
  // faces north into the room.
  //
  // Nothing here restates that rotation. The invariants are the ones that matter if the
  // kiln is ever repositioned: there has to be open room in front of the mouth, and a
  // visitor standing where visitors actually stand has to be able to see the fire.
  let kiln = null;
  staticRoot.traverse(object => {
    if (object.name === 'Pottery kiln with a glowing mouth' && !kiln) kiln = object;
  });
  assert.ok(kiln, 'the kiln group was not built');
  const box3 = new T.Box3();
  const fire = [];
  kiln.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    if (material === palette.flame) { box3.setFromObject(object); fire.push(box3.getCenter(new T.Vector3())); }
  });
  assert.ok(fire.length >= 5, `expected the kiln's fire slabs and embers, found ${fire.length}`);
  const normal = new T.Vector3(0, 0, 1).applyQuaternion(kiln.getWorldQuaternion(new T.Quaternion()));
  const centre = fire.reduce((a, p) => a.add(p), new T.Vector3()).multiplyScalar(1 / fire.length);

  // Occluders are every static mesh EXCEPT the kiln's own fire, glazed pane and dark mouth
  // recess - those are what you look at or through. The kiln's limestone body, plaster and
  // dado DO occlude, which is the whole of the original defect: excluding the entire kiln
  // group, as a first draft of this test did, lets rays pass through the body and reports
  // the fire as visible from behind.
  const occluders = [];
  staticRoot.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    let inKiln = false;
    for (let node = object; node; node = node.parent) if (node === kiln) inKiln = true;
    if (inKiln && (material === palette.flame || material === palette.window || material === palette.dark)) return;
    // Only the room itself can occlude a sightline that starts and ends inside it, and the
    // quarter holds thousands of meshes; filtering to the room bounds keeps this fast.
    box3.setFromObject(object);
    if (box3.max.x < 56.5 || box3.min.x > 69.5 || box3.max.z < -45.5 || box3.min.z > -36.5) return;
    occluders.push(object);
  });
  assert.ok(occluders.length > 50, `only ${occluders.length} occluders inside the room; the sightline test would be vacuous`);

  const ray = new T.Raycaster();
  const sees = viewer => {
    // Only viewers on the side the mouth faces can see into it; the rest see the kiln's back.
    if (new T.Vector3().subVectors(viewer, centre).dot(normal) <= 0) return false;
    for (const point of fire) {
      const dir = new T.Vector3().subVectors(point, viewer);
      const distance = dir.length();
      dir.normalize();
      ray.set(viewer, dir);
      ray.far = distance - 0.03;
      if (!ray.intersectObjects(occluders, false).length) return true;
    }
    return false;
  };

  // There must be open room in front of the mouth, not a wall 0.43 m away.
  ray.set(centre, normal.clone());
  ray.far = 12;
  const ahead = ray.intersectObjects(occluders, false);
  const openDistance = ahead.length ? ahead[0].distance : Infinity;
  assert.ok(openDistance > 1.5,
    `only ${openDistance.toFixed(2)} m of open room in front of the kiln mouth; it is facing a wall or a bench again`);

  const EYE = 1.62;
  let visible = 0;
  let sampled = 0;
  for (let x = 57.8; x <= 68.2; x += 0.4) {
    for (let z = -43.9; z <= -37.6; z += 0.4) {
      sampled++;
      if (sees(new T.Vector3(x, EYE, z))) visible++;
    }
  }
  const fraction = visible / sampled;
  assert.ok(fraction >= 0.60,
    `only ${(fraction * 100).toFixed(1)}% of the workshop floor (${visible}/${sampled}) can see the kiln fire; facing it north into the room gives 74.8%, south into the wall gives 0.0% and west into the candle bench gives 56.7%`);

  // The two viewpoints AI 2 named, plus the decorator's own bench.
  for (const [where, at] of [
    ['the doorway', new T.Vector3(60.4, EYE, -44.0)],
    ['the room centre', new T.Vector3(63.0, EYE, -40.7)],
    ['the decorating bench', new T.Vector3(66.0, EYE, -42.4)],
  ]) {
    assert.ok(sees(at), `the kiln fire is not visible from ${where} at (${at.x},${at.z})`);
  }
});

test("nothing that protrudes from the kiln mouth stands on floor a visitor can walk", () => {
  // Turning the kiln to face the room put its fire - which stands 0.178 m proud of the body
  // face on purpose, so the mouth reads as fire rather than a dark hole - over floor that the
  // collision model called walkable, because the kiln BODY has a collider and the flames did
  // not. Seven samples, one row at z=-39.7 x 66.8..68.0, could stand inside the fire at shin
  // height. The flames are solid now, so those seven are correctly not walkable: 1237 -> 1230
  // standable samples, and the sightline is untouched.
  //
  // This asserts the OUTCOME rather than "the flames carry userData.solid", so it also catches
  // anything added to the mouth later - a poker, a log, a glowing vent - and it does not depend
  // on recognising the fire by palette identity, which is how glow checks have been fooled
  // before. The fire is defined geometrically: whatever sticks out of the kiln past its own
  // body, along the direction the mouth faces.
  let kiln = null;
  staticRoot.traverse(object => {
    if (object.name === 'Pottery kiln with a glowing mouth' && !kiln) kiln = object;
  });
  assert.ok(kiln, 'the kiln group was not built');

  let body = null;
  kiln.traverse(object => {
    if (object.userData.solid === 'pottery kiln body') body = new T.Box3().setFromObject(object);
  });
  assert.ok(body, 'the kiln body collider was not found');

  const outward = new T.Vector3(0, 0, 1).applyQuaternion(kiln.getWorldQuaternion(new T.Quaternion()));
  // How far a box reaches along the mouth direction: centre dot n plus half-extents weighted
  // by |n|. Works for any orientation of the group, which matters because the mouth direction
  // is a property of the transform, not of world +z.
  const frontOf = bounds => {
    const centre = bounds.getCenter(new T.Vector3());
    const half = bounds.getSize(new T.Vector3()).multiplyScalar(0.5);
    return centre.dot(outward)
      + half.x * Math.abs(outward.x) + half.y * Math.abs(outward.y) + half.z * Math.abs(outward.z);
  };
  const bodyFront = frontOf(body);

  // Everything in the kiln that protrudes past the body face, grown to its worst flicker frame
  // using the same world-scale classification neighborhood.ts uses: a candle grows 9% across
  // and 18% up, anything else 3% and 5%.
  const bounds = new T.Box3();
  const protruding = [];
  kiln.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    bounds.setFromObject(object);
    if (bounds.isEmpty()) return;
    if (frontOf(bounds) <= bodyFront + 0.001) return;
    const scale = object.getWorldScale(new T.Vector3());
    const isCandle = scale.y < 0.20 && scale.x < 0.13;
    const ampXZ = isCandle ? 0.09 : 0.03;
    const centre = bounds.getCenter(new T.Vector3());
    const half = bounds.getSize(new T.Vector3()).multiplyScalar(0.5);
    protruding.push({
      // An unnamed protrusion is the diagnosis in itself: it means the mesh carries no
      // solid(), which is exactly why the floor beside it was walkable.
      label: object.userData.solid
        || `${object.geometry.type} with NO collider`,
      cx: centre.x, cz: centre.z,
      hx: half.x * (1 + ampXZ), hz: half.z * (1 + ampXZ),
    });
  });
  assert.ok(protruding.length >= 5,
    `only ${protruding.length} meshes protrude from the kiln mouth; expected the fire, its pane and its recess, so the definition has drifted and this test would be vacuous`);

  // Walk the interior floor the same way the rest of this suite does, and ask of every
  // standable sample whether the visitor's 0.24 m body reaches anything that sticks out.
  let clipped = 0;
  let standable = 0;
  let closest = Infinity;
  const offenders = [];
  for (let x = 57.8; x <= 68.2; x += 0.2) {
    for (let z = -43.9; z <= -37.6; z += 0.2) {
      if (blockedAt(x, z, colliders, RADIUS, EYE)) continue;
      standable++;
      for (const part of protruding) {
        const dx = Math.abs(x - part.cx) - part.hx;
        const dz = Math.abs(z - part.cz) - part.hz;
        closest = Math.min(closest, Math.max(dx, dz));
        if (dx < RADIUS && dz < RADIUS) {
          clipped++;
          if (offenders.length < 4) offenders.push(`(${x.toFixed(1)},${z.toFixed(1)}) reaches ${part.label}`);
          break;
        }
      }
    }
  }
  assert.ok(standable > 1000, `only ${standable} standable samples; the floor scan would be vacuous`);
  assert.equal(clipped, 0,
    `${clipped} of ${standable} standable samples in the pottery workshop can reach geometry`
    + ` protruding from the kiln at maximum flicker, so a visitor's body intersects the kiln:`
    + ` ${offenders.join('; ')}`);
  // Recorded, not asserted as a hard floor: the tightest clearance measured when this was
  // written is 0.364 m, comfortably beyond the 0.24 m body radius.
  assert.ok(closest > 0,
    `the tightest standable sample sits ${closest.toFixed(3)} m from the protruding kiln mouth, i.e. inside it`);
});

test('Barrio de los Artesanos guided stop enters the courtyard and courtyard actors have personalSpaces', async () => {
  const {stops, journeyPose} = await import('../src/world/journey.mjs');
  const stop = stops.find(s => s.id === 'artisan-courtyard');
  assert.ok(stop, 'artisan-courtyard stop exists');
  const pose = journeyPose(stop.progress);
  assert.ok(pose.position[0] > 48, `artisan-courtyard camera enters courtyard (got x=${pose.position[0].toFixed(2)})`);
  assert.ok(Math.hypot(pose.position[0] - 53.5, pose.position[1] - 1.8, pose.position[2] + 49.5) < 7, 'artisan-courtyard camera is within 7m of the courtyard hotspot');

  // Courtyard serenata trio & children must have personalSpaces, wired into neighborhood npcColliders
  const musicianSpaces = quarter.personalSpaces.filter(c => c.name === 'artisan musician');
  const childSpaces = quarter.personalSpaces.filter(c => c.name === 'artisan child');
  assert.ok(musicianSpaces.length >= 4, `expected >= 4 artisan musician personalSpaces (got ${musicianSpaces.length})`);
  assert.ok(childSpaces.length >= 5, `expected >= 5 artisan child personalSpaces (got ${childSpaces.length})`);

  const fs = await import('node:fs/promises');
  const neighborhoodSrc = await fs.readFile(new URL('../src/world/neighborhood.ts', import.meta.url), 'utf8');
  assert.match(neighborhoodSrc, /\.\.\.artisans\.personalSpaces/, 'neighborhood npcColliders includes artisans.personalSpaces');
  assert.match(neighborhoodSrc, /inArtisanQuarter=camera\.x>44&&camera\.x<73\.5&&camera\.z>=-86&&camera\.z<=-36/, 'Barrio de los Artesanos & Floor 2 galleries receive practical interior lighting');
  assert.match(neighborhoodSrc, /inMemorialMarket=camera\.x>=73\.5&&camera\.x<90&&camera\.z>=-58&&camera\.z<=-40/, 'Mercado de Recuerdos receives practical interior lighting');
});

test('all three Living World superstore workshops have checkout queues of buyers and are visited by the guided tour', async () => {
  const {stops, journeyPose} = await import('../src/world/journey.mjs');
  const artisanStop = stops.find(s => s.id === 'artisan-courtyard');
  const nextStop = stops[stops.findIndex(s => s.id === 'artisan-courtyard') + 1];
  let visitedPottery = false, visitedAlebrije = false, visitedLuthier = false;
  for (let i = 0; i <= 400; i++) {
    const p = artisanStop.progress + (nextStop.start - artisanStop.progress) * (i / 400);
    const [x, , z] = journeyPose(p).position;
    if (x >= 59 && x <= 68 && z >= -44.2 && z <= -38) visitedPottery = true;
    if (x >= 63.5 && x <= 71.5 && z >= -65 && z <= -49) visitedAlebrije = true;
    if (x >= 46 && x <= 60 && z >= -72 && z <= -58) visitedLuthier = true;
  }
  assert.equal(visitedPottery, true, 'Living World guided tour walks inside Taller de Alfarería y Velas');
  assert.equal(visitedAlebrije, true, 'Living World guided tour walks inside Casa de Alebrijes y Papel Picado');
  assert.equal(visitedLuthier, true, 'Living World guided tour walks inside Casa del Laudero y Música');

  // Verify customer queue lines exist in all three superstores
  const visitors = quarter.personalSpaces.filter(s => s.name === 'artisan visitor');
  const potteryQueue = visitors.filter(v => v.minX >= 61 && v.maxX <= 63.2 && v.minZ >= -43.5 && v.maxZ <= -38);
  const alebrijeQueue = visitors.filter(v => v.minX >= 64.5 && v.maxX <= 66.2 && v.minZ >= -56.5 && v.maxZ <= -50);
  const luthierQueue = visitors.filter(v => v.minX >= 46.8 && v.maxX <= 53.5 && v.minZ >= -61 && v.maxZ <= -59.5);
  assert.ok(potteryQueue.length >= 6, `Taller de Alfarería y Velas has ${potteryQueue.length} queued shoppers (expected >= 6)`);
  assert.ok(alebrijeQueue.length >= 6, `Casa de Alebrijes has ${alebrijeQueue.length} queued shoppers (expected >= 6)`);
  assert.ok(luthierQueue.length >= 6, `Casa del Laudero has ${luthierQueue.length} queued shoppers (expected >= 6)`);
});


test('superstore floor textures keep the same scale on small and large floor plates',async()=>{
  let checked=0;const materials=new Set();
  staticRoot.traverse(floor=>{
    if(!(floor instanceof T.Mesh)||!floor.userData.domesticFloorUV)return;
    const uv=floor.geometry.attributes.uv,n=floor.geometry.attributes.normal,map=floor.material.map;
    const top=[];for(let i=0;i<n.count;i++)if(n.getY(i)>.9)top.push([uv.getX(i),uv.getY(i)]);
    const span=axis=>Math.max(...top.map(v=>v[axis]))-Math.min(...top.map(v=>v[axis]));
    assert.ok(Math.abs(span(0)*map.repeat.x/floor.scale.x-1/1.6)<1e-6,'tile width stays physical');
    assert.ok(Math.abs(span(1)*map.repeat.y/floor.scale.z-1/1.6)<1e-6,'tile depth stays physical');
    materials.add(floor.material);checked++;
  });
  assert.ok(checked>=10,'ground halls and mezzanines are included');
  // Thresholds also use limestone; prove material sharing directly instead of
  // assuming the whole quarter only contains two kinds of floor finish.
  const {fitDomesticFloorUV}=await import(await sourceURL(src('domestic-surfaces.ts')));
  const probes=new T.Group(),geometry=new T.BoxGeometry(),material=[...materials][0];
  for(const [width,depth] of [[4,5],[16,26]]){
    const floor=new T.Mesh(geometry,material);floor.scale.set(width,.1,depth);
    floor.userData.floorHeight=0;probes.add(floor);
  }
  const unitUVs=Array.from(geometry.attributes.uv.array);
  fitDomesticFloorUV(probes);
  assert.ok(probes.children.every(floor=>floor.material===material),'different room sizes retain one shared material');
  assert.deepEqual(Array.from(geometry.attributes.uv.array),unitUVs,'correcting a floor leaves the shared unit geometry untouched');
});
