// R3 materials lane: numeric audit. Run: node --test tests/remaster/materials/materials.test.mjs
// Every number is measured from the live builders (headless, via the R1 loader). Visual status is
// PENDING_VISUAL_QA: these tests prove the counts, not the look.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {load} from '../lib/loader.mjs';
import {ROOM_VIEWS, configureLibrary, libraryReport, measureRooms} from './lib/measure.mjs';

const BEFORE = JSON.parse(await readFile(new URL('./BEFORE.json', import.meta.url), 'utf8')).rooms;
const MAX_TEXTURE_BYTES = 64 * 1024 * 1024;
const MAX_MATERIALS_PER_ROOM = 12;
// Rooms over the 12-material cap today. Each one is listed by name. A new room over the cap fails the test.
const KNOWN_OVER_BUDGET = [
  'civic-plaza', 'civic-artisans', 'civic-town-hall', 'civic-church', 'civic-musicians-hall',
  'market-sugar-skull-workshop', 'market-panaderia', 'market-flower-stall',
];

let countingCanvases = 0;
const countingCanvas = (width, height) => {
  countingCanvases++;
  const el = globalThis.document.createElement('canvas');
  el.width = width;
  el.height = height;
  return el;
};

// One library and one measurement pass per process. Every test reads the same numbers.
await configureLibrary({canvas: countingCanvas, roomBudget: MAX_MATERIALS_PER_ROOM});
const measured = await measureRooms();
const byId = Object.fromEntries(measured.map(room => [room.id, room]));
const beforeById = Object.fromEntries(BEFORE.map(room => [room.id, room]));
const report = await libraryReport();

test('every room view in the audit is measured', () => {
  assert.equal(measured.length, ROOM_VIEWS.length);
  assert.equal(measured.length, 15, 'five civic, five market and five home rooms');
  for (const room of measured) assert.ok(room.materials > 0, `${room.id} has materials`);
});

test('library: 13 shared canvas textures, each power-of-two, mipmapped, anisotropy 8', () => {
  assert.equal(report.textures.length, 13, 'wood 2, plaster 2, stone 2, fabric 1, petal 1, wax 2, papel 1, tile 2');
  for (const t of report.textures) {
    assert.equal(t.anisotropy, 8, `${t.uuid} anisotropy`);
    assert.equal(t.mipmaps, true, `${t.uuid} mipmaps`);
    assert.equal(t.minFilter, 1008, `${t.uuid} LinearMipmapLinearFilter`);
    assert.ok((t.width & (t.width - 1)) === 0 && (t.height & (t.height - 1)) === 0, `${t.uuid} power of two`);
  }
});

test('library: total texture bytes (with mip chains) stay under 64 MB', () => {
  assert.ok(report.stats.textureBytes > 0);
  assert.ok(report.stats.textureBytes <= MAX_TEXTURE_BYTES, `${report.stats.textureBytes} bytes`);
  // Eight families cover the palette. Anything over this would mean a family was built twice.
  assert.equal(report.stats.families.length, 8);
});

test('sharing: one canvas per texture across every room and the palette', () => {
  // configureLibrary created the canvases during the room builds. Each texture must have exactly one.
  assert.equal(countingCanvases, report.textures.length, 'canvases created == unique textures');
});

test('palette: createPalette() is one shared object and builds no new canvas on a second call', async () => {
  const {createPalette} = await load('src/world/materials.ts');
  const before = countingCanvases;
  const first = createPalette();
  const second = createPalette();
  assert.equal(first, second, 'same palette object');
  assert.equal(countingCanvases, before, 'no canvas created by the palette after the rooms built');
  for (const key of ['cream', 'stone', 'wood', 'cloth', 'wax', 'orange', 'yellow', 'bread', 'icing', 'white']) {
    assert.ok(first[key], `palette key ${key} kept`);
  }
});

test('draw calls are unchanged in every room against the recorded HEAD baseline', () => {
  for (const before of BEFORE) {
    assert.equal(byId[before.id].draws, before.draws, `${before.id} draws ${before.draws} -> ${byId[before.id].draws}`);
  }
});

test('flat-colour materials fall in every room', () => {
  for (const before of BEFORE) {
    assert.ok(byId[before.id].flat < before.flat, `${before.id} flat ${before.flat} -> ${byId[before.id].flat}`);
  }
});

test('materials per room never grow against the baseline', () => {
  for (const before of BEFORE) {
    assert.ok(byId[before.id].materials <= before.materials, `${before.id} materials ${before.materials} -> ${byId[before.id].materials}`);
  }
});

test('materials per room: only the known over-budget rooms exceed 12, and no new room may', () => {
  const over = measured.filter(room => room.materials > MAX_MATERIALS_PER_ROOM).map(room => room.id).sort();
  const unexpected = over.filter(id => !KNOWN_OVER_BUDGET.includes(id));
  assert.deepEqual(unexpected, [], `new rooms over ${MAX_MATERIALS_PER_ROOM}: ${unexpected.join(', ')}`);
  // Civic rooms carry 23–35 materials. That is the open cap gap and needs a design decision (see report).
  assert.equal(over.length, KNOWN_OVER_BUDGET.length, `over-budget rooms now: ${over.join(', ')}`);
});

test('no per-room duplicate textures: each room binds only shared textures, plus at most one sign', () => {
  const shared = new Set(report.textures.map(t => t.uuid));
  for (const room of measured) {
    const own = room.mapIds.filter(id => !shared.has(id));
    assert.ok(own.length <= 1, `${room.id} owns ${own.length} non-library textures (market sign is the only allowed one)`);
    if (own.length === 1) assert.ok(room.id.startsWith('market-'), `${room.id} owns a sign texture`);
  }
});

test('registry: each room scope agrees with the scene scan (materials and flat count)', async () => {
  const shared = await load('src/remaster/materials/shared.ts');
  const registry = Object.fromEntries(shared.getMaterialLibrary().roomStats().map(r => [r.room, r]));
  for (const view of ROOM_VIEWS) {
    const name = view.room ? `civic:${view.room}` : view.market ? `market:${view.market}` : `home:${view.home}`;
    const scope = registry[name];
    assert.ok(scope, `registry has ${name}`);
    assert.equal(scope.materials, byId[view.id].materials, `${view.id} registry materials`);
    assert.equal(scope.flat, byId[view.id].flat, `${view.id} registry flat`);
    assert.equal(scope.overBudget, byId[view.id].materials > MAX_MATERIALS_PER_ROOM, `${view.id} overBudget flag`);
  }
});

test('disposing a civic interior never disposes shared library materials', async () => {
  const {loadCivicInterior} = await load('src/interiors/civic/index.ts');
  const shared = await load('src/remaster/materials/shared.ts');
  const lib = shared.getMaterialLibrary();
  const libraryMaterials = [...lib.materials.values()];
  assert.ok(libraryMaterials.length > 0, 'the library holds shared materials to check');
  let disposed = 0;
  for (const m of libraryMaterials) m.addEventListener('dispose', () => disposed++);
  const interior = await loadCivicInterior('plaza');
  interior.dispose();
  assert.equal(disposed, 0, 'no shared material received dispose()');
});

test('?qa=1 publishes window.__qaInfo with per-room counts and texture stats; other values do not', async () => {
  const {publishMaterialQaInfo} = await load('src/remaster/materials/qa.ts');
  const off = {};
  assert.equal(publishMaterialQaInfo('?qa', off), false, '?qa without a value does not publish');
  assert.equal(publishMaterialQaInfo('?qa=0', off), false);
  assert.equal('__qaInfo' in off, false);
  const on = {};
  assert.equal(publishMaterialQaInfo('?qa=1', on), true);
  const info = on.__qaInfo;
  assert.equal(info.visual, 'PENDING_VISUAL_QA');
  assert.equal(info.limits.maxTextureBytes, MAX_TEXTURE_BYTES);
  assert.equal(info.limits.maxMaterialsPerRoom, MAX_MATERIALS_PER_ROOM);
  assert.equal(info.stats.textures, 13);
  assert.ok(info.rooms.length >= 15, 'per-room counts are present');
  assert.ok(info.textures.every(t => t.anisotropy === 8 && t.mipmaps === true));
});

test('routing: metal and glow stay flat; other colours route to a textured family', async () => {
  const {routeHex} = await load('src/remaster/materials/palette.ts');
  assert.equal(routeHex('#3b3836').kind, 'flat', 'iron stays flat');
  assert.equal(routeHex('#c99a3e').kind, 'flat', 'brass stays flat');
  const ochre = routeHex('#c9893b');
  assert.equal(ochre.kind, 'textured');
  assert.equal(ochre.slot.family, 'plaster');
  assert.deepEqual(routeHex('#2F4A7A'), routeHex('#2f4a7a'), 'case-insensitive and deterministic');
});

