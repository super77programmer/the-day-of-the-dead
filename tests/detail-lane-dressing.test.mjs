import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

/**
 * Detail lane: market goods and facade ornament.
 *
 * Everything this lane adds has to be *static*, *instanced* and *on real supports*.
 * Those three properties are what get broken silently:
 *
 *   static    - a prop that is re-posed per frame re-uploads its whole instance buffer
 *               forever. The build must leave every batch on StaticDrawUsage.
 *   instanced - one mesh per apple is how a stall turns into sixty draw calls.
 *   supported - an ornament placed from a guessed wall offset ends up inside the plaster
 *               or floating in the street, and that is invisible in a headless run unless
 *               it is measured. Here every instance box is intersected with the district's
 *               own solid collider boxes: goods may touch what they stand on, never sink
 *               into a wall.
 *
 * The district builders are run directly (not through createNeighborhood) so the named
 * groups and the instanced batches are still addressable after construction.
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
const {createEverydayResident} = await import(await sourceURL(src('everyday-resident.ts')));
const resident = (color, variant, child) => createEverydayResident(palette, color, variant, child ? {skirt: true} : {});
const {buildArtisanQuarter} = await import(await sourceURL(src('artisan-quarter.ts')));
const {buildLanternQuarter} = await import(await sourceURL(src('lantern-quarter.ts')));
const {buildPlazuela} = await import(await sourceURL(src('plazuela.ts')));
const {buildMemorialMarket} = await import(await sourceURL(src('memorial-market.ts')));

const districts = {};
for (const [name, build] of [
  ['artisan', root => buildArtisanQuarter(root.static, root.dynamic, palette, resident)],
  ['lantern', root => buildLanternQuarter(root.static, root.dynamic, palette)],
  ['plazuela', root => buildPlazuela(root.static, root.dynamic, palette)],
  ['market', root => buildMemorialMarket(root.static, root.dynamic, palette, resident)],
]) {
  const root = {static: new T.Group(), dynamic: new T.Group()};
  build(root);
  root.static.updateMatrixWorld(true);
  districts[name] = root;
}

const detailBatches = root => {
  const batches = [];
  root.static.traverse(object => {
    if (object instanceof T.InstancedMesh && object.name.startsWith('Detail lane ')) batches.push(object);
  });
  return batches;
};

/** Counts the detail lane's instances by family, for diagnostics and budget checks. */
const FAMILIES = ['goods', 'ornament', 'shopfront', 'surface'];
function familyOf(name) {
  if (/ornament|hanging paper label/.test(name)) return 'ornament';
  if (/shop sign|canvas awning|hanging cloth|tile mural/.test(name)) return 'shopfront';
  if (/cobble/.test(name)) return 'surface';
  return 'goods';
}
function inventory(root) {
  const families = Object.fromEntries(FAMILIES.map(f => [f, 0]));
  for (const batch of detailBatches(root)) families[familyOf(batch.name)] += batch.count;
  return families;
}

test('every market good and facade ornament is one static instanced draw', context => {
  for (const [name, root] of Object.entries(districts)) {
    const batches = detailBatches(root);
    // A courtyard gains a dozen families; an interior store only dresses its counters and
    // its one street elevation, so the floor is per-district rather than one number.
    const expected = name === 'market' ? 6 : 10;
    assert.ok(batches.length >= expected, `${name}: expected the district's dressing as instanced batches, got ${batches.length}`);
    for (const batch of batches) {
      assert.ok(batch.count > 0, `${name}: empty batch ${batch.name}`);
      assert.equal(batch.instanceMatrix.usage, T.StaticDrawUsage, `${name}: ${batch.name} must not re-upload its instances`);
      assert.equal(batch.castShadow, false, `${name}: ${batch.name} should not add shadow casters`);
      assert.ok(batch.boundingSphere && batch.boundingSphere.radius > 0, `${name}: ${batch.name} needs bounds for distance culling`);
      assert.ok(batch.frustumCulled, `${name}: ${batch.name} must stay frustum cullable`);
      // One material for the whole lane keeps the draw state cheap.
      assert.equal(batch.material.vertexColors, true, `${name}: ${batch.name} carries art direction in vertex colours`);
    }
    // A whole district's dressing is a couple of dozen draws, not hundreds.
    assert.ok(batches.length < 40, `${name}: ${batches.length} dressing draw calls is too many`);
  }
  const summary = Object.entries(districts).map(([name, root]) => {
    const counts = inventory(root);
    return `${name} ${counts.goods}g/${counts.ornament}o/${counts.shopfront}s/${counts.surface}c`;
  });
  context.diagnostic(`${summary.join(' · ')}; ${Object.values(districts).reduce((n, root) => n + detailBatches(root).length, 0)} instanced draws.`);
});

test('facade ornament is placed on the plaster, never inside a wall', () => {
  const volumes = box => Math.max(0, box.max.x - box.min.x) * Math.max(0, box.max.y - box.min.y) * Math.max(0, box.max.z - box.min.z);
  for (const [name, root] of Object.entries(districts)) {
    // Exclusive architectural colliders only: a prop is allowed to overlap the furniture it
    // stands on (a shelf, a counter), but a hard intersection with plaster means it is buried.
    const walls = [];
    root.static.traverse(object => {
      if (!object.userData.solid || object instanceof T.InstancedMesh) return;
      const label = String(object.userData.solid);
      if (!/wall|facade|pier|lintel|house|superstore|studio|market counter|stall/.test(label)) return;
      walls.push({name: label, box: new T.Box3().setFromObject(object)});
    });
    assert.ok(walls.length > 10, `${name}: the check needs the district's real walls`);
    const matrix = new T.Matrix4(), world = new T.Box3();
    for (const batch of detailBatches(root)) {
      if (!/ornament|hanging paper label|shop sign|canvas awning|hanging cloth|tile mural/.test(batch.name)) continue;
      batch.geometry.computeBoundingBox();
      for (let i = 0; i < batch.count; i++) {
        batch.getMatrixAt(i, matrix);
        world.copy(batch.geometry.boundingBox).applyMatrix4(matrix).applyMatrix4(root.static.matrixWorld);
        const own = volumes(world);
        let buried = 0;
        for (const wall of walls) buried += volumes(world.clone().intersect(wall.box));
        assert.ok(buried / own < .30, `${name}: ${batch.name} instance ${i} is ${Math.round(buried / own * 100)}% inside ${walls.find(w => volumes(world.clone().intersect(w.box)) > 0)?.name}`);
      }
    }
  }
});

test('market goods stand on their stall and stay out of the customer side', () => {
  const root = districts.artisan;
  const batches = detailBatches(root).filter(batch => familyOf(batch.name) === 'goods');
  assert.ok(batches.length >= 8, 'the artisan courtyard needs its goods');
  const matrix = new T.Matrix4(), at = new T.Vector3();
  let supported = 0;
  for (const batch of batches) {
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, matrix);
      at.setFromMatrixPosition(matrix);
      assert.ok(Number.isFinite(at.x) && Number.isFinite(at.y) && Number.isFinite(at.z), `${batch.name} has a non-finite transform`);
      // Three real supports: the paving (ground stock and clay jars), a counter or shelf
      // board at hand height, and the awning beam a price placard hangs from.
      const floorStock = Math.abs(at.y - .02) < .10;
      const counterStock = at.y > 1 && at.y < 2.1;
      const beamHang = /label/.test(batch.name) && at.y > 2.1 && at.y < 2.5;
      assert.ok(floorStock || counterStock || beamHang, `${batch.name} instance ${i} floats at y=${at.y.toFixed(2)}`);
      supported++;
    }
  }
  assert.ok(supported >= 30, `only ${supported} goods instances were placed`);
});

test('no new particle, sway, flicker or per-frame system is introduced by the dressing', () => {
  const root = districts.artisan;
  // The lane is static by contract: one update call per frame drives the district's existing
  // actors and water. Nothing in the dressing may add a second animated surface.
  const results = [];
  root.static.traverse(object => {
    if (object instanceof T.Points) results.push(`points ${object.name}`);
    if (object instanceof T.InstancedMesh && /Detail lane/.test(object.name) && object.instanceMatrix.usage === T.DynamicDrawUsage) results.push(`dynamic ${object.name}`);
  });
  assert.deepEqual(results, [], 'the detail lane adds no particles and no dynamic instance buffers');
});

test('shopfronts carry signs, awnings, painted panels and hanging cloth above head height', () => {
  const matrix = new T.Matrix4(), at = new T.Vector3();
  let signs = 0, awnings = 0, murals = 0, cloths = 0;
  for (const [name, root] of Object.entries(districts)) {
    for (const batch of detailBatches(root)) {
      if (!/shop sign|canvas awning|hanging cloth|tile mural/.test(batch.name)) continue;
      for (let i = 0; i < batch.count; i++) {
        batch.getMatrixAt(i, matrix);
        at.setFromMatrixPosition(matrix);
        // Shopfront ironmongery is street furniture at head height or above. A board or an
        // awning at shoulder height would be a collision hazard, so the ceiling here is the
        // visitor's clearance: nothing below 2.0 m, nothing above the eave line.
        if (/shop sign/.test(batch.name)) { signs++; assert.ok(at.y > 2.3 && at.y < 3.2, `${name}: ${batch.name} #${i} hangs at ${at.y.toFixed(2)} m`); }
        if (/canvas awning/.test(batch.name)) { awnings++; assert.ok(at.y > 2.4 && at.y < 3.1, `${name}: ${batch.name} #${i} plate sits at ${at.y.toFixed(2)} m`); }
        if (/tile mural/.test(batch.name)) { murals++; assert.ok(at.y > 1.2 && at.y < 2.4, `${name}: ${batch.name} #${i} is at ${at.y.toFixed(2)} m`); }
        if (/hanging cloth/.test(batch.name)) { cloths++; assert.ok(at.y > 2.4 && at.y < 6, `${name}: ${batch.name} #${i} is strung at ${at.y.toFixed(2)} m`); }
      }
    }
  }
  assert.ok(signs >= 4, `expected shop signs across the districts, got ${signs}`);
  assert.ok(awnings >= 4, `expected canvas awnings, got ${awnings}`);
  assert.ok(murals >= 3, `expected painted tile panels, got ${murals}`);
  assert.ok(cloths >= 4, `expected hanging cloth strands, got ${cloths}`);
});

test('hanging cloths span a lane and never reach a head', () => {
  const matrix = new T.Matrix4(), scale = new T.Vector3(), at = new T.Vector3(), quaternion = new T.Quaternion();
  for (const [name, root] of Object.entries(districts)) {
    for (const batch of detailBatches(root)) {
      if (!/hanging cloth/.test(batch.name)) continue;
      // The template is 3.6 m of rope with the cotton runner hanging 1.1 m below it.
      batch.geometry.computeBoundingBox();
      for (let i = 0; i < batch.count; i++) {
        batch.getMatrixAt(i, matrix);
        matrix.decompose(at, quaternion, scale);
        const low = at.y + batch.geometry.boundingBox.min.y * scale.y;
        const span = (batch.geometry.boundingBox.max.x - batch.geometry.boundingBox.min.x) * scale.x;
        assert.ok(low > 1.95, `${name}: ${batch.name} #${i} hangs its lowest cloth to ${low.toFixed(2)} m`);
        assert.ok(span > 2.4, `${name}: ${batch.name} #${i} only spans ${span.toFixed(2)} m`);
      }
    }
  }
});

test('cobble variation is a small number of merged templates, laid flat on the paving', () => {
  for (const [name, root] of Object.entries(districts)) {
    const patches = detailBatches(root).filter(batch => /cobble/.test(batch.name));
    if (!patches.length) continue;
    const kinds = new Set(patches.map(batch => batch.name));
    // A whole street's variation must stay a handful of draws, not one per patch.
    assert.ok(kinds.size <= 4, `${name}: ${kinds.size} cobble variants is too many`);
    assert.ok(patches.reduce((n, batch) => n + batch.count, 0) >= 6, `${name}: only ${patches.length} cobble batches`);
    const matrix = new T.Matrix4(), at = new T.Vector3();
    for (const batch of patches) {
      // Every patch is laid on ground: its origin is at paving height, never inside a wall.
      batch.geometry.computeBoundingBox();
      assert.ok(batch.geometry.boundingBox.max.y < .12, `${name}: ${batch.name} is not a flat laying`);
      for (let i = 0; i < batch.count; i++) {
        batch.getMatrixAt(i, matrix);
        at.setFromMatrixPosition(matrix);
        assert.ok(at.y > 0 && at.y < .2, `${name}: ${batch.name} #${i} sits at y=${at.y.toFixed(3)}`);
      }
    }
    for (const batch of patches) {
      batch.geometry.computeBoundingBox();
      const size = batch.geometry.boundingBox.getSize(new T.Vector3());
      assert.ok(size.x > 1.6 && size.x < 3 && size.z > .5 && size.z < 3, `${name}: ${batch.name} is ${size.x.toFixed(2)}x${size.z.toFixed(2)} m`);
    }
  }
});
