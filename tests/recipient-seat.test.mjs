import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {operaParterreFloorAt} from '../src/world/opera-layout.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';

/**
 * The remembered elder sitting in her reserved opera chair.
 *
 * Issue #30 reports two defects here: "the recipient-chair intersection and below-floor seated bounds".
 * Both were real, and neither is what a whole-body bounding box says, so this file measures vertices.
 *
 *   BELOW-FOOR SEATED BOUNDS. `setSeated` drops the torso group 0.27 m, which is right for the upper
 *   body - it puts her shoulders a seated 0.52 m above the cushion - but it also dragged the *standing*
 *   skirt down with it. That skirt hangs 0.86 m from the waist and is switched invisible when she sits,
 *   so nothing could be seen, yet it stayed in the scene graph and its hem ended up 0.198 m below the
 *   opera floor. Every bounding-box measurement of the seated character reported that hem, which is
 *   where the "0.19 m below floor" figure came from. The hidden group is now held at its standing
 *   height, so the character's bounds describe the figure that is actually there in both poses.
 *
 *   CHAIR INTERSECTION. Her seated thighs were authored 0.165 m below the cushion top, so she sat
 *   *inside* the seat rather than on it. Re-authored from measurements of the built chair: the seat
 *   surface is +0.525 and the finished floor is -0.020 in her own root frame, and the thighs and lower
 *   leg now span exactly those two heights.
 *
 * Two traps this file is written around:
 *
 *   MERGED-MESH AABBs LIE. `batchRigid` fuses the seated pose into one mesh, so its bounding box spans
 *   the thighs (on the cushion) and the shoes (on the floor, forward of the cushion) at once. Asking
 *   that box whether she intersects the cushion reports a 0.150 m overlap through the cushion's whole
 *   thickness even when she is resting correctly on top of it. Every check below is therefore per
 *   VERTEX, filtered to the chair part's own footprint.
 *
 *   HIDDEN AND PROXY GEOMETRY. The world attaches Distance/crowd proxies to characters for LOD, and the
 *   standing skirt is invisible when she is seated. Measuring either produces a result about geometry
 *   nobody can see, so both are excluded from the visible checks - and separately included in one
 *   bounds check, because that is exactly what the reported defect was about.
 *
 * The chair's own boxes are read off the built instanced meshes rather than restated, so a change to the
 * auditorium's seating moves these checks with it.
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

const build = async () => {
  const {createPalette} = await import(await sourceURL(new URL('../src/world/materials.ts', import.meta.url).pathname));
  const {createWorldOfTheDead} = await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts', import.meta.url).pathname));
  const scene = new T.Scene();
  const world = createWorldOfTheDead(scene, createPalette());
  world.setVisible(true);   // update() returns early while the world is invisible
  const recipient = scene.getObjectByName('Remembered loved one receiving the lantern');
  assert.ok(recipient, 'the world must contain the remembered elder');
  const cam = new T.Vector3(56.2, 83.35, -119.4);   // the visitor's reserved-seat view
  /** Drive to an escort progress and settle, so the pose is the one the visitor actually sees. */
  const drive = (progress) => {
    for (let k = 0; k < 3; k++) world.update(400 + progress * 10 + k * 0.05, true, 1, 1, 0, 1, cam.clone(), progress);
    scene.updateMatrixWorld(true);
  };
  return {scene, world, recipient, drive};
};

const isProxy = (o) => o.userData?.crowdProxy || /Distance proxy/.test(o.name || '');
const visibleChain = (o) => {let n = o; while (n) {if (!n.visible) return false; n = n.parent;} return true;};

/** Every world-space vertex of the recipient's geometry, optionally including hidden and proxy parts. */
function vertices(recipient, {hidden = false} = {}) {
  const out = [], v = new T.Vector3();
  recipient.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes?.position || isProxy(o)) return;
    if (!hidden && !visibleChain(o)) return;
    const a = o.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) out.push(v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).clone());
  });
  return out;
}

/**
 * The world box of one instanced chair part, for the instance nearest the reserved seat. Read from the
 * built scene so these checks follow the auditorium if its seating is ever re-authored.
 */
function chairPartBox(scene, meshName, reservedSeatWorld) {
  let best = null;
  const m4 = new T.Matrix4(), pos = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3();
  scene.traverse(o => {
    if (o.name !== meshName || !o.isInstancedMesh) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m4); m4.decompose(pos, q, sc);
      const centre = pos.clone().applyMatrix4(o.matrixWorld);
      const d = centre.distanceTo(reservedSeatWorld);
      if (!best || d < best.d) best = {d, index: i, mesh: o, centre};
    }
  });
  assert.ok(best && best.d < 1.2, `${meshName}: no instance near the reserved seat (nearest ${best?.d.toFixed(3)} m)`);
  const box = new T.Box3().setFromBufferAttribute(best.mesh.geometry.attributes.position);
  const m = new T.Matrix4();
  best.mesh.getMatrixAt(best.index, m);
  box.applyMatrix4(m).applyMatrix4(best.mesh.matrixWorld);
  return box;
}

test('the seated elder rests on her chair cushion and on the floor, instead of inside either', async () => {
  const {scene, recipient, drive} = await build();
  drive(1);   // fully arrived and seated

  const seatWorld = new T.Vector3(...recipient.getWorldPosition(new T.Vector3()).toArray());
  const cushion = chairPartBox(scene, 'Opera velvet seat cushions', seatWorld);
  const back = chairPartBox(scene, 'Opera velvet seat backs', seatWorld);
  const visible = vertices(recipient);
  assert.ok(visible.length > 20, 'the seated figure exposes no geometry to measure');

  // 1. Her lap rests ON the cushion. Filtered to the cushion's own x/z footprint, so the shoes - which
  //    are forward of it, on the floor - cannot drag this reading down, and a merged AABB cannot fake it.
  const overCushion = visible.filter(v =>
    v.x > cushion.min.x && v.x < cushion.max.x && v.z > cushion.min.z && v.z < cushion.max.z);
  assert.ok(overCushion.length > 8, 'no seated geometry is above the cushion footprint at all');
  const lapBottom = Math.min(...overCushion.map(v => v.y));
  const sunk = cushion.max.y - lapBottom;
  assert.ok(sunk <= 0.03,
    `she sits ${sunk.toFixed(3)} m INSIDE the seat cushion (lap bottom ${lapBottom.toFixed(3)}, cushion top `
    + `${cushion.max.y.toFixed(3)}) instead of resting on it - was 0.165 m before the seated pose was `
    + 're-authored from the chair\'s own measured heights');

  // 2. Her back is in front of the backrest, not through it. Filtered to the backrest's x/y footprint so
  //    only geometry that could actually reach it is considered.
  const atBack = visible.filter(v =>
    v.x > back.min.x && v.x < back.max.x && v.y > back.min.y && v.y < back.max.y);
  const rear = atBack.length ? Math.max(...atBack.map(v => v.z)) : -Infinity;
  assert.ok(rear <= back.min.z,
    `her body reaches z=${rear.toFixed(3)}, which is ${(rear - back.min.z).toFixed(3)} m through the front `
    + `face of the chair back at z=${back.min.z.toFixed(3)}`);

  // 3. Her feet reach the floor: not floating above it, not sunk through the opera's structural slab.
  const feet = Math.min(...visible.map(v => v.y));
  const floorY = (progress) => {
    const walk = underworldRecipientWalk(progress);
    return 82 + operaParterreFloorAt(walk.x, walk.z);
  };
  const seatedFloor = floorY(1);
  assert.ok(Math.abs(seatedFloor - 82.9) < 1e-9, `reserved row 20 surface is at ${seatedFloor.toFixed(3)} m`);
  assert.ok(feet >= seatedFloor - 0.02,
    `her seated geometry reaches y=${feet.toFixed(3)}, below the row 20 surface at ${seatedFloor.toFixed(3)}`);
  const chairPart = /^Opera (velvet seat cushions|velvet seat backs|gilded armrests|chair feet)$/;
  const ray = new T.Raycaster();
  ray.camera = new T.PerspectiveCamera();
  let floorTop = -Infinity;
  for (const dx of [-.4, 0, .4]) for (const dz of [-.4, 0, .4]) {
    ray.set(new T.Vector3(seatWorld.x + dx, seatedFloor + 0.3, seatWorld.z + dz), new T.Vector3(0, -1, 0));
    const hit = ray.intersectObject(scene, true).find(h => {
      if (isProxy(h.object) || !visibleChain(h.object) || chairPart.test(h.object.name || '')) return false;
      let n = h.object; while (n) {if (n === recipient) return false; n = n.parent;}
      return true;
    });
    if (hit && hit.point.y > floorTop) floorTop = hit.point.y;
  }
  const finishedRow20 = seatedFloor + 0.08;
  assert.ok(Math.abs(floorTop - finishedRow20) <= 0.03,
    `the measured row 20 floor is ${floorTop.toFixed(3)} m instead of the raked surface at ${finishedRow20.toFixed(3)}`);
  assert.ok(Math.abs(feet - floorTop) <= 0.03,
    `her feet are at ${feet.toFixed(3)} against a finished floor at ${floorTop.toFixed(3)} - `
    + `${(feet - floorTop).toFixed(3)} m, so she is either floating or sunk into the aisle`);
});

test('the seated character\'s reported bounds describe the figure that is actually visible', async () => {
  // This is the reported "below-floor seated bounds" defect, and it is a bounds defect rather than a
  // visible one: the hem that read as below floor belonged to the standing skirt, which setSeated hides.
  // It still had to be fixed, because the character's bounds are what culling, framing and any audit
  // read, and a figure whose bounds reach 0.198 m through the floor is reported wrongly by all of them.
  const {recipient, drive} = await build();
  drive(1);
  const all = vertices(recipient, {hidden: true});
  const box = new T.Box3();
  all.forEach(v => box.expandByPoint(v));
  const floorY = (progress) => {
    const walk = underworldRecipientWalk(progress);
    return 82 + operaParterreFloorAt(walk.x, walk.z);
  };
  const seatedFloor = floorY(1);
  assert.ok(box.min.y >= seatedFloor - 0.02,
    `the seated character's bounds reach y=${box.min.y.toFixed(3)}, below the row 20 surface at ${seatedFloor.toFixed(3)} m`);
  drive(0.5);
  const standing = new T.Box3();
  vertices(recipient, {hidden: true}).forEach(v => standing.expandByPoint(v));
  const standingFloor = floorY(0.5);
  assert.ok(standing.min.y >= standingFloor - 0.02,
    `her standing bounds reach y=${standing.min.y.toFixed(3)}, below the floor at ${standingFloor.toFixed(3)} m`);
});
