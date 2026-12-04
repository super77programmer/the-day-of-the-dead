import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';

// ── Mock DOM (kept in a separate file so the afterlife world gets a fresh Node heap) ──
const mockCtx = {
  fillRect: () => {}, strokeRect: () => {}, roundRect: () => {}, fillStyle: '', strokeStyle: '',
  lineWidth: 0, beginPath: () => {}, arc: () => {}, arcTo: () => {}, ellipse: () => {}, fill: () => {},
  stroke: () => {}, moveTo: () => {}, lineTo: () => {}, bezierCurveTo: () => {}, quadraticCurveTo: () => {},
  closePath: () => {}, save: () => {}, restore: () => {}, translate: () => {}, rotate: () => {}, scale: () => {},
  rect: () => {}, clip: () => {}, measureText: () => ({width: 0}), fillText: () => {}, font: '', textAlign: '',
  textBaseline: '', globalCompositeOperation: '', createLinearGradient: () => ({addColorStop: () => {}}),
  createRadialGradient: () => ({addColorStop: () => {}}), createPattern: () => ({}), setLineDash: () => {},
  getLineDash: () => [], lineDashOffset: 0, shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0,
};
const mockCanvas = {width: 640, height: 360, style: {}, toDataURL: () => 'data:image/png;base64,fakeqa', getContext: () => mockCtx};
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
  body: {appendChild: () => {}},
};
globalThis.window = globalThis;
globalThis.location = {search: ''};
globalThis.console = {error: () => {}, log: () => {}};

class MockWebGLRenderer {
  constructor({canvas}) {
    this.canvas = canvas; this.domElement = canvas;
    this.shadowMap = {enabled: false}; this.toneMapping = null; this.outputColorSpace = null;
    this.info = {render: {calls: 0, triangles: 0}};
  }
  setSize() {} setPixelRatio() {}
  render(scene) {
    let count = 0; scene.traverse(o => { if(o.isMesh) count++; });
    this.info.render.calls = 1; this.info.render.triangles = count * 2;
  }
}

// ── Transpile-and-import helper (same pattern as qa-screenshot.test.mjs) ──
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

test('Opera landmark selector invokes the actual afterlife production factory', async () => {
  const {runQA} = await import(await sourceURL(path.join(root, 'src/qa-screenshot.mjs')));
  const {PRODUCTION_LANDMARKS} = await import(await sourceURL(path.join(root, 'src/world/production-scene.ts')));
  for (const landmark of ['opera-exterior', 'opera-interior']) {
    const spec = PRODUCTION_LANDMARKS[landmark];
    const result = runQA({landmark, rendererCtor: MockWebGLRenderer});
    assert.equal(result.state, 'READY', `${landmark}: ${result.info.error}`);
    assert.equal(result.info.landmark, landmark);
    assert.equal(result.info.factoryId, spec.factoryId);
    assert.equal(result.info.factorySource, spec.factorySource);
    assert.equal(result.info.rootId, spec.rootId);
    assert.equal(result.info.locationId, spec.locationId);
    assert.deepEqual(result.info.cameraPos, spec.camera.position);
    assert.deepEqual(result.info.cameraTarget, spec.camera.target);
    assert.ok(result.info.renderableObjectCount > 0, `${landmark} should construct production geometry`);
    assert.ok(result.info.visibleMeshCount > 0, `${landmark} should expose visible production meshes`);
    assert.ok(result.info.drawCalls > 0, `${landmark} should record render calls`);
    assert.ok(result.info.completedRender);
    assert.equal(globalThis.window.__qaReady, true);
  }
});
