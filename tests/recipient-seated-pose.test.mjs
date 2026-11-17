import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

/**
 * Where the remembered recipient actually sits.
 *
 * Two defects were reported against the reserved seat and are pinned here, because each one is a
 * centimetre-scale error that no route or collision test could see - the walk ends in the right place
 * either way:
 *
 *   BELOW THE FLOOR. The seated pose lowered only the torso by 0.27. The skirt and soles go with the
 *   torso, so her soles sat at y 0.055 while the opera floor's top is 0.065: 1 cm of her under the
 *   floor, and 0.19 m of the hidden standing skirt under it too.
 *   IN THE CHAIR. Against the reserved chair's own batch - the cushion top is y 0.585 - her hip block's
 *   underside was at 0.42. She was 0.165 m down inside the seat with her hips running back through the
 *   backrest.
 *
 * The measurements below come from the built theatre and the built character, not from repeated
 * constants, so moving the seats or restyling her moves the test with them.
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
  T.TextureLoader.prototype.load = function () {return new T.Texture();}
}

const {createAfterlifeTheatre} = await import(await sourceURL(new URL('../src/world/afterlife-theatre.ts', import.meta.url).pathname));
const {createRememberedElder} = await import(await sourceURL(new URL('../src/world/remembered-elder.ts', import.meta.url).pathname));
const {createPalette} = await import(await sourceURL(new URL('../src/world/materials.ts', import.meta.url).pathname));

const palette = createPalette();
const plaza = new T.Group();
const theatre = createAfterlifeTheatre(plaza, palette);
theatre.group.updateMatrixWorld(true);

/** World box of one instance of an instanced batch, from its own matrix. */
function instanceBox(mesh, index) {
  const matrix = new T.Matrix4(), geometry = mesh.geometry.clone();
  mesh.getMatrixAt(index, matrix);
  geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(mesh.matrixWorld, matrix));
  const box = new T.Box3().setFromBufferAttribute(geometry.getAttribute('position'));
  geometry.dispose();
  return box;
}
/** The reserved chair's cushion: the stalls seat at the reserved position, as drawn. */
const cushions = theatre.group.getObjectByName('Opera velvet seat cushions');
const backs = theatre.group.getObjectByName('Opera velvet seat backs');
assert.ok(cushions && backs, 'the theatre draws its seat cushions and backs');

const reservedIndex = theatre.seats.findIndex(s => s.reserved);
assert.ok(reservedIndex >= 0, 'the theatre has exactly one reserved seat');
const cushion = instanceBox(cushions, reservedIndex);
const back = instanceBox(backs, reservedIndex);

/**
 * Every vertex the recipient draws, in world space, as she is posed. Vertices rather than named parts
 * because `batchRigid` merges her cream skirt pieces into one mesh, so per-part names do not survive
 * the build; the point cloud of what is actually drawn does.
 */
function visibleVertices(elder) {
  const points = [];
  elder.group.updateMatrixWorld(true);
  elder.group.traverse(o => {
    if (!o.isMesh) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;   // a hidden part is not drawn
    const position = o.geometry.attributes.position, scratch = new T.Vector3();
    for (let i = 0; i < position.count; i++) points.push(scratch.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).clone());
  });
  return points;
}
function wholeBox(elder, includeHidden = false) {
  const box = new T.Box3();
  elder.group.updateMatrixWorld(true);
  elder.group.traverse(o => {
    if (!o.isMesh) return;
    if (!includeHidden) {
      for (let q = o; q; q = q.parent) if (!q.visible) return;
    }
    box.expandByObject(o);
  });
  return box;
}

/** Place her exactly where the world puts her: the reserved seat, facing the stage (south, yaw PI). */
function seatHerself(elder) {
  elder.setSeated(true);
  elder.group.position.set(theatre.reservedSeat.position[0], 0.06, theatre.reservedSeat.position[2]);
  elder.group.rotation.y = Math.PI;
  elder.group.updateMatrixWorld(true);
}

test('seated in the reserved chair, no part of her is under the floor', () => {
  const elder = createRememberedElder(palette);
  seatHerself(elder);
  const shown = wholeBox(elder), everything = wholeBox(elder, true);
  // The opera floor's top is 0.065; the chair stands on it at y 0.08.
  assert.ok(shown.min.y >= 0.065,
    `her soles are at y ${shown.min.y.toFixed(3)}, under the opera floor (top 0.065)`);
  assert.ok(everything.min.y >= 0.065,
    `a hidden part (the standing skirt) reaches y ${everything.min.y.toFixed(3)}, under the opera floor; `
    + 'a hidden mesh is still measured and still drawn if anything forces visibility');
  assert.ok(shown.max.y > 1.2 && shown.max.y < 1.8,
    `seated, her head is at y ${shown.max.y.toFixed(2)}; she is not sitting at standing height`);
  elder.dispose();
});

test('seated in the reserved chair, her hips are on the cushion and clear of the backrest', () => {
  const elder = createRememberedElder(palette);
  seatHerself(elder);
  const points = visibleVertices(elder);
  const inside = (p, box) => p.x > box.min.x && p.x < box.max.x && p.y > box.min.y && p.y < box.max.y && p.z > box.min.z && p.z < box.max.z;
  const TOL = 0.01;
  const shrunken = box => new T.Box3(
    new T.Vector3(box.min.x + TOL, box.min.y + TOL, box.min.z + TOL),
    new T.Vector3(box.max.x - TOL, box.max.y - TOL, box.max.z - TOL),
  );
  // She was 0.165 m down inside the seat: her hip block passed through the cushion top. Nothing she
  // draws may be inside the cushion.
  const inCushion = points.filter(p => inside(p, shrunken(cushion)));
  assert.equal(inCushion.length, 0,
    `${inCushion.length} of her vertices are inside the seat cushion `
    + `(cushion y ${cushion.min.y.toFixed(3)}..${cushion.max.y.toFixed(3)}); she is sunk into the chair`);
  // Nor through the backrest behind it.
  const inBack = points.filter(p => inside(p, shrunken(back)));
  assert.equal(inBack.length, 0,
    `${inBack.length} of her vertices run into the seat back (z ${back.min.z.toFixed(2)}..${back.max.z.toFixed(2)})`);
  // She must be SITTING on it, not standing behind it or floating above it: her body has to come within
  // 6 cm of the cushion top while standing over the cushion's own footprint.
  const overCushion = points.filter(p =>
    p.x > cushion.min.x && p.x < cushion.max.x && p.z > cushion.min.z && p.z < cushion.max.z && p.y >= cushion.max.y);
  assert.ok(overCushion.length > 0, 'no part of her is over the seat at all');
  const closest = Math.min(...overCushion.map(p => p.y)) - cushion.max.y;
  assert.ok(closest <= 0.06,
    `her body starts ${closest.toFixed(3)} m above the cushion top (${cushion.max.y.toFixed(3)}); `
    + 'she would read as floating above the seat');
  // And she stays on her own chair: her hips must not spill over the neighbours 1.04 m away.
  const hipsBand = points.filter(p => p.y > cushion.max.y && p.y < cushion.max.y + 0.3);
  const minX = Math.min(...hipsBand.map(p => p.x)), maxX = Math.max(...hipsBand.map(p => p.x));
  assert.ok(minX > cushion.min.x - 0.12 && maxX < cushion.max.x + 0.12,
    `her hips span x ${minX.toFixed(2)}..${maxX.toFixed(2)}, wider than her chair `
    + `(${cushion.min.x.toFixed(2)}..${cushion.max.x.toFixed(2)})`);
  elder.dispose();
});

test('standing and seated are both above the floor, and standing does not move the chair', () => {
  const elder = createRememberedElder(palette);
  elder.setSeated(false);
  elder.group.position.set(theatre.reservedSeat.position[0], 0.06, theatre.reservedSeat.position[2]);
  elder.group.rotation.y = Math.PI;
  const standing = wholeBox(elder, true);
  assert.ok(standing.min.y >= 0.065, `standing, she is at y ${standing.min.y.toFixed(3)}`);
  assert.ok(standing.max.y > 1.6, 'standing, she is at standing height');
  seatHerself(elder);
  const seated = wholeBox(elder, true);
  assert.ok(seated.max.y < standing.max.y - 0.12,
    'sitting down must lower her head noticeably, not just her skirt');
  elder.setSeated(false);
  const again = wholeBox(elder, true);
  assert.ok(Math.abs(again.min.y - standing.min.y) < 1e-9 && Math.abs(again.max.y - standing.max.y) < 1e-9,
    'standing up must restore exactly the standing pose');
  elder.dispose();
});
