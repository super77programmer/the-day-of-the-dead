// Debug: measure Afterlife frustum tris by group at concert camera
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import * as T from 'three';
import {pathToFileURL} from 'node:url';

const root = '/home/user/the-day-of-the-dead';
const sourceUrls = new Map();

async function loadTs(filePath) {
  const abs = path.resolve(root, filePath);
  if (sourceUrls.has(abs)) return import(sourceUrls.get(abs));
  let code = ts.transpileModule(await readFile(abs, 'utf8'), {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext},
  }).outputText;
  const specs = [...new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m => m[1]))];
  for (const spec of specs) {
    let target;
    if (spec.startsWith('.')) {
      const resolved = path.resolve(path.dirname(abs), spec);
      if (path.extname(resolved) === '.mjs') {
        target = pathToFileURL(resolved).href;
      } else {
        const tsFile = path.extname(resolved) ? resolved : `${resolved}.ts`;
        await loadTs(tsFile);
        target = sourceUrls.get(tsFile);
      }
    } else {
      target = import.meta.resolve(spec);
    }
    code = code.replaceAll(`"${spec}"`, `"${target}"`).replaceAll(`'${spec}'`, `'${target}'`);
  }
  const url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
  sourceUrls.set(abs, url);
  return import(url);
}

const ctx = new Proxy(
  {createLinearGradient: () => ({addColorStop() {}}), measureText: v => ({width: String(v).length * 12})},
  {get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true)}
);
globalThis.document = {
  createElement: () => ({width: 512, height: 512, getContext: () => ctx}),
  createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(_) {}}),
};
T.TextureLoader.prototype.load = () => new T.Texture();

const {createNeighborhood} = await loadTs('src/world/neighborhood.ts');
const {createWorldOfTheDead} = await loadTs('src/world/world-of-the-dead.ts');

const scene = new T.Scene();
const world = createNeighborhood(scene);
const wotd = createWorldOfTheDead(scene, world.p);
const cam = new T.PerspectiveCamera(58, 16 / 9, 0.08, 950);
const proj = new T.Matrix4();
const frustum = new T.Frustum();
cam.position.set(58, 83.75, -117.5);
const look = [58, 84.5, -133.5];
const fwd = new T.Vector3(...look).sub(cam.position).normalize();
cam.lookAt(...look);
cam.updateProjectionMatrix();
cam.updateMatrixWorld();
proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
frustum.setFromProjectionMatrix(proj);
wotd.setVisible(true);
world.update(12, 0.6, true, true, cam.position, {frustum, far: 950, inRoom: false});
wotd.update(12, true, 1, 1, 0, 1, cam.position, 1, frustum);

function meshTris(o) {
  const g = o.geometry;
  if (!g) return 0;
  const base = (g.index ? g.index.count : g.attributes.position.count) / 3;
  return o instanceof T.InstancedMesh ? base * o.count : base;
}

// Per top-level child of wotd root — visible only, no frustum filter (as test counts)
const rows = [];
for (const child of wotd.root.children) {
  if (!child.visible) { rows.push([child.name || child.type, 0, 0]); continue; }
  let tris = 0, objs = 0;
  child.traverse(o => {
    if (o instanceof T.Mesh || o instanceof T.InstancedMesh) {
      tris += meshTris(o); objs++;
    }
  });
  rows.push([child.name || child.type, objs, tris]);
}
rows.sort((a, b) => b[2] - a[2]);
for (const [n, o, t] of rows) console.log(`${String(t).padStart(9)} tris  ${String(o).padStart(5)} objs  ${n}`);

function countVisibleDrawStats(rootObj) {
  let objs = 0;
  let tris = 0;
  const walk = o => {
    if (!o.visible) return;
    if (o instanceof T.InstancedMesh) {
      objs++;
      const g = o.geometry;
      tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * o.count;
    } else if (o instanceof T.Mesh || o instanceof T.InstancedMesh) {
      objs++;
      const g = o.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
    for (const child of o.children) walk(child);
  };
  walk(rootObj);
  return {objs, tris: Math.round(tris)};
}
console.log('full scene', JSON.stringify(countVisibleDrawStats(scene)));

// Living world breakdown: scene children excluding wotd.root
for (const child of scene.children) {
  if (child === wotd.root) continue;
  let tris = 0, objs = 0;
  child.traverse(o => {
    if (o instanceof T.Mesh || o instanceof T.InstancedMesh) {
      const box = new T.Box3().setFromObject(o);
      if (frustum.intersectsBox(box)) { tris += meshTris(o); objs++; }
    }
  });
  console.log(`LIVING ${String(tris).padStart(9)} tris  ${String(objs).padStart(5)} objs  ${child.name || child.type}`);
}

// Grand Afterlife Plaza internals
for (const child of wotd.root.children) {
  if (child.name !== 'Grand Afterlife Plaza') continue;
  const rows2 = [];
  for (const c2 of child.children) {
    let t2 = 0, o2 = 0;
    c2.traverse(o => {
      if (o instanceof T.Mesh || o instanceof T.InstancedMesh) {
        const box = new T.Box3().setFromObject(o);
        if (frustum.intersectsBox(box)) { t2 += meshTris(o); o2++; }
      }
    });
    rows2.push([c2.name || c2.type, o2, t2]);
  }
  rows2.sort((a, b) => b[2] - a[2]);
  for (const [n, o, t] of rows2.slice(0, 12)) console.log(`PLAZA ${String(t).padStart(8)} tris  ${String(o).padStart(4)} objs  ${n}`);
}
