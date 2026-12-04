import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';

// ── Mock DOM ──
const mockCtx = {
  fillRect: () => {},
  strokeRect: () => {},
  roundRect: () => {},
  fillStyle: '',
  strokeStyle: '',
  lineWidth: 0,
  beginPath: () => {},
  arc: () => {},
  arcTo: () => {},
  ellipse: () => {},
  fill: () => {},
  stroke: () => {},
  moveTo: () => {},
  lineTo: () => {},
  bezierCurveTo: () => {},
  quadraticCurveTo: () => {},
  closePath: () => {},
  save: () => {},
  restore: () => {},
  translate: () => {},
  rotate: () => {},
  scale: () => {},
  rect: () => {},
  clip: () => {},
  measureText: () => ({width: 0}),
  fillText: () => {},
  font: '',
  textAlign: '',
  textBaseline: '',
  globalCompositeOperation: '',
  createLinearGradient: () => ({addColorStop: () => {}}),
  createRadialGradient: () => ({addColorStop: () => {}}),
  createPattern: () => ({}),
  setLineDash: () => {},
  getLineDash: () => [],
  lineDashOffset: 0,
  shadowColor: '',
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
};
const mockCanvas = {
  width: 640,
  height: 360,
  style: {},
  toDataURL: () => 'data:image/png;base64,fakeqa',
  getContext: () => mockCtx,
};
const mockImg = {src: '', hidden: true, style: {}};
const mockDiv = {style: {}, textContent: ''};
globalThis.document = {
  createElementNS: () => ({addEventListener(){},removeEventListener(){},setAttribute(){},style:{},set src(v){}}),
  createElement: (tag) => {
    if(tag === 'canvas') return mockCanvas;
    if(tag === 'img') return mockImg;
    if(tag === 'div') return mockDiv;
    return {style: {}};
  },
  body: {
    appendChild: () => {},
  },
};
globalThis.window = globalThis;
globalThis.location = {search: ''};
globalThis.console = {error: (...args) => {}, log: (...args) => {}};

// ── Mock WebGLRenderer for testing ──
class MockWebGLRenderer {
  constructor({canvas, antialias, powerPreference}) {
    this.canvas = canvas;
    this.domElement = canvas;
    this.shadowMap = {enabled: false};
    this.toneMapping = null;
    this.outputColorSpace = null;
    this.info = {render: {calls: 0, triangles: 0}};
  }
  setSize(w, h) {}
  setPixelRatio(r) {}
  render(scene, camera) {
    let count = 0;
    scene.traverse(o => { if(o.isMesh) count++; });
    this.info.render.calls = 1;
    this.info.render.triangles = count * 2;
  }
}

// ── Transpile-and-import helper (same pattern as screen-coverage.test.mjs) ──
const root = fileURLToPath(new URL('../', import.meta.url));
const urls = new Map();
const THREE_URL = await import.meta.resolve('three');

async function sourceURL(file) {
  if (urls.has(file)) return urls.get(file);
  let code = ts.transpileModule(await readFile(file, 'utf8'), {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext}
  }).outputText;
  code = code.replaceAll("from 'three'", `from '${THREE_URL}'`).replaceAll('from "three"', `from "${THREE_URL}"`);
  for (const m of code.matchAll(/from ['"](three\/[^'"]+)['"]/g)) {
    const spec = m[1];
    const resolved = await import.meta.resolve(spec);
    code = code.replaceAll(`'${spec}'`, `'${resolved}'`).replaceAll(`"${spec}"`, `"${resolved}"`);
  }
  // Transpiled modules are loaded from data: URLs, which cannot resolve package names.
  for (const m of [...code.matchAll(/from\s+[\'\"]([^\'\"]+)[\'\"]/g)]) {
    const spec=m[1];
    if(spec.startsWith('.')||spec.startsWith('/')||spec.startsWith('three/'))continue;
    try { const resolved=await import.meta.resolve(spec);code=code.replaceAll(`'${spec}'`,`'${resolved}'`).replaceAll(`"${spec}"`,`"${resolved}"`); } catch {}
  }
  const relMatches = new Set([...code.matchAll(/from ['"](\.\.?\/[^'"]+)['"]/g)].map(m => m[1]));
  for (const specifier of relMatches) {
    const resolved = path.resolve(path.dirname(file), specifier);
    const target = path.extname(resolved) === '.mjs' ? pathToFileURL(resolved).href : await sourceURL(path.extname(resolved) ? resolved : resolved + '.ts');
    code = code.replaceAll(`'${specifier}'`, `'${target}'`).replaceAll(`"${specifier}"`, `"${target}"`);
  }
  const url = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  urls.set(file, url);
  return url;
}

test('resolveRoom handles names and indices', async () => {
  const {resolveRoom} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  assert.equal(resolveRoom('street'), 'street');
  assert.equal(resolveRoom('family'), 'family');
  assert.equal(resolveRoom('0'), 'threshold');
  assert.equal(resolveRoom('1'), 'street');
  assert.equal(resolveRoom('23'), 'garden');
  assert.throws(() => resolveRoom('bogus'), /Unknown Academic Tour stop/);
  assert.throws(() => resolveRoom('99'), /Unknown Academic Tour stop/);
});

test('ROOM_STOPS has 24 entries', async () => {
  const {ROOM_STOPS} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  assert.equal(ROOM_STOPS.length, 24);
});

test('all 24 Academic Tour stops resolve to the production factory and camera', async () => {
  const {defaultCamera, resolveProductionStop, ROOM_STOPS} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  assert.equal(ROOM_STOPS.length,24);
  for (const [index,stop] of ROOM_STOPS.entries()) {
    const selection=resolveProductionStop(stop);
    assert.equal(selection.stopId,stop);
    assert.equal(selection.locationId,`living/${stop}`);
    assert.equal(selection.factoryId,'living-neighborhood');
    assert.equal(resolveProductionStop(index).stopId,stop);
    const cam = defaultCamera(stop);
    assert.ok(Array.isArray(cam.position) && cam.position.length === 3);
    assert.ok(Array.isArray(cam.look) && cam.look.length === 3);
    assert.ok(Number.isFinite(cam.fov) && cam.fov > 0);
  }
});

test('cameraVariant returns valid variants', async () => {
  const {cameraVariant, defaultCamera} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  const base = defaultCamera('family');
  for (const variant of ['default', 'corner', 'door', 'topdown']) {
    const cam = cameraVariant(base, variant);
    assert.ok(Array.isArray(cam.position));
    assert.ok(Array.isArray(cam.look));
    assert.ok(Number.isFinite(cam.fov));
  }
});

test('every room id loads under qa=1 and sets __qaReady with production-factory equivalence', async () => {
  const {runQA, resolveProductionStop, ROOM_STOPS} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  for (const roomId of ROOM_STOPS) {
    delete globalThis.window.__qaReady;
    delete globalThis.window.__qaInfo;

    const result = runQA({room: roomId, rendererCtor: MockWebGLRenderer});

    assert.equal(result.ready, true, `runQA should return ready=true for ${roomId}`);
    assert.equal(result.state, 'READY');
    assert.equal(globalThis.window.__qaReady, true, `__qaReady should be true for ${roomId}`);
    assert.equal(globalThis.window.__qaInfo.stopId, roomId, `__qaInfo.stopId should be ${roomId}`);
    assert.equal(globalThis.window.__qaInfo.factoryId, 'living-neighborhood');
    // QA-hook/production factory equivalence: the hook must select exactly what production selects.
    const selection = resolveProductionStop(roomId);
    assert.equal(result.info.factoryId, selection.factoryId, `factoryId mismatch for ${roomId}`);
    assert.equal(result.info.factorySource, selection.factorySource, `factorySource mismatch for ${roomId}`);
    assert.equal(result.info.rootId, selection.rootId, `rootId mismatch for ${roomId}`);
    assert.equal(result.info.locationId, selection.locationId, `locationId mismatch for ${roomId}`);
    assert.deepEqual(result.info.cameraPos, selection.camera.position, `camera position mismatch for ${roomId}`);
    assert.deepEqual(result.info.cameraTarget, selection.camera.target, `camera target mismatch for ${roomId}`);
    assert.equal(globalThis.window.__qaInfo.completedRender, true);
    assert.equal(globalThis.window.__qaInfo.constructionComplete, true);
    assert.ok(globalThis.window.__qaInfo.drawCalls > 0, `drawCalls should be >0 for ${roomId}`);
    assert.ok(Number.isFinite(globalThis.window.__qaInfo.triangles), `triangles should be finite for ${roomId}`);
    assert.ok(Number.isFinite(globalThis.window.__qaInfo.meshCount), `meshCount should be finite for ${roomId}`);
    assert.ok(globalThis.window.__qaInfo.meshCount > 0, `meshCount should be >0 for ${roomId}`);
    assert.ok(Array.isArray(globalThis.window.__qaInfo.cameraPos), `cameraPos should be array for ${roomId}`);
    assert.ok(globalThis.window.__qaInfo.dataUrl && globalThis.window.__qaInfo.dataUrl !== 'data:,', `dataUrl should be non-blank for ${roomId}`);
    assert.ok(Number.isFinite(globalThis.window.__qaInfo.frameTimeMs), `frameTimeMs should be finite for ${roomId}`);
    assert.ok(Number.isFinite(globalThis.window.__qaInfo.fps), `fps should be finite for ${roomId}`);
    assert.ok(globalThis.window.__qaInfo.fps >= 0, `fps should be >=0 for ${roomId}`);
  }
});

test('runQA supports cam variants', async () => {
  const {runQA} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  for (const variant of ['default', 'corner', 'door', 'topdown']) {
    delete globalThis.window.__qaReady;
    delete globalThis.window.__qaInfo;
    const result = runQA({room: 'family', cam: variant, rendererCtor: MockWebGLRenderer});
    assert.equal(result.ready, true);
    assert.equal(globalThis.window.__qaReady, true);
  }
});

test('runQA returns info with expected fields', async () => {
  const {runQA} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  delete globalThis.window.__qaReady;
  delete globalThis.window.__qaInfo;
  const result = runQA({room: 'street', rendererCtor: MockWebGLRenderer});
  assert.equal(result.info.stopId, 'street');
  assert.ok(result.info.cameraPos.length === 3);
  assert.ok(result.info.drawCalls > 0);
  assert.ok(result.info.triangles >= 0);
  assert.ok(result.info.meshCount >= 1);
});

test('runQA attaches canvas to document.body and produces non-blank data URL', async () => {
  const {runQA} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  let attached = false;
  let appendedChild = null;
  const origAppend = globalThis.document.body.appendChild;
  globalThis.document.body.appendChild = (el) => { attached = true; appendedChild = el; return origAppend(el); };
  delete globalThis.window.__qaReady;
  delete globalThis.window.__qaInfo;
  const result = runQA({room: 'street', rendererCtor: MockWebGLRenderer});
  globalThis.document.body.appendChild = origAppend;
  assert.ok(attached, 'canvas should be appended to document.body');
  assert.equal(appendedChild, globalThis.document.createElement('canvas'), 'appended element should be the canvas');
  const info = globalThis.window.__qaInfo;
  assert.ok(info.dataUrl && info.dataUrl !== 'data:,', 'data URL should be non-blank');
});

test('runQA identifies the actual production factory and semantic content', async () => {
  const {runQA} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  const result = runQA({room: 'threshold', rendererCtor: MockWebGLRenderer});
  assert.equal(result.state, 'READY', result.info.error);
  assert.equal(result.info.factorySource, 'src/world/neighborhood.ts');
  assert.equal(result.info.rootId, 'Living World realm');
  assert.ok(result.info.presentSemanticObjectIds.length>0);
  assert.ok(result.info.visibleMeshCount>0);
});

test('Opera landmark metadata exposes production location, factory and camera anchors', async () => {
  const {PRODUCTION_LANDMARKS} = await import(await sourceURL(path.join(root, 'src/world/production-scene.ts')));
  assert.deepEqual(Object.keys(PRODUCTION_LANDMARKS), ['opera-exterior', 'opera-interior']);
  for (const landmark of ['opera-exterior', 'opera-interior']) {
    const spec = PRODUCTION_LANDMARKS[landmark];
    assert.equal(spec.factoryId, 'world-of-the-dead');
    assert.equal(spec.factorySource, 'src/world/world-of-the-dead.ts');
    assert.equal(spec.rootId, 'World of the Dead');
    assert.ok(spec.locationId.startsWith('afterlife/grand-opera/'));
    assert.equal(spec.camera.position.length, 3);
    assert.equal(spec.camera.target.length, 3);
    assert.ok(Number.isFinite(spec.camera.fov) && spec.camera.fov > 0);
  }
});

test('readiness contract reports FAILED and never a false PASS', async () => {
  const {runQA} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  for (const args of [{room: 'not-a-stop'}, {landmark: 'not-a-landmark'}]) {
    delete globalThis.window.__qaReady;
    delete globalThis.window.__qaInfo;
    const result = runQA({...args, rendererCtor: MockWebGLRenderer});
    assert.equal(result.ready, false);
    assert.equal(result.state, 'FAILED');
    assert.equal(globalThis.window.__qaReady, false);
    assert.equal(globalThis.window.__qaInfo.state, 'FAILED');
    assert.equal(globalThis.window.__qaInfo.completedRender, undefined);
    assert.ok(globalThis.window.__qaInfo.error, 'FAILED must carry an error message');
  }
});
