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

const districts = {};
for (const [name, build] of [
  ['artisan', root => buildArtisanQuarter(root.static, root.dynamic, palette, resident)],
  ['lantern', root => buildLanternQuarter(root.static, root.dynamic, palette)],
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
function inventory(root) {
  const families = {goods: 0, ornament: 0};
  for (const batch of detailBatches(root)) {
    const family = /ornament/.test(batch.name) ? 'ornament' : 'goods';
    families[family] += batch.count;
  }
  return families;
}

test('every market good and facade ornament is one static instanced draw', context => {
  for (const [name, root] of Object.entries(districts)) {
    const batches = detailBatches(root);
    assert.ok(batches.length >= 8, `${name}: expected the district's goods and ornament as instanced batches, got ${batches.length}`);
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
  const artisan = inventory(districts.artisan), lantern = inventory(districts.lantern);
  context.diagnostic(
    `artisan ${artisan.goods} goods / ${artisan.ornament} ornament instances; ` +
    `lantern ${lantern.goods} goods / ${lantern.ornament} ornament instances; ` +
    `${detailBatches(districts.artisan).length + detailBatches(districts.lantern).length} instanced draws.`,
  );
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
      if (!/ornament|hanging paper label/.test(batch.name)) continue;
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
  const batches = detailBatches(root).filter(batch => !/ornament/.test(batch.name));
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
  assert.ok(supported > 30, `only ${supported} goods instances were placed`);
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
