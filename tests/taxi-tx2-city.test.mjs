import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

/**
 * Lane tx2 (city and art) — numeric lane test for the procedural taxi town.
 *
 * Builds the whole city headlessly (permissive canvas mocks, same pattern as
 * the architecture tests) and checks the drive geometry, the merge/instance
 * budget and that the committed numeric report still matches the build.
 * Visual proof is not possible in this sandbox: PENDING_VISUAL_QA.
 */

const gradient = () => ({addColorStop() {}});
const ctx = new Proxy(
  {createLinearGradient: gradient, createRadialGradient: gradient, measureText: v => ({width: String(v).length * 12})},
  {get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true)},
);
globalThis.document = {
  createElement: () => ({width: 256, height: 256, getContext: () => ctx}),
  createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(v) {}}),
};
T.TextureLoader.prototype.load = function () { return new T.Texture(); };

const load = f => sourceURL(new URL('../' + f, import.meta.url).pathname).then(u => import(u));
const {createTaxiCity} = await load('src/taxi/tx2/city.ts');
const {measureCity, cityNumbers} = await load('src/taxi/tx2/metrics.ts');
const {BLOCKS, ROAD_LINES, KERB, LANE, STOP_OFFSET, onRoad, laneDistance, ringLoop, ringPose} = await load('src/taxi/tx2/layout.ts');
const {FARE_STOPS} = await load('src/taxi/tx2/stops.ts');

const scene = new T.Scene();
const city = createTaxiCity(scene);
scene.updateMatrixWorld(true);
const metrics = measureCity(city.root);

test('the taxi city exposes every fare stop position on a pull-over lane', () => {
  assert.equal(city.fareStops.length, 14);
  assert.equal(city.fareStopPositions.length, city.fareStops.length);
  assert.equal(city.counts.fareStops, FARE_STOPS.length);
  const seen = new Set();
  for (let i = 0; i < city.fareStops.length; i++) {
    const stop = city.fareStops[i];
    const [x, y, z] = stop.position;
    assert.equal(y, 0, `${stop.id}: stop position is ground level`);
    assert.ok(onRoad(x, z), `${stop.id}: stop must sit on the driveable surface`);
    // Pull-over point: between the lane centre and the kerb (1.8 m right of lane).
    const off = laneDistance(x, z);
    assert.ok(off > 1.2 && off < 2.6, `${stop.id}: pull-over distance ${off.toFixed(2)} m from the lane line`);
    // Right-hand traffic (Mexico): the stop sits to the RIGHT of its lane heading.
    const rx = -Math.cos(stop.heading), rz = Math.sin(stop.heading); // right = forward x up
    const alongX = Math.abs(Math.sin(stop.heading)) > 0.5;
    let nearest = Infinity, nearestLine = 0;
    for (const line of ROAD_LINES) {
      const d = alongX ? Math.abs(z - line) : Math.abs(x - line);
      if (d < nearest) { nearest = d; nearestLine = line; }
    }
    const offset = alongX ? z - nearestLine : x - nearestLine;
    const rightOffset = alongX ? rz : rx;
    assert.ok(Math.sign(offset) === Math.sign(rightOffset),
      `${stop.id}: stop must lie on the right of its lane (offset ${offset.toFixed(2)})`);
    assert.ok(Math.abs(offset - STOP_OFFSET * Math.sign(rightOffset)) < 0.25,
      `${stop.id}: stop offset ${offset.toFixed(2)} m from the street centre line`);
    assert.deepEqual(city.fareStopPositions[i], stop.position);
    assert.ok(!seen.has(`${x},${z}`), `${stop.id}: duplicate stop position`);
    seen.add(`${x},${z}`);
    // The altar stands on the sidewalk behind the stop, away from the road.
    const [ax, , az] = stop.altar;
    assert.ok(!onRoad(ax, az), `${stop.id}: altar must not sit on the road`);
    const dist = Math.hypot(ax - x, az - z);
    assert.ok(dist > 1.5 && dist < 5, `${stop.id}: altar sits beside its stop (${dist.toFixed(2)} m)`);
  }
});

test('every traffic ring stays on the driveable street network', () => {
  for (const b of BLOCKS) {
    const loop = ringLoop(b);
    assert.ok(loop.length > 60, `${b.id}: ring loop is long enough to drive`);
    for (let d = 0; d < loop.length; d += 2.5) {
      const pose = ringPose(loop, d);
      assert.ok(onRoad(pose.x, pose.z, 0.35), `${b.id}: ring point (${pose.x.toFixed(1)}, ${pose.z.toFixed(1)}) left the road`);
    }
  }
});

test('the city is merged or instanced inside the draw-call and triangle budget', () => {
  // RTX 5050 target of at least 80 fps at 1366x768 and 1920x1080: this scene
  // graph is a few hundred simple draw calls and well under a million
  // triangles, with zero per-frame work outside the small traffic fleet.
  assert.ok(metrics.drawCalls <= 320, `draw calls ${metrics.drawCalls} exceed 320`);
  assert.ok(metrics.meshes <= 320, `meshes ${metrics.meshes} exceed 320`);
  assert.ok(metrics.triangles <= 1_500_000, `triangles ${metrics.triangles} exceed 1.5M`);
  assert.ok(metrics.instancedMeshes >= 12, `instanced meshes ${metrics.instancedMeshes} below 12`);
  assert.ok(metrics.instances >= 4000, `instances ${metrics.instances} below 4000`);
  assert.ok(metrics.instancedTriangles > metrics.triangles * 0.05, 'instancing should carry real content');
  assert.equal(city.counts.buildings, 64, 'the eight house blocks hold 64 row houses');
  assert.ok(city.counts.streetlights >= 60, `streetlights ${city.counts.streetlights}`);
  assert.ok(city.counts.papelFlags >= 380, `papel picado flags ${city.counts.papelFlags}`);
  assert.ok(city.counts.petals >= 3600, `petals ${city.counts.petals}`);
});

test('ofrenda stops pair with alebrije passengers and candle flames', () => {
  let ofrendas = 0, alebrijes = 0, flames = 0;
  city.root.traverse(object => {
    if (!(object instanceof T.InstancedMesh)) return;
    if (object.name.startsWith('tx2 ofrenda ') && !object.name.includes('flame')) ofrendas += object.count;
    if (object.name.startsWith('tx2 alebrije ')) alebrijes += object.count;
    if (object.name === 'tx2 ofrenda candle flames') flames = object.count;
  });
  assert.equal(ofrendas, 14, 'one instanced ofrenda per fare stop');
  assert.ok(alebrijes >= 20, `alebrije passengers ${alebrijes}`);
  assert.ok(flames >= 40, `candle flames ${flames}`);
});

test('traffic cars drive on the streets and taxi spawn sits on the plaza ring', () => {
  const [sx, , sz] = city.taxiSpawn.position;
  assert.ok(onRoad(sx, sz), 'taxi spawn is on the road');
  assert.ok(laneDistance(sx, sz) < 0.6, 'taxi spawn is centred in its lane');
  for (const time of [0, 1.5, 6, 12, 23.5]) city.update(time, true);
  city.update(30, true);
  let posed = 0;
  city.root.traverse(object => {
    if (!(object instanceof T.InstancedMesh) || !object.name.includes('bodies')) return;
    const matrix = new T.Matrix4();
    for (let i = 0; i < object.count; i++) {
      object.getMatrixAt(i, matrix);
      const position = new T.Vector3().setFromMatrixPosition(matrix);
      if (position.lengthSq() > 0) {
        posed++;
        assert.ok(onRoad(position.x, position.z, 0.8), `traffic body at (${position.x.toFixed(1)}, ${position.z.toFixed(1)}) is off-road`);
      }
    }
  });
  assert.ok(posed >= 18, `posed traffic cars ${posed}`);
});

test('the committed numeric report matches the measured city', async () => {
  const report = await readFile(new URL('../src/taxi/tx2/REPORT.md', import.meta.url), 'utf8');
  const match = report.match(/```json\n([\s\S]*?)\n```/);
  assert.ok(match, 'REPORT.md contains a json block');
  const recorded = JSON.parse(match[1]);
  const measured = cityNumbers(city, metrics);
  assert.deepEqual(recorded, measured);
});
