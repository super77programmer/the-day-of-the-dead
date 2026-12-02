import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {blockedAt, boundWalk} from '../src/world/journey.mjs';
import {groundRooms, cityGroundRooms, footprintArea} from '../src/world/walkable-area.mjs';
import {nightPlaces} from '../src/world/night-locations.mjs';

/**
 * Integrity for the Mercado de Recuerdos, the remembrance store east of the artisan quarter.
 *
 * This is a shop, not a craft workshop, so it is tested separately from
 * tests/living-shop-integrity.test.mjs. The question that matters most is the one that is
 * easiest to get wrong and hardest to notice headlessly: a building can be perfectly drawn,
 * perfectly clear of furniture and perfectly covered by the walkable envelope, and still be
 * impossible to reach, because boundWalk clamps every step to the union of groundRooms and
 * the envelope is a set of rectangles that have to actually touch. So the route below is
 * walked, not asserted from coordinates.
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

const palette = Object.fromEntries(
  ['cream', 'ochre', 'rose', 'teal', 'blue', 'terra', 'wall', 'stone', 'floor', 'dark', 'wood',
   'woodLight', 'gold', 'iron', 'green', 'leaf', 'orange', 'yellow', 'pink', 'purple', 'paperTeal',
   'white', 'bread', 'icing', 'cloth', 'wax', 'flame', 'window', 'water']
    .map(name => [name, new T.MeshStandardMaterial()]),
);
const {buildMemorialMarket} = await import(await sourceURL(src('memorial-market.ts')));
const {createEverydayResident} = await import(await sourceURL(src('everyday-resident.ts')));

const staticRoot = new T.Group();
const dynamic = new T.Group();
const resident = (color, variant, child) => createEverydayResident(palette, color, variant, child ? {skirt: true} : {});
const fittings=buildMemorialMarket(staticRoot, dynamic, palette, resident);
staticRoot.updateMatrixWorld(true);
dynamic.updateMatrixWorld(true);

const EYE = 1.75;
const RADIUS = 0.24;
const colliders = [];
staticRoot.traverse(object => {
  if (!object.userData.solid) return;
  const bounds = new T.Box3().setFromObject(object);
  if (bounds.isEmpty()) return;
  colliders.push({
    minX: bounds.min.x, maxX: bounds.max.x, minZ: bounds.min.z, maxZ: bounds.max.z,
    minY: bounds.min.y, maxY: bounds.max.y, name: object.userData.solid,
  });
});

const market = (() => {let found = null; staticRoot.traverse(o => {if (o.name === 'Mercado de Recuerdos') found = o;}); return found;})();
const inEnvelope = (x, z) =>
  groundRooms.some(([minX, maxX, minZ, maxZ]) => x >= minX && x <= maxX && z >= minZ && z <= maxZ);

test('the Places menu opens the remembrance store at a clear walking position', () => {
  const place=nightPlaces.find(p=>p.id==='memorial-market');
  assert.ok(place,'the store must be listed among the directly visitable interiors');
  const [x,y,z]=place.position;
  assert.equal(y,EYE);
  assert.ok(inEnvelope(x,z));
  assert.equal(blockedAt(x,z,colliders,RADIUS,y),false);
  assert.ok(place.look[0]>x,'the entrance view should face into the store');
});

test('the remembrance store is a real room of the size the layout claims', () => {
  assert.ok(market, 'Mercado de Recuerdos was not built');
  const floor = (() => {
    let best = null, bestArea = 0;
    market.traverse(o => {
      if (!(o instanceof T.Mesh) || o.userData.floorHeight !== 0) return;
      const b = new T.Box3().setFromObject(o);
      const area = (b.max.x - b.min.x) * (b.max.z - b.min.z);
      if (area > bestArea) {bestArea = area; best = b;}
    });
    return best ? {box: best, area: bestArea} : null;
  })();
  assert.ok(floor, 'the store has no floor slab marked floorHeight 0, so nothing sets a walking surface');
  // 16.0 x 31.0 m drawn. Anything smaller means the shell was resized without the layout
  // being revisited; the whole point of this building is that it is bigger than a workshop.
  assert.ok(floor.area >= 496, `the store floor is ${floor.area.toFixed(1)} m2, expected at least 496 m2`);
  const width = floor.box.max.x - floor.box.min.x, depth = floor.box.max.z - floor.box.min.z;
  assert.ok(Math.abs(width - 16.0) < 0.01 && Math.abs(depth - 31.0) < 0.01,
    `the store floor measures ${width.toFixed(2)} x ${depth.toFixed(2)} m, expected 16.00 x 31.00 m`);
  assert.ok(Math.abs(floor.box.min.x - 73.0) < 0.01 && Math.abs(floor.box.min.z + 71.0) < 0.01,
    `the store floor sits at x ${floor.box.min.x.toFixed(2)}, z ${floor.box.min.z.toFixed(2)}, expected 73.00, -71.00`);
  // A ceiling, so it reads as a room rather than a yard.
  const ceiling = colliders.find(c => c.name === 'memorial market ceiling');
  assert.ok(ceiling, 'the store has no ceiling collider');
  assert.ok(Math.abs(ceiling.minY - 4.58) < 0.1, `the ceiling underside is at y ${ceiling.minY.toFixed(2)}, expected about 4.58`);
});

test('the store carries the four things it was asked for, as addressable groups', () => {
  const names = new Set();
  market.traverse(o => {if (o.name) names.add(o.name);});
  for (const required of [
    'Market cashier counter',
    'Cashier queue line',
    'Photograph room',
    'Photograph printing bench',
    'Altar preparation',
    'Remembrance department hall',
  ]) assert.ok(names.has(required), `the store is missing "${required}"; found ${[...names].join(', ')}`);
  // The photograph room has to actually hold photographs, not just be named.
  let prints = 0;
  market.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    const b = new T.Box3().setFromObject(o);
    // A print or framed portrait is thin, small and hung or laid at viewing height.
    if (b.max.y - b.min.y > 0.15 && b.max.y - b.min.y < 0.9 && b.max.x - b.min.x < 0.8
      && b.max.z - b.min.z < 0.8 && b.min.y > 0.8) prints++;
  });
  assert.ok(prints >= 20, `only ${prints} thin panels at viewing height; the photograph room has no photographs in it`);
});

test('the entrance is a real opening in the west wall, centred where the lane meets it', () => {
  // Scan the wall plane rather than restating the frontage offset: frontage() mirrors local x
  // at angle Math.PI and maps local +x to world +z at angle -Math.PI/2, so a literal offset is
  // exactly the kind of thing that silently moves a door 4 m. See artisan-quarter.ts.
  const WALL_X = 73.0;
  const runs = [];
  let run = [];
  for (let z = -57.6; z <= -40.4; z += 0.02) {
    if (!blockedAt(WALL_X, z, colliders, RADIUS, EYE)) run.push(z);
    else if (run.length) {runs.push([run[0], run[run.length - 1]]); run = [];}
  }
  if (run.length) runs.push([run[0], run[run.length - 1]]);
  const openings = runs.filter(([lo, hi]) => hi - lo > 0.6);
  assert.equal(openings.length, 1,
    `expected one entrance in the west wall, found ${openings.length}: ${JSON.stringify(openings.map(o => [+o[0].toFixed(2), +o[1].toFixed(2)]))}`);
  const [lo, hi] = openings[0];
  const centre = (lo + hi) / 2;
  assert.ok(Math.abs(centre + 49.0) < 0.06,
    `the entrance is centred on z=${centre.toFixed(2)}; the east lane and the walkable rectangle meet it at z=-49.0`);
  const passable = hi - lo;
  assert.ok(passable > 2.4 && passable < 3.2,
    `the passable entrance is ${passable.toFixed(2)} m for a ${RADIUS} m walker; the drawn opening is 3.2 m`);
  // And a visitor walking east through it is not stopped anywhere along the threshold.
  for (let x = 72.0; x <= 74.6; x += 0.1) {
    assert.ok(!blockedAt(x, -49.0, colliders, RADIUS, EYE),
      `the entrance centre line is blocked at (${x.toFixed(2)},-49.0)`);
  }
});

test('the walkable envelope covers the whole floor, so nobody is clamped out of a room they can see', () => {
  const INSET = 0.45;
  let samples = 0, outside = [];
  for (let x = 73.0 + INSET; x <= 89.0 - INSET; x += 0.5) {
    for (let z = -71.0 + INSET; z <= -40.0 - INSET; z += 0.5) {
      samples++;
      if (!inEnvelope(x, z)) outside.push([+x.toFixed(1), +z.toFixed(1)]);
    }
  }
  assert.ok(samples > 400, `only ${samples} floor points were sampled, expected a dense grid`);
  assert.deepEqual(outside.slice(0, 8), [],
    `the store has ${outside.length}/${samples} floor points outside groundRooms, so a visitor is clamped away from them`);
});

test('no mesh has a non-finite transform or empty world bounds', () => {
  let meshes = 0;
  market.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${o.name || o.type} has a non-finite world matrix`);
    const b = new T.Box3().setFromObject(o);
    assert.ok(!b.isEmpty(), `${o.name || o.type} has empty world bounds`);
  });
  assert.ok(meshes > 400, `only ${meshes} meshes; the store looks unfurnished`);
});

test('the store respects the neighborhood light budget instead of adding PointLights', () => {
  let lights = 0, emissive = 0;
  market.traverse(o => {
    if (o.isLight) lights++;
    if (o instanceof T.Mesh) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (m === palette.flame || (m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b))) emissive++;
      }
    }
  });
  let dynamicLights = 0;
  dynamic.traverse(o => {if (o.isLight) dynamicLights++;});
  assert.equal(lights + dynamicLights, 0,
    'the store added light objects; the neighborhood is capped at 8 PointLights by tests/phase4-world-life.test.mjs and all 8 are spent');
  assert.ok(emissive >= 20, `only ${emissive} emissive meshes; an 18 m room lit by nothing will read as a cave`);
});

test('the store is furnished with people, and they are all invented figures', () => {
  const people = [];
  dynamic.traverse(o => {if (o.name && o.name.startsWith('Memorial market ')) people.push(o.name);});
  assert.ok(people.length >= 10, `only ${people.length} people in the store; it will read as empty`);
  for (const role of ['cashier', 'shopper', 'printer', 'mourner', 'preparer', 'child']) {
    assert.ok(people.some(n => n.endsWith(role)), `the store has nobody playing the role "${role}"`);
  }
  // A queue needs more than one person in it.
  assert.ok(people.filter(n => n.endsWith('shopper')).length >= 3,
    'fewer than three shoppers, so the queue line has no queue in it');
});

test('a visitor can walk from the northern circulation band into the store and back out', () => {
  // Walked, not asserted from coordinates. Every leg is sampled at 0.2 m and each sample must
  // satisfy both systems that decide where a visitor can stand: boundWalk, which clamps to the
  // union of groundRooms, and blockedAt, which rejects solids between y 0.2 and y 1.9.
  const waypoints = [
    [58.0, -36.0, 'in the northern circulation band, on the one z that is clear all the way east'],
    [64.8, -36.0, 'into the 1 m lane link, north of the pottery workshop south wall'],
    [70.0, -36.0, 'east along the link, under the workshop roof eave at y 3.51'],
    [72.0, -38.0, 'south into the east lane'],
    [72.0, -49.0, 'down the lane to the store entrance'],
    [74.5, -49.0, 'through the doorway'],
    [81.0, -49.0, 'along the main aisle to the cross aisle'],
    [86.0, -49.0, 'to the east end of the main aisle'],
    [80.5, -49.0, 'back to the cross aisle; a diagonal from here to the tables crosses one'],
    [80.5, -54.0, 'north up the cross aisle into the photograph room'],
    [85.0, -54.4, 'east between the two photograph viewing tables, in the 2.1 m gap'],
    [80.5, -54.0, 'back to the cross aisle'],
    [80.5, -68.7, 'north through the enlarged department hall central aisle'],
    [85.5, -68.7, 'east through the 1.5 m rear browse aisle'],
    [80.5, -68.7, 'return through the rear browse aisle'],
    [80.5, -54.0, 'south from the department hall'],
    [80.5, -46.0, 'south down the cross aisle'],
    [79.0, -44.0, 'round the east end of the cashier counter, through the 1.2 m gap'],
    [76.4, -43.4, 'into the queue, south of the counter'],
    [80.5, -44.2, 'back east of the counter'],
    [85.0, -44.6, 'into the altar preparation bay, south of the crates'],
    [80.5, -44.0, 'out again; the three crates at x 82.0..83.6 are a barrier to route round'],
    [80.5, -49.0, 'to the cross aisle and the main aisle'],
    [74.5, -49.0, 'west along the main aisle'],
    [72.0, -49.0, 'back out through the doorway'],
    [72.0, -38.0, 'north up the east lane'],
    [70.0, -36.0, 'into the lane link'],
    [64.8, -36.0, 'west along the link'],
    [58.0, -36.0, 'and home into the northern circulation band'],
  ];
  let previous = [waypoints[0][0], EYE, waypoints[0][1]];
  assert.ok(inEnvelope(previous[0], previous[2]), 'the route does not even start on walkable ground');
  let samples = 0;
  const failures = [];
  for (let i = 1; i < waypoints.length; i++) {
    const [tx, tz, why] = waypoints[i];
    const [px, , pz] = previous;
    const distance = Math.hypot(tx - px, tz - pz);
    const steps = Math.max(1, Math.ceil(distance / 0.2));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const x = px + (tx - px) * t, z = pz + (tz - pz) * t;
      samples++;
      const walked = boundWalk([x, EYE, z], previous);
      const clamped = Math.hypot(walked[0] - x, walked[2] - z) > 1e-6;
      const blocked = blockedAt(x, z, colliders, RADIUS, EYE);
      if (clamped || blocked) {
        failures.push(`(${x.toFixed(2)},${z.toFixed(2)}) ${clamped ? 'clamped to ' + walked[0].toFixed(2) + ',' + walked[2].toFixed(2) : ''}${clamped && blocked ? ' and ' : ''}${blocked ? 'blocked by a solid' : ''} [${why}]`);
      }
      previous = [walked[0], walked[1], walked[2]];
    }
  }
  assert.ok(samples > 300, `only ${samples} route samples; the walk is too coarse to prove anything`);
  assert.deepEqual(failures.slice(0, 6), [],
    `${failures.length}/${samples} points on the route to the store are unreachable`);
});

test('the outdoor lane is clear in the full scene, not just against the store on its own', async () => {
  // The route above is walked against the store's own colliders, because this file builds the
  // store directly to keep its groups addressable. That leaves the outdoor half unproven: the
  // lane runs 0.7 m east of the pottery workshop's east wall and 0.7 m east of Casa de
  // Alebrijes, under a roof eave, and past the workshop's south wall piers and window sills.
  // Build the whole neighborhood and walk it for real.
  const {createNeighborhood} = await import(await sourceURL(src('neighborhood.ts')));
  const scene = new T.Scene();
  const world = createNeighborhood(scene);
  scene.updateMatrixWorld(true);
  const legs = [
    [[58.0, -36.0], [64.8, -36.0], 'east in the band, then into the lane link'],
    [[64.8, -36.0], [70.0, -36.0], 'along the link, north of the workshop south wall piers'],
    [[70.0, -36.0], [72.0, -38.0], 'south into the east lane'],
    [[72.0, -38.0], [72.0, -49.0], 'down the lane, between two workshop east walls'],
    [[72.0, -49.0], [74.5, -49.0], 'through the store doorway'],
  ];
  const failures = [];
  let samples = 0;
  for (const [[px, pz], [tx, tz], why] of legs) {
    const distance = Math.hypot(tx - px, tz - pz);
    const steps = Math.max(1, Math.ceil(distance / 0.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = px + (tx - px) * t, z = pz + (tz - pz) * t;
      samples++;
      if (!inEnvelope(x, z)) failures.push(`(${x.toFixed(2)},${z.toFixed(2)}) outside groundRooms [${why}]`);
      else if (blockedAt(x, z, world.colliders, RADIUS, EYE)) failures.push(`(${x.toFixed(2)},${z.toFixed(2)}) blocked in the full scene [${why}]`);
    }
  }
  assert.ok(samples > 120, `only ${samples} samples; the lane walk is too coarse to prove anything`);
  assert.deepEqual(failures.slice(0, 6), [],
    `${failures.length}/${samples} points of the outdoor lane are impassable once the rest of the town is built`);
});

test('the store and its lane are declared in the movement bounds, and the Lantern Market band is untouched', () => {
  const store = [73.4, 88.6, -70.6, -40.4];
  const lane = [69.6, 74.4, -58.0, -35.6];
  for (const rect of [store, lane]) {
    assert.ok(cityGroundRooms.some(r => r.every((v, i) => Math.abs(v - rect[i]) < 1e-9),
      ), `the rectangle ${JSON.stringify(rect)} is not in cityGroundRooms, so the store cannot be entered`);
  }
  // The connector is a threshold, so it belongs with the other connectors in groundRooms.
  assert.ok(groundRooms.some(r => Math.abs(r[0] - 64.0) < 1e-9 && Math.abs(r[2] + 36.45) < 1e-9),
    'the lane link connector is missing from groundRooms');
  // The Lantern Market band is baseline ground and must not have been edited to pay for this.
  assert.ok(groundRooms.some(r => r[0] === 27.5 && r[1] === 48 && r[2] === -63 && r[3] === -37),
    'the Lantern Market band [27.5,48,-63,-37] was altered; its circulation was supposed to stay open');
  // Two rectangles must actually touch, or the lane is a cul-de-sac in the envelope.
  const overlaps = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.3
    && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.3;
  assert.ok(overlaps(store, lane), 'the store rectangle and the lane rectangle do not overlap, so the door is sealed');
  const band = [27.5, 65.5, -37, -3.3];
  const link = [64.0, 71.0, -36.45, -35.45];
  assert.ok(overlaps(band, link), 'the lane link does not overlap the northern circulation band');
  assert.ok(overlaps(link, lane), 'the lane link does not overlap the east lane');
  // And the total is what tests/city.test.mjs itemises.
  assert.ok(Math.abs(footprintArea(cityGroundRooms) - 4318.68) < 1.0,
    `cityGroundRooms is ${footprintArea(cityGroundRooms).toFixed(2)} m2, expected 4318.68 m2`);
});

test('every shaded flame stays inside its fitting at the maximum flicker excursion', () => {
  // The store is lit by emissive material alone - no light object is permitted here, and
  // the test above asserts that - so the glow IS the lighting. A flame that drifts out of
  // its lantern or sconce therefore reads as a bright speck floating in the room rather
  // than as a lit fitting, and that is exactly the "glow detached from its source" failure
  // this pins. neighborhood.ts extracts every p.flame mesh into animated InstancedMesh
  // batches and poseFlames then grows, tilts and LIFTS them every frame, so the resting
  // geometry is not the whole story: the worst frame is. This transcribes that pose and
  // asserts containment at its maximum, which is stricter than any single frame the
  // renderer will actually show (the three oscillators only occasionally align).
  const boxes = [];
  const bb = new T.Box3();
  staticRoot.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    bb.setFromObject(object);
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    const emissive = material && material.emissive
      ? material.emissive.r + material.emissive.g + material.emissive.b : 0;
    boxes.push({
      box: bb.clone(),
      centre: bb.getCenter(new T.Vector3()),
      size: bb.getSize(new T.Vector3()),
      emissive,
      flame: material === palette.flame,
    });
  });
  const flames = boxes.filter(b => b.flame);
  assert.ok(flames.length >= 40,
    `expected the store's aisle candles, lanterns, sconces and bench lamp, found ${flames.length} flames`);

  // A shade is a SMALL emissive box the flame already sits inside. The 16 wall panes are
  // emissive too (town-materials' window glass glows rather than transmitting, which is
  // how this store is lit without spending a PointLight), but they are 1.1-1.3 m across,
  // so the 0.45 m ceiling keeps them out and pairs each flame with its actual fitting
  // instead of with a window it merely happens to stand behind.
  const shades = boxes.filter(b => !b.flame && b.emissive > 0.05
    && b.size.x <= 0.45 && b.size.y <= 0.45 && b.size.z <= 0.45);
  const shaded = [];
  for (const flame of flames) {
    const holding = shades.filter(shade => shade.box.containsPoint(flame.centre));
    if (!holding.length) continue;
    holding.sort((a, b) =>
      a.box.getSize(new T.Vector3()).length() - b.box.getSize(new T.Vector3()).length());
    shaded.push({flame, shade: holding[0]});
  }
  // 11 lanterns + 8 wall sconces + the printing bench's lamp globe. Asserted so that this
  // test cannot pass by quietly failing to pair anything at all.
  assert.ok(shaded.length >= 18,
    `${shaded.length} flames were paired with a fitting; the store draws 11 lanterns, 8 sconces and 1 lamp globe`);

  let breaches = 0;
  let tightest = Infinity;
  const worst = [];
  for (const {flame, shade} of shaded) {
    // Transcribed from poseFlames in neighborhood.ts. A flame this small is classified as
    // a candle (world scale y < 0.20 and x < 0.13), so it grows 18 percent vertically plus
    // a further 45 percent of that, 9 percent horizontally, tilts up to 0.065 rad, and is
    // lifted by 0.55 of its vertical growth. That lift is what pushed the sconce flames
    // through the rear face of their glass while they were authored 5 cm off centre.
    const s = flame.size;
    const candle = s.y < 0.20 && s.x < 0.13;
    const ampY = candle ? 0.18 : 0.05;
    const ampXZ = candle ? 0.09 : 0.03;
    const sy = s.y * (1 + ampY + ampY * 0.45);
    const sx = s.x * (1 + ampXZ);
    const sz = s.z * (1 + ampXZ * 0.7);
    const lift = candle ? (sy - s.y) * 0.55 : 0;
    const tilt = candle ? 0.065 : 0;
    const hx = sx / 2 * Math.cos(tilt) + sy / 2 * Math.sin(tilt);
    const hz = sz / 2 * Math.cos(tilt) + sy / 2 * Math.sin(tilt);
    const hy = sy / 2 * Math.cos(tilt) + Math.max(sx, sz) / 2 * Math.sin(tilt);
    const c = flame.centre;
    const grown = new T.Box3(
      new T.Vector3(c.x - hx, c.y - hy + lift, c.z - hz),
      new T.Vector3(c.x + hx, c.y + hy + lift, c.z + hz),
    );
    const b = shade.box;
    const clearance = Math.min(
      b.max.x - grown.max.x, grown.min.x - b.min.x,
      b.max.y - grown.max.y, grown.min.y - b.min.y,
      b.max.z - grown.max.z, grown.min.z - b.min.z,
    );
    tightest = Math.min(tightest, clearance);
    if (clearance < 0) {
      breaches++;
      worst.push(`(${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}) by ${(-clearance * 1000).toFixed(2)} mm`);
    }
  }
  assert.equal(breaches, 0,
    `${breaches} flames leave their fitting at maximum flicker: ${worst.slice(0, 6).join(', ')}`);
  // Reported because the margin is genuinely small by design - a flame that rattled around
  // its lantern would look wrong, and one welded to the glass would look dead.
  assert.ok(tightest > 0,
    `the tightest flame-to-fitting clearance is exactly zero, so a flame face is coincident with its glass`);
});

test('nothing drawn crosses the store entrance', () => {
  // The entrance test above proves the doorway is clear in the COLLISION model, by scanning
  // `colliders`. This one proves it is clear in the DRAWN geometry too. The two came apart:
  // the west-wall talavera dado was a single 17.6 m band centred on cz, so it ran straight
  // across the 3.2 m opening at waist height (y 0.095..1.145). Decoration carries no solid(),
  // so boundWalk, the interior route and the outdoor lane all walked through it and passed,
  // while AI 2's render of 465eb3c showed a tiled strip across the doorway: 36.8% of the clear
  // opening rectangle was filled with tile. Splitting the band around the opening brings it
  // to 0%.
  //
  // The rectangle is DERIVED, not restated, so this follows the door if it is ever moved. Note
  // which derivation: the collider scan gives the width a WALKER clears, which is about half a
  // metre narrower than the drawn opening because blockedAt inflates every surface by the 0.24 m
  // body radius. Testing only the walker width left a 0.30 m margin on each side where
  // decoration could cross the doorway visibly and still pass - proven by mutation, extending
  // each half of the split band 0.15 m into the opening was not caught. So the z limits come
  // from the inner faces of the two stone jambs that actually frame the drawn opening.
  const WALL_X = 73.0;
  let lo = null;
  let hi = null;
  {
    let run = [];
    const runs = [];
    for (let z = -57.6; z <= -40.4; z += 0.02) {
      if (!blockedAt(WALL_X, z, colliders, RADIUS, EYE)) run.push(z);
      else if (run.length) {runs.push([run[0], run[run.length - 1]]); run = [];}
    }
    if (run.length) runs.push([run[0], run[run.length - 1]]);
    const openings = runs.filter(([a, b]) => b - a > 0.6);
    assert.equal(openings.length, 1, `expected one entrance to test, found ${openings.length}`);
    [lo, hi] = openings[0];
  }
  assert.ok(hi - lo > 2.0, `the clear opening is only ${(hi - lo).toFixed(2)} m; nothing to test`);

  const boxes = [];
  const instanceMatrix = new T.Matrix4();
  staticRoot.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    if (object instanceof T.InstancedMesh) {
      // An instanced batch (slimmed blooms, sugar skulls, a petal carpet) covers every instance
      // at once, so its union box would report the whole store as crossing the doorway. Each
      // instance is measured where it is actually drawn instead.
      object.updateWorldMatrix(true, false);
      const base = new T.Box3().setFromBufferAttribute(object.geometry.attributes.position);
      for (let i = 0; i < object.count; i++) {
        object.getMatrixAt(i, instanceMatrix);
        const bounds = base.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(object.matrixWorld, instanceMatrix));
        if (!bounds.isEmpty()) boxes.push({object, bounds});
      }
      return;
    }
    const bounds = new T.Box3().setFromObject(object);
    if (bounds.isEmpty()) return;
    boxes.push({object, bounds});
  });
  const atWall = ({bounds}) => bounds.min.x < WALL_X + 0.5 && bounds.max.x > WALL_X - 0.5;

  // The jambs framing the opening: the two solid stone reveals immediately outside the walker's
  // clear run. Their inner faces are the drawn edges of the doorway.
  const jambs = boxes.filter(({object, bounds}) => atWall({bounds})
    && object.userData.solid === 'town opening stone jamb');
  assert.ok(jambs.length >= 2, `found ${jambs.length} stone jambs at the west wall; expected the two framing the entrance`);
  const northSide = jambs.filter(j => j.bounds.max.z <= lo + 0.35)
    .sort((a, b) => b.bounds.max.z - a.bounds.max.z)[0];
  const southSide = jambs.filter(j => j.bounds.min.z >= hi - 0.35)
    .sort((a, b) => a.bounds.min.z - b.bounds.min.z)[0];
  assert.ok(northSide && southSide, 'could not identify both jambs bracketing the entrance');
  const zLo = northSide.bounds.max.z;
  const zHi = southSide.bounds.min.z;
  assert.ok(zHi - zLo > hi - lo,
    `the drawn opening (${(zHi - zLo).toFixed(2)} m) came out narrower than the walker's clear run (${(hi - lo).toFixed(2)} m), so the jamb derivation is wrong`);

  // Only meshes reaching the doorway in x, and overlapping it in z, can cross it.
  const near = boxes.filter(({bounds}) => atWall({bounds}) && bounds.max.z > zLo && bounds.min.z < zHi);
  assert.ok(near.length > 5, `only ${near.length} meshes near the doorway; the scan would be vacuous`);

  // Head clearance and foot level, i.e. the drawn top and bottom of the opening. Both have to be
  // derived from geometry that CANNOT itself be an intrusion, or the test argues with itself: an
  // ankle-high strip laid across the doorway qualifies as "the highest surface underfoot" and
  // raises footLevel above its own top, so sampling starts above the very thing being tested and
  // reports the doorway clear. Proven by mutation. Same at the top - a band hung across the
  // opening at 1.90 m qualifies as "the lowest surface overhead" and lowers headClearance onto
  // its own underside.
  //
  // So: a floor is something you can stand on, which means it has to extend more than 2 m across
  // the doorway in x (the slab is 16 m; a decorative strip is 0.03 m). A lintel is structure, so
  // it has to carry a solid() (the west facade lintel does; decoration does not).
  const spanning = near.filter(({bounds}) => bounds.min.z <= zLo + 0.05 && bounds.max.z >= zHi - 0.05);
  const lintels = spanning.filter(({object, bounds}) => bounds.min.y > 1.5 && object.userData.solid);
  const floors = spanning.filter(({bounds}) => bounds.max.y < 0.5 && bounds.max.x - bounds.min.x > 2.0);
  assert.ok(lintels.length, 'nothing drawn spans the opening overhead, so there is no lintel to test against');
  assert.ok(floors.length, 'nothing drawn spans the opening underfoot, so there is no floor to test against');
  const headClearance = Math.min(...lintels.map(({bounds}) => bounds.min.y));
  const footLevel = Math.max(...floors.map(({bounds}) => bounds.max.y));
  assert.ok(headClearance - footLevel > 2.0,
    `the opening is only ${(headClearance - footLevel).toFixed(2)} m tall`);

  // Sample the rectangle a visitor both walks through and looks through, inset from the jambs,
  // the floor and the lintel so the surfaces that BOUND the opening are not counted as crossing it.
  const crossings = new Map();
  let samples = 0;
  let blocked = 0;
  for (let z = zLo + 0.02; z <= zHi - 0.02; z += 0.05) {
    for (let y = footLevel + 0.03; y <= headClearance - 0.05; y += 0.05) {
      samples++;
      for (const {object, bounds} of near) {
        if (z > bounds.min.z && z < bounds.max.z && y > bounds.min.y && y < bounds.max.y) {
          blocked++;
          const label = object.name || object.userData.solid
            || `unlabelled ${object.geometry.type} y ${bounds.min.y.toFixed(2)}..${bounds.max.y.toFixed(2)}`
               + ` z ${bounds.min.z.toFixed(2)}..${bounds.max.z.toFixed(2)}`;
          crossings.set(label, (crossings.get(label) || 0) + 1);
          break;
        }
      }
    }
  }
  assert.ok(samples > 500, `only ${samples} samples of the doorway; the scan would be vacuous`);
  assert.equal(blocked, 0,
    `${blocked} of ${samples} points (${(100 * blocked / samples).toFixed(1)}%) of the clear doorway`
    + ` rectangle z ${zLo.toFixed(2)}..${zHi.toFixed(2)}, y ${footLevel.toFixed(2)}..${headClearance.toFixed(2)}`
    + ` are inside drawn geometry, so a visitor sees it crossing the entrance:`
    + ` ${[...crossings.entries()].map(([k, v]) => `${k} (${v} points)`).join('; ')}`);
});


test('the expanded department hall does not occupy neighboring buildings', async () => {
  const {createNeighborhood} = await import(await sourceURL(src('neighborhood.ts')));
  const scene = new T.Scene();
  const world = createNeighborhood(scene);
  const foreign=world.colliders.filter(c=>c.maxX>73.4&&c.minX<88.6&&c.maxZ>-70.6&&c.minZ<-58.5
    &&c.maxY>.25&&c.minY<2.0&&!/market|town opening|town recessed|town window|town terracotta|family portrait/.test(c.name));
  assert.deepEqual(foreign, [], 'new sales floor intersects another building or obstacle');
});

test('new department displays preserve a broad central and rear circulation aisle', () => {
  for (let z=-68.7;z<=-58.5;z+=.2)for(let x=79.4;x<=81.6;x+=.2) {
    assert.equal(blockedAt(x,z,colliders,RADIUS,EYE),false,`central aisle blocked at ${x},${z}`);
  }
  for(let x=74;x<=88;x+=.2)assert.equal(blockedAt(x,-68.7,colliders,RADIUS,EYE),false,`rear aisle blocked at ${x}`);
});

test('the much larger store keeps geometry growth below its floor-area growth', () => {
  // Previous 288 m2 store: 2,487 mesh nodes and 144,880 triangles before batching.
  // The new 496 m2 hall should not simply multiply dense window flower boxes and
  // portrait materials in proportion to its larger floor. Include the residents.
  let meshes=0,triangles=0;const materials=new Set();
  for(const root of [staticRoot,dynamic])root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
    for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
  });
  assert.ok(meshes<3000,`${meshes} meshes: repeated decoration exceeds the store budget`);
  assert.ok(triangles<190000,`${triangles} triangles: avoid scaling detail with floor area`);
  assert.ok(materials.size<80,`${materials.size} materials: portrait prints should share materials`);
});

test('photo wires and the printing lamp reach real ceiling supports', () => {
  const boxOf=object=>new T.Box3().setFromObject(object);
  const room=market.getObjectByName('Photograph room');
  const ceiling=colliders.find(c=>c.name==='memorial market ceiling');
  const hangers=room.children.filter(o=>o.name==='Market ceiling hanger').map(boxOf);
  for(const wire of room.children.filter(o=>o.name==='Photograph drying wire')){
    const wireBounds=boxOf(wire);
    const ends=hangers.filter(bound=>bound.intersectsBox(wireBounds));
    assert.equal(ends.length,2);
    assert.ok(ends.every(bound=>Math.abs(bound.max.y-ceiling.minY)<.005));
  }
  const bench=room.getObjectByName('Photograph printing bench');
  const stem=boxOf(bench.getObjectByName('Market ceiling hanger'));
  assert.ok(Math.abs(stem.max.y-ceiling.minY)<.005);
  assert.ok(stem.intersectsBox(boxOf(bench.getObjectByName('Printing pendant shade'))));
});

test('market work lights reuse the two existing slots and the walker clears the main aisles', () => {
  const print=new T.PointLight(),prep=new T.PointLight();
  assert.equal(fittings.placePracticalLights(new T.Vector3(48,1.75,-49),print,prep),false);
  assert.equal(fittings.placePracticalLights(new T.Vector3(70,1.75,-49),print,prep),true,'the lamps are on before passing the doorway');
  assert.ok(print.distance>20&&prep.distance>20,'both fixtures reach across the hall');
  assert.equal(fittings.placePracticalLights(new T.Vector3(80,1.75,-50),print,prep),true);
  assert.deepEqual(print.position.toArray(),[75.6,2.04,-54.4]);
  assert.deepEqual(prep.position.toArray(),[86.9,2.43,-44.2]);
  assert.ok(print.intensity>0&&prep.intensity>0);
  const all=[...colliders,...fittings.visitorSpaces];
  for(let time=0;time<20;time+=.2){
    fittings.update(time,true,new T.Vector3(80.5,1.75,-52));
    for(let x=73;x<87.5;x+=.25)assert.equal(blockedAt(x,-49,all),false,'west entry aisle');
    for(let z=-49;z>-58.6;z-=.25)assert.equal(blockedAt(80.5,z,all),false,'north-south aisle');
  }
});

test("the store's festival displays are stocked, instanced and stand on real furniture", () => {
  const collect = name => {
    const list = [];
    for (const root of [staticRoot, dynamic]) root.traverse(o => {if (o.name === name) list.push(o);});
    return list;
  };
  const pieces = name => collect(name).reduce((sum, o) => sum + (o instanceof T.InstancedMesh ? o.count : 0), 0);
  // Every display is one instanced batch per material, so a table of sugar skulls costs a draw, not a mesh per skull.
  for (const [name, count] of [
    ['Sugar skull display', 12],
    ['Sugar skull table marigold swag', 11],
    ['Altar pan de muerto', 4],
    ['Offerings island pan de muerto', 3],
    ['Marigold petal carpet', 340],
  ]) {
    const list = collect(name);
    assert.ok(list.length > 0, `the store has no "${name}"`);
    assert.ok(list.every(o => o instanceof T.InstancedMesh), `"${name}" should be an instanced batch`);
    assert.equal(pieces(name), count, `"${name}" holds ${pieces(name)} pieces`);
    for (const o of list) {
      assert.equal(o.castShadow, false, `"${name}" should not cast shadows`);
      const b = new T.Box3().setFromObject(o);
      assert.ok(b.min.x >= 73.4 && b.max.x <= 88.6 && b.min.z >= -70.6 && b.max.z <= -40.4,
        `"${name}" leaves the store: x ${b.min.x.toFixed(2)}..${b.max.x.toFixed(2)}, z ${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)}`);
      assert.ok(b.min.y > 0 && b.max.y < 4.58, `"${name}" is not between the floor and the ceiling (y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)})`);
    }
  }
  // The skulls stand on the stepped table, and the table, the rack and the shelf are furniture a walker cannot pass through.
  const table = colliders.find(c => c.name === 'market sugar skull table');
  assert.ok(table, 'the sugar skull table has no collider');
  const skulls = new T.Box3().setFromObject(collect('Sugar skull display')[0]);
  assert.ok(skulls.min.x > table.minX && skulls.max.x < table.maxX && skulls.min.z > table.minZ && skulls.max.z < table.maxZ,
    'the sugar skulls are not on their table');
  assert.ok(skulls.min.y > table.maxY, 'the sugar skulls sink into their table');
  for (const [group, solid] of [
    ['Papel picado display rack', 'market papel picado rack plinth'],
    ['Barro pottery shelf', 'market barro pottery shelf board'],
  ]) {
    const node = market.getObjectByName(group);
    assert.ok(node, `the store has no "${group}"`);
    const box = new T.Box3().setFromObject(node);
    assert.ok(box.min.y < 0.05, `"${group}" does not stand on the floor (min y ${box.min.y.toFixed(3)})`);
    assert.ok(box.max.x <= 88.6 && box.min.z >= -70.6, `"${group}" leaves the store: x ${box.min.x.toFixed(2)}..${box.max.x.toFixed(2)}, z ${box.min.z.toFixed(2)}..${box.max.z.toFixed(2)}`);
    assert.ok(colliders.some(c => c.name.startsWith(solid)), `"${group}" has no collider`);
    // A sign names the display, so a visitor can tell what is for sale.
    let signed = false;
    node.traverse(o => {if (o instanceof T.Mesh && o.material.map) signed = true;});
    assert.ok(signed, `"${group}" is not labelled`);
  }
});

test('copal smoke and monarchs move while the camera is in the store and rest when it is away', () => {
  const smoke = dynamic.getObjectByName('Altar copal incense smoke');
  const monarchs = dynamic.getObjectByName('Memorial market monarch butterflies');
  assert.ok(smoke instanceof T.Points, 'the altar copalero gives off no smoke');
  assert.ok(monarchs instanceof T.InstancedMesh, 'no monarchs visit the altar');
  const read = () => [Array.from(smoke.geometry.attributes.position.array), Array.from(monarchs.instanceMatrix.array)];
  const near = new T.Vector3(80.5, EYE, -45), away = new T.Vector3(0, EYE, 0);
  fittings.update(1, true, near); const a = read();
  fittings.update(2, true, near); const b = read();
  assert.ok(a[0].some((v, i) => Math.abs(v - b[0][i]) > 1e-4), 'the copal smoke does not rise');
  assert.ok(a[1].some((v, i) => Math.abs(v - b[1][i]) > 1e-4), 'the monarchs do not fly');
  fittings.update(3, true, away); const c = read();
  fittings.update(4, true, away); const d = read();
  assert.deepEqual(c, d, 'the store animates for a camera that is nowhere near it');
});
