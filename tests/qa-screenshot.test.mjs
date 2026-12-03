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
  closePath: () => {},
  save: () => {},
  restore: () => {},
  translate: () => {},
  rotate: () => {},
  scale: () => {},
  rect: () => {},
  clip: () => {},
  measureText: () => ({width: 0}),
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
  assert.equal(resolveRoom('bogus'), 'street');
  assert.equal(resolveRoom('99'), 'street');
});

test('ROOM_STOPS has 24 entries', async () => {
  const {ROOM_STOPS} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  assert.equal(ROOM_STOPS.length, 24);
});

test('defaultCamera returns valid poses for all stops', async () => {
  const {defaultCamera, ROOM_STOPS} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  for (const stop of ROOM_STOPS) {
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

test('every room id loads under qa=1 and sets __qaReady', async () => {
  const {runQA, ROOM_STOPS} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  for (const roomId of ROOM_STOPS) {
    delete globalThis.window.__qaReady;
    delete globalThis.window.__qaInfo;

    const result = runQA({room: roomId, rendererCtor: MockWebGLRenderer});

    assert.equal(result.ready, true, `runQA should return ready=true for ${roomId}`);
    assert.equal(globalThis.window.__qaReady, true, `__qaReady should be true for ${roomId}`);
    assert.equal(globalThis.window.__qaInfo.room, roomId, `__qaInfo.room should be ${roomId}`);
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
  assert.equal(result.info.room, 'street');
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

test('runQA reports meshBreakdown for budget diagnostics', async () => {
  const {runQA} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  delete globalThis.window.__qaReady;
  delete globalThis.window.__qaInfo;
  const result = runQA({room: 'threshold', rendererCtor: MockWebGLRenderer});
  const info = globalThis.window.__qaInfo;
  assert.ok(Array.isArray(info.meshBreakdown), 'meshBreakdown should be an array');
  if (info.meshBreakdown.length > 0) {
    assert.ok('name' in info.meshBreakdown[0], 'breakdown entry should have name');
    assert.ok('count' in info.meshBreakdown[0], 'breakdown entry should have count');
  }
});
