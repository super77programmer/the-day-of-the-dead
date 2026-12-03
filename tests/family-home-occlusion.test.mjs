import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';

// ── Mock DOM ──
const context = new Proxy({}, {
  get: (o, k) => o[k] ?? (() => {}),
  set: (o, k, v) => { o[k] = v; return true; }
});
context.measureText = value => ({ width: String(value).length * 12 });
globalThis.document = {
  createElement: () => ({ width: 512, height: 512, getContext: () => context }),
  createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} })
};
globalThis.window = globalThis;
globalThis.location = { search: '' };
globalThis.console = { error: () => {}, log: () => {} };
T.TextureLoader.prototype.load = () => new T.Texture();

const root = fileURLToPath(new URL('../', import.meta.url));
const urls = new Map();
const THREE_URL = await import.meta.resolve('three');

async function sourceURL(file) {
  if (urls.has(file)) return urls.get(file);
  let code = ts.transpileModule(await readFile(file, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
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

// ── Build family home scene ──
const { createPalette } = await import(await sourceURL(path.join(root, 'src/world/materials.ts')));
const p = createPalette();
const { buildFamilyHome } = await import(await sourceURL(path.join(root, 'src/world/family-home.ts')));
const room = new T.Group(); room.name = 'family-room';
buildFamilyHome(room, new T.Group(), p);
room.updateMatrixWorld(true);

// ── Family Room entry camera (journey pose at progress .54) ──
// From src/world/journey.mjs: [.54,[-10.5,1.75,-13.8],[-10.5,1.35,-10.5],55]
const camPos = new T.Vector3(-10.5, 1.75, -13.8);
const camLook = new T.Vector3(-10.5, 1.35, -10.5);
const fov = 55;
const aspect = 640 / 360;

const camera = new T.PerspectiveCamera(fov, aspect, 0.045, 200);
camera.position.copy(camPos);
camera.lookAt(camLook);
camera.updateMatrixWorld();
camera.updateProjectionMatrix();
// Three.js does not auto-update camera.matrixWorldInverse after lookAt(); compute it explicitly.
camera.matrixWorldInverse.copy( camera.matrixWorld ).invert();

// ── Screen coverage helper using Vector3.project() ──
const _projVec = new T.Vector3();
function meshScreenCoverage(mesh, camera, width, height) {
  if (!(mesh instanceof T.Mesh)) return 0;
  mesh.updateMatrixWorld();
  const box = new T.Box3().setFromObject(mesh);
  if (box.isEmpty()) return 0;
  const corners = [
    new T.Vector3(box.min.x, box.min.y, box.min.z),
    new T.Vector3(box.max.x, box.min.y, box.min.z),
    new T.Vector3(box.min.x, box.max.y, box.min.z),
    new T.Vector3(box.max.x, box.max.y, box.min.z),
    new T.Vector3(box.min.x, box.min.y, box.max.z),
    new T.Vector3(box.max.x, box.min.y, box.max.z),
    new T.Vector3(box.min.x, box.max.y, box.max.z),
    new T.Vector3(box.max.x, box.max.y, box.max.z),
  ];
  // Apply mesh world matrix to get world-space corners, then project via camera
  const projected = [];
  for (const corner of corners) {
    _projVec.copy(corner).project(camera);
    if (_projVec.x >= -1 && _projVec.x <= 1 && _projVec.y >= -1 && _projVec.y <= 1 && _projVec.z >= -1 && _projVec.z <= 1) {
      projected.push([(_projVec.x + 1) * width / 2, (1 - (_projVec.y + 1) / 2) * height]);
    }
  }
  if (projected.length >= 2) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of projected) {
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
    return (maxX - minX) * (maxY - minY) / (width * height);
  }
  return 0;
}

function getMeshByMaterial(parent, hex) {
  let found = null;
  parent.traverse(child => {
    if (child instanceof T.Mesh && child.material && child.material.color) {
      if (child.material.color.getHexString() === hex) found = child;
    }
  });
  return found;
}

test('Family Room picture frames: correct depth order from entry camera (wood frame closest, gold gilt middle, teal face farthest)', () => {
  const portraitGroups = [];
  room.traverse(object => {
    if (object instanceof T.Group && object.name === 'Family portrait above sideboard') {
      portraitGroups.push(object);
    }
  });
  assert.ok(portraitGroups.length > 0, 'at least one Family portrait above sideboard group exists');

  for (const group of portraitGroups) {
    const wood = getMeshByMaterial(group, '693e30');   // p.wood
    const gold = getMeshByMaterial(group, 'f0bd63');   // p.gold (gilt back)
    const teal = getMeshByMaterial(group, '268e91');   // p.teal (picture face)
    assert.ok(wood, `${group.name}: wood frame mesh found`);
    assert.ok(gold, `${group.name}: gold gilt back mesh found`);
    assert.ok(teal, `${group.name}: teal picture face mesh found`);

    const wpos = new T.Vector3(); wood.getWorldPosition(wpos);
    const gpos = new T.Vector3(); gold.getWorldPosition(gpos);
    const tpos = new T.Vector3(); teal.getWorldPosition(tpos);

    const wdist = wpos.distanceTo(camPos);
    const gdist = gpos.distanceTo(camPos);
    const tdist = tpos.distanceTo(camPos);

    // Correct layering from camera: wood frame (frame) closest, gold gilt middle, teal face farthest
    assert.ok(wdist < gdist, `${group.name}: wood frame (${wdist.toFixed(3)}m) closer than gold gilt (${gdist.toFixed(3)}m)`);
    assert.ok(gdist < tdist, `${group.name}: gold gilt (${gdist.toFixed(3)}m) closer than teal face (${tdist.toFixed(3)}m)`);

    // Screen coverage is non-zero for all three (they are visible in the frame)
    const wcov = meshScreenCoverage(wood, camera, 640, 360);
    const gcov = meshScreenCoverage(gold, camera, 640, 360);
    const tcov = meshScreenCoverage(teal, camera, 640, 360);
    // Screen coverage of each portrait element from the entry camera
    assert.ok(wcov > 0, `${group.name}: wood frame visible on screen (${(wcov*100).toFixed(2)}%)`);
    assert.ok(gcov > 0, `${group.name}: gold gilt visible on screen (${(gcov*100).toFixed(2)}%)`);
    assert.ok(tcov > 0, `${group.name}: teal picture face visible on screen (${(tcov*100).toFixed(2)}%)`);
    // Combined portrait coverage should be meaningful (not a stray pixel)
    assert.ok(Math.max(wcov, gcov, tcov) > 0.0005, `${group.name}: portrait occupies meaningful screen area`);

    // Depth separation between gold and teal is small but positive (no reversed ordering)
    assert.ok(tdist > gdist, `${group.name}: teal face is farther than gold gilt (no occlusion reversal)`);
  }
});

test('Family Room picture frames: gold back does not face camera as the outermost layer', () => {
  const portraitGroups = [];
  room.traverse(object => {
    if (object instanceof T.Group && object.name === 'Family portrait above sideboard') {
      portraitGroups.push(object);
    }
  });
  assert.ok(portraitGroups.length === 2, `expected 2 Family portrait groups, found ${portraitGroups.length}`);

  for (const group of portraitGroups) {
    const gold = getMeshByMaterial(group, 'f0bd63');
    const teal = getMeshByMaterial(group, '268e91');
    const wood = getMeshByMaterial(group, '693e30');

    const gpos = new T.Vector3(); gold.getWorldPosition(gpos);
    const tpos = new T.Vector3(); teal.getWorldPosition(tpos);
    const wpos = new T.Vector3(); wood.getWorldPosition(wpos);

    const gdist = gpos.distanceTo(camPos);
    const tdist = tpos.distanceTo(camPos);
    const wdist = wpos.distanceTo(camPos);

    // Camera-to-mesh distances (all within reasonable viewing range)
    assert.ok(wdist < 8, `${group.name}: wood frame within 8m of camera (${wdist.toFixed(2)}m)`);
    assert.ok(gdist < 8, `${group.name}: gold gilt within 8m of camera (${gdist.toFixed(2)}m)`);
    assert.ok(tdist < 8, `${group.name}: teal face within 8m of camera (${tdist.toFixed(2)}m)`);

    // Correct layering: wood frame (frame) is closest to camera, then gold gilt, then teal face
    assert.ok(wdist < gdist, `${group.name}: wood frame closer than gold`);
    assert.ok(gdist < tdist, `${group.name}: gold closer than teal`);
  }
});
