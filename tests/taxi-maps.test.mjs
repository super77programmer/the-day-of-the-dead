import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {sourceURL} from './helpers/source-loader.mjs';

const TYPES = fileURLToPath(new URL('../src/taxi/maps/types.ts', import.meta.url));
const INDEX = fileURLToPath(new URL('../src/taxi/maps/index.ts', import.meta.url));
const ROAD_TILE = fileURLToPath(new URL('../src/taxi/maps/road-tile.ts', import.meta.url));
const MAP_FILES = [
  fileURLToPath(new URL('../src/taxi/maps/plaza-loop.ts', import.meta.url)),
  fileURLToPath(new URL('../src/taxi/maps/marigold-highway.ts', import.meta.url)),
  fileURLToPath(new URL('../src/taxi/maps/cemetery-hills.ts', import.meta.url)),
];
const ARABIC = /[\u0600-\u06FF]/;

async function loadMap(file) {
  const mod = await import(await sourceURL(file));
  return mod.map;
}

function isRigid(matrix) {
  // The last tile of an edge is scaled in Z to fit, so only the rotation
  // part needs to be rigid: X/Y scale 1, unit quaternion, orthogonal axes.
  const o = new T.Object3D();
  o.matrix.copy(matrix);
  const position = new T.Vector3();
  const quaternion = new T.Quaternion();
  const scale = new T.Vector3();
  o.matrix.decompose(position, quaternion, scale);
  const qLen = Math.sqrt(quaternion.x ** 2 + quaternion.y ** 2 + quaternion.z ** 2 + quaternion.w ** 2);
  return Math.abs(qLen - 1) < 1e-4 && Math.abs(scale.x - 1) < 1e-4 && Math.abs(scale.y - 1) < 1e-4;
}

// road-tile.ts imports three; transpile it and point the bare specifier at the
// real three module (no renderer is constructed in these checks).
async function loadRoadTile() {
  const three = import.meta.resolve('three');
  const addons = import.meta.resolve('three/addons/utils/BufferGeometryUtils.js');
  const stub = `export * from '${three}'; export {mergeGeometries} from '${addons}'; export class WebGLRenderer { constructor() { this.domElement = document.createElement('canvas'); } }`;
  const stubURL = 'data:text/javascript;base64,' + Buffer.from(stub).toString('base64');
  const typesUrl = await sourceURL(TYPES);
  let code = readFileSync(ROAD_TILE, 'utf8');
  code = ts.transpileModule(code, {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext}}).outputText;
  code = code.replaceAll("'three'", `'${stubURL}'`).replaceAll('"three"', `"${stubURL}"`);
  code = code.replaceAll("'three/addons/utils/BufferGeometryUtils.js'", `'${addons}'`).replaceAll('"three/addons/utils/BufferGeometryUtils.js"', `"${addons}"`);
  code = code.replaceAll("'./types'", `'${typesUrl}'`).replaceAll('"./types"', `"${typesUrl}"`);
  const url = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  return import(url);
}

test('the taxi registry lists three original maps with ids, titles and defaults', async () => {
  const {listMaps, getMap} = await import(await sourceURL(INDEX));
  const maps = listMaps();
  assert.equal(maps.length, 3);
  assert.equal(maps.map((m) => m.id).sort().join(','), 'cemetery-hills,marigold-highway,plaza-loop');
  for (const m of maps) {
    assert.ok(m.title && m.titleEs, `${m.id} has bilingual titles`);
    assert.ok(['day', 'dusk', 'night'].includes(m.defaultTimeOfDay));
  }
  assert.equal(getMap('plaza-loop').defaultTimeOfDay, 'day');
  assert.equal(getMap('marigold-highway').defaultTimeOfDay, 'day');
  assert.equal(getMap('cemetery-hills').defaultTimeOfDay, 'night');
  assert.equal(getMap('does-not-exist'), undefined);
});

test('every taxi map is a sound road graph with spawn points and passenger stops', async () => {
  const {validateMap, MAP_PERF_BUDGET} = await import(await sourceURL(TYPES));
  for (const file of MAP_FILES) {
    const map = await loadMap(file);
    const errors = validateMap(map);
    assert.equal(errors.length, 0, `${map.id}: ${errors.join('; ')}`);
    assert.ok(map.nodes.length >= 3, `${map.id} has nodes`);
    assert.ok(map.edges.length >= 2, `${map.id} has edges`);
    assert.ok(map.spawns.length > 0, `${map.id} has spawn points`);
    assert.ok(map.stops.length > 0, `${map.id} has passenger stops`);
    assert.ok(map.perf.estimatedTiles <= MAP_PERF_BUDGET.estimatedTiles, `${map.id} tile budget`);
    assert.ok(map.perf.estimatedDrawCalls <= MAP_PERF_BUDGET.estimatedDrawCalls, `${map.id} draw-call budget`);
    assert.ok(map.perf.estimatedTriangles <= MAP_PERF_BUDGET.estimatedTriangles, `${map.id} triangle budget`);
  }
});

test('every map offers the player day, dusk and night skies', async () => {
  for (const file of MAP_FILES) {
    const map = await loadMap(file);
    for (const tod of ['day', 'dusk', 'night']) {
      const sky = map.sky[tod];
      assert.ok(sky, `${map.id} sky for ${tod}`);
      assert.equal(sky.timeOfDay, tod);
      assert.ok(sky.label && sky.labelEs, `${map.id} ${tod} bilingual labels`);
      assert.ok(/^#[0-9a-f]{6}$/.test(sky.background));
      assert.ok(/^#[0-9a-f]{6}$/.test(sky.fog));
      assert.ok(sky.fogDensity > 0);
      assert.ok(/^#[0-9a-f]{6}$/.test(sky.sun));
      assert.ok(/^#[0-9a-f]{6}$/.test(sky.ground));
    }
    assert.ok(map.sky[map.defaultTimeOfDay], `${map.id} default sky exists`);
    assert.ok(map.camera.position.every(Number.isFinite));
    assert.ok(map.camera.lookAt.every(Number.isFinite));
  }
});

test('spawns and stops sit on their edges, in range and in the correct lanes', async () => {
  const {edgeLength} = await import(await sourceURL(TYPES));
  for (const file of MAP_FILES) {
    const map = await loadMap(file);
    const lengths = new Map(map.edges.map((e) => [e.id, edgeLength(e.centerline)]));
    for (const spawn of map.spawns) {
      const edge = map.edges.find((e) => e.id === spawn.edge);
      assert.ok(edge, `${map.id}: spawn ${spawn.id} references edge ${spawn.edge}`);
      assert.ok(Number.isInteger(spawn.lane) && spawn.lane >= 0 && spawn.lane < edge.lanes);
      assert.ok(spawn.distance >= 0 && spawn.distance <= lengths.get(spawn.edge));
    }
    for (const stop of map.stops) {
      const edge = map.edges.find((e) => e.id === stop.edge);
      assert.ok(edge, `${map.id}: stop ${stop.id} references edge ${stop.edge}`);
      assert.ok(Number.isInteger(stop.lane) && stop.lane >= 0 && stop.lane < edge.lanes);
      assert.ok(stop.distance >= 0 && stop.distance <= lengths.get(stop.edge));
      const lastLane = edge.lanes - 1;
      if (stop.curb === 'left') assert.equal(stop.lane, 0, `${map.id}: stop ${stop.id} left kerb`);
      if (stop.curb === 'right') assert.equal(stop.lane, lastLane, `${map.id}: stop ${stop.id} right kerb`);
    }
  }
});

test('no Arabic text appears in taxi map labels', async () => {
  for (const file of MAP_FILES) {
    const map = await loadMap(file);
    const text = [
      map.title,
      map.titleEs,
      map.summary,
      map.summaryEs,
      ...map.nodes.map((n) => [n.label, n.labelEs].join(' ')),
      ...map.stops.map((s) => [s.label, s.labelEs].join(' ')),
    ].join(' ');
    assert.ok(!ARABIC.test(text), `${map.id} contains no Arabic`);
  }
});

test('the merged road tile is one indexed, vertex-coloured geometry', async () => {
  const {buildRoadTileGeometry, tileTriangleCount} = await loadRoadTile();
  const geo = buildRoadTileGeometry({width: 10.6, lanes: 3, tileLength: 24});
  assert.ok(geo.index);
  assert.ok(geo.attributes.position);
  assert.ok(geo.attributes.normal);
  assert.ok(geo.attributes.color);
  assert.ok(!geo.attributes.uv, 'no uv on the merged tile');
  assert.equal(geo.index.count, tileTriangleCount({width: 10.6, lanes: 3, tileLength: 24}) * 3);
});

test('edgeMatrices places one rigid instance per tile along the centreline', async () => {
  const {edgeMatrices} = await loadRoadTile();
  const straight = edgeMatrices([[0, 0, 0], [50, 0, 0]], 24);
  assert.equal(straight.length, 3, 'three tiles for a 50 m edge at 24 m tiles');
  assert.equal(straight[0].elements[12], 0);
  assert.equal(straight[1].elements[12], 24);
  assert.equal(straight[2].elements[12], 48);
  for (const m of straight) assert.ok(isRigid(m), 'every tile matrix is rigid');
  // A kinked centreline turns the instances instead of keeping them flat.
  const kinked = edgeMatrices([[0, 0, 0], [0, 0, 24], [10, 0, 24]], 24);
  assert.ok(kinked.length >= 1);
  let rotated = false;
  for (const m of kinked) {
    if (m.elements[0] !== 1 || m.elements[10] !== 1) rotated = true;
  }
  assert.ok(rotated, 'centreline bends turn the tile instances');
});

test('markerMatrix places markers on the correct lane centre', async () => {
  const {markerMatrix, laneX} = await loadRoadTile();
  const centerline = [[-10, 0, 0], [10, 0, 0]];
  const left = markerMatrix(centerline, 0, 0, 3, 10.6);
  assert.equal(left.elements[12], -10 + laneX(0, 3, 10.6));
  assert.equal(left.elements[14], 0);
  const right = markerMatrix(centerline, 0, 2, 3, 10.6);
  assert.equal(right.elements[12], -10 + laneX(2, 3, 10.6));
});
