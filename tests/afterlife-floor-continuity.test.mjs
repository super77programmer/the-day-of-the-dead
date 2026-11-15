import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeWalkable, afterlifeRegion} from './helpers/afterlife-walkable.mjs';

/**
 * Every step runtime.ts allows in the World of the Dead must have floor actually drawn beneath it.
 *
 * This is the invariant that the south overlook broke. runtime.ts allows the RECTANGLE
 * |x-58|<=8.5, z=-99..-93.5, but the floor there was drawn as a rectangle only from z=-96.8 north,
 * with the Arrival Terrace's CIRCULAR disc (radius 9.8 at (58,-104)) under the southern part. A
 * circle meeting a rectangle's corners leaves gaps. The measured pre-fix hole was 6.31 m2 after the
 * removed sky bridge had previously covered part of the north edge: two wedges up to 1.75 m wide
 * along the west/east sides, plus the exposed northern edge. A visitor walking the balcony could
 * look down into a void despite being allowed to stand there.
 *
 * Neither the collision model nor the geometry audit can see this. The collision model is happy
 * because the walkable predicate IS the rectangle - there is no collider to be missing. The geometry
 * audit asks whether props float or clip, counting only geometry in the visitor's body band from
 * 0.25 m above the floor, so a floor that is absent is not a prop that is present. Only casting a
 * ray down from a place the visitor is allowed to stand, and asking what the renderer would draw
 * there, connects the two.
 *
 * The realm is large and a naive raycast over every walkable sample against every mesh takes about
 * 80 s, so floor-band meshes are bucketed into a 2 m spatial hash first and each sample is cast only
 * against its own bucket. That keeps this under a few seconds while still testing real triangles -
 * an axis-aligned box test would be wrong here, because the whole defect is a circular disc whose
 * bounding box covers the corners the disc itself does not.
 */

const context = new Proxy(
  {createLinearGradient: () => ({addColorStop() {}}), measureText: value => ({width: String(value).length * 12})},
  {get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => (o[k] = v, true)},
);
if (!globalThis.document) {
  globalThis.document = {
    createElement: () => ({width: 512, height: 512, getContext: () => context}),
    createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(value) {}}),
  };
  T.TextureLoader.prototype.load = function () {return new T.Texture();};
}

const FLOOR = 82.0;          // UNDERWORLD_Y, the realm's finished floor level
// The band is measured, not assumed. Finished walking surfaces sit around y=82.00..82.06, while the
// next flat surfaces above them are at y=82.81. So +/-0.25 m takes in real floors and excludes
// scenery. A wider band is dangerous: a kerb at y=82.33..82.77 once counted as floor over a gap.
const BAND_LO = FLOOR - 0.25; // a surface this far below the floor is a pit, not a floor
const BAND_HI = FLOOR + 0.25; // and this far above is a step or a prop, not a floor
const CELL = 0.5;            // raster cell; the walkable scan step matches it
const FLAT = 0.7;            // |normal.y| above which a triangle counts as a walking surface

test('every walkable step in the World of the Dead has floor drawn beneath it', async () => {
  const {createPalette} = await import(await sourceURL(new URL('../src/world/materials.ts', import.meta.url).pathname));
  const {createWorldOfTheDead} = await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts', import.meta.url).pathname));
  const scene = new T.Scene();
  createWorldOfTheDead(scene, createPalette());
  // v38 building culling hides nodes by camera, and a hidden node is still drawn floor as far as a
  // visitor standing on it is concerned; force everything visible so this sees the whole realm.
  let forced = 0;
  scene.traverse(object => {if (!object.visible) {object.visible = true; forced++;}});
  scene.updateMatrixWorld(true);
  assert.ok(forced > 0, 'no culled nodes were found, so this did not examine the whole realm');

  // Rasterise the floor once, instead of casting a ray per sample. The realm's 514 floor-band meshes
  // carry about 513k triangles, so raycasting 10.5k samples against them costs ~54 s; bucketing the
  // near-horizontal triangles by cell and testing point-in-triangle costs well under a second and is
  // exact, which an axis-aligned box test would not be. Boxes are wrong here twice over: the defect
  // is a circular terrace disc whose bounding box covers corners the disc does not, and that disc's
  // cap is a triangle fan, so a fan triangle's bounding box spans half the disc and would hide the
  // very gap being looked for. Point-in-triangle has no such blind spot.
  //
  // Instanced meshes are expanded per instance, because builders may use instances for real flat
  // surfaces too. What IS skipped is the named decal class - the
  // marigold petal carpets and cempasúchil blooms - because those are scatter lying ON a floor rather
  // than a floor you stand on, and counting them would let a sample pass on the strength of petals
  // covering a hole. That is the same class tools/afterlife-geometry-audit.mjs skips.
  const DECAL = /Marigold petal carpet|Cempasúchil blooms/i;
  const bounds = new T.Box3();
  const local = new T.Box3();
  const triangles = [];           // flat: ax,az, bx,bz, cx,cz per triangle
  const cells = new Map();        // "gx:gz" -> triangle indices
  const vA = new T.Vector3(), vB = new T.Vector3(), vC = new T.Vector3();
  const e1 = new T.Vector3(), e2 = new T.Vector3();
  const instance = new T.Matrix4();
  const matrix = new T.Matrix4();
  let flat = 0;
  scene.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    const geometry = object.geometry;
    const position = geometry.attributes?.position;
    if (!position) return;
    if (object.isInstancedMesh) {
      if (DECAL.test(object.name)) return;
      local.setFromBufferAttribute(position);
    } else {
      bounds.setFromObject(object);
    }
    const index = geometry.index;
    const count = index ? index.count : position.count;
    const instances = object.isInstancedMesh ? object.count : 1;
    for (let n = 0; n < instances; n++) {
      if (object.isInstancedMesh) {
        object.getMatrixAt(n, instance);
        matrix.multiplyMatrices(object.matrixWorld, instance);
        bounds.copy(local).applyMatrix4(instance).applyMatrix4(object.matrixWorld);
      } else {
        matrix.copy(object.matrixWorld);
      }
      if (bounds.isEmpty() || bounds.max.y < BAND_LO || bounds.min.y > BAND_HI) continue;
      for (let i = 0; i + 2 < count; i += 3) {
      vA.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(matrix);
      vB.fromBufferAttribute(position, index ? index.getX(i + 1) : i + 1).applyMatrix4(matrix);
      vC.fromBufferAttribute(position, index ? index.getX(i + 2) : i + 2).applyMatrix4(matrix);
      const y = (vA.y + vB.y + vC.y) / 3;
      if (y < BAND_LO || y > BAND_HI) continue;
      // Only a surface you can stand on: the disc's side wall and every railing are excluded here.
      e1.subVectors(vC, vB);
      e2.subVectors(vA, vB);
      e1.cross(e2);
      const length = e1.length();
      if (!length || Math.abs(e1.y / length) < FLAT) continue;
      flat++;
      const id = triangles.length / 6;
      triangles.push(vA.x, vA.z, vB.x, vB.z, vC.x, vC.z);
      const minX = Math.min(vA.x, vB.x, vC.x), maxX = Math.max(vA.x, vB.x, vC.x);
      const minZ = Math.min(vA.z, vB.z, vC.z), maxZ = Math.max(vA.z, vB.z, vC.z);
      for (let gx = Math.floor(minX / CELL); gx <= Math.floor(maxX / CELL); gx++) {
        for (let gz = Math.floor(minZ / CELL); gz <= Math.floor(maxZ / CELL); gz++) {
          const key = `${gx}:${gz}`;
          let bucket = cells.get(key);
          if (!bucket) {bucket = []; cells.set(key, bucket);}
          bucket.push(id);
        }
      }
      }
    }
  });
  assert.ok(flat > 500, `only ${flat} near-horizontal floor triangles were rasterised; the scan would be vacuous`);

  const inside = (px, pz, id) => {
    const t = id * 6;
    const ax = triangles[t], az = triangles[t + 1];
    const bx = triangles[t + 2], bz = triangles[t + 3];
    const cx = triangles[t + 4], cz = triangles[t + 5];
    const d1 = (px - bx) * (az - bz) - (ax - bx) * (pz - bz);
    const d2 = (px - cx) * (bz - cz) - (bx - cx) * (pz - cz);
    const d3 = (px - ax) * (cz - az) - (cx - ax) * (pz - az);
    const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
    return !(hasNegative && hasPositive);
  };

  const gaps = [];
  let walkable = 0;
  for (let x = 40; x <= 110; x += CELL) {
    for (let z = -162; z <= -90; z += CELL) {
      if (!afterlifeWalkable(x, z)) continue;
      walkable++;
      const bucket = cells.get(`${Math.floor(x / CELL)}:${Math.floor(z / CELL)}`);
      if (!bucket || !bucket.some(id => inside(x, z, id))) {
        gaps.push({x, z, candidates: bucket ? bucket.length : 0});
      }
    }
  }
  assert.ok(walkable > 8000, `only ${walkable} walkable samples; the realm scan would be vacuous`);
  assert.equal(gaps.length, 0,
    `${gaps.length} of ${walkable} walkable samples in the World of the Dead have no floor drawn`
    + ` beneath them, so a visitor stands over the void. First ${Math.min(12, gaps.length)}: `
    + gaps.slice(0, 12)
      .map(g => `(${g.x.toFixed(2)},${g.z.toFixed(2)}) in ${afterlifeRegion(g.x, g.z)}`
        + ` with ${g.candidates} floor triangle(s) in its cell`)
      .join('; '));
});

